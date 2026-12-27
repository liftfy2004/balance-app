'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Trash2,
  Sparkles,
  ImagePlus,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CategoryPicker } from '@/components/CategoryPicker';
import { useData } from '@/components/DataProvider';
import { useToast } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { cn, toLocalDateInput, toLocalTimeInput } from '@/lib/format';
import type { ParsedSlipResult, TransactionType } from '@/lib/types';

interface SlipQueueItem {
  id: string;
  previewUrl: string; // Local in-memory object URL only — NEVER uploaded to storage
  fileName: string;
  status: 'parsing' | 'ready' | 'error' | 'saved';
  errorMsg?: string;
  type: TransactionType;
  amount: string;
  date: string;
  time: string;
  merchant: string;
  bank_name: string;
  ref_no: string;
  note: string;
  account_id: string;
  to_account_id: string;
  category_id: string | null;
  subcategory_id: string | null;
  isDuplicate: boolean;
}

async function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const MAX_DIM = 1024;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas not supported');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        URL.revokeObjectURL(url);
        const comma = dataUrl.indexOf(',');
        resolve({
          base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
          mimeType: 'image/jpeg',
        });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('ไม่สามารถเปิดไฟล์รูปภาพได้'));
    };
    img.src = url;
  });
}

export default function ScanPage() {
  const {
    user,
    accounts,
    categories,
    subcategories,
    transactions,
    refreshAll,
    geminiKeyOverride,
  } = useData();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<SlipQueueItem[]>([]);
  const [pickerTargetId, setPickerTargetId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  const existingRefs = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.ref_no) set.add(tx.ref_no.trim().toLowerCase());
    }
    return set;
  }, [transactions]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const defaultAccountId = accounts[0]?.id ?? '';
    const now = new Date();

    const newItems: SlipQueueItem[] = [];
    const fileArray = Array.from(files);

    for (const file of fileArray) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      newItems.push({
        id,
        previewUrl: URL.createObjectURL(file),
        fileName: file.name,
        status: 'parsing',
        type: 'expense',
        amount: '',
        date: toLocalDateInput(now),
        time: toLocalTimeInput(now),
        merchant: '',
        bank_name: '',
        ref_no: '',
        note: '',
        account_id: defaultAccountId,
        to_account_id: accounts[1]?.id ?? '',
        category_id: null,
        subcategory_id: null,
        isDuplicate: false,
      });
    }

    setQueue((prev) => [...newItems, ...prev]);

    await Promise.all(
      fileArray.map(async (file, i) => {
        const itemId = newItems[i].id;
        try {
          const { base64, mimeType } = await fileToBase64(file);
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (geminiKeyOverride) headers['x-gemini-api-key'] = geminiKeyOverride;

          const res = await fetch('/api/parse-slip', {
            method: 'POST',
            headers,
            body: JSON.stringify({ imageBase64: base64, mimeType }),
          });

          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'อ่านสลิปไม่สำเร็จ');

          const parsed = data as ParsedSlipResult;
          const refNorm = parsed.ref_no?.trim().toLowerCase();
          const isDuplicate = Boolean(refNorm && existingRefs.has(refNorm));

          setQueue((prev) =>
            prev.map((q) =>
              q.id === itemId
                ? {
                    ...q,
                    status: 'ready',
                    type: parsed.type_guess || 'expense',
                    amount:
                      parsed.amount != null && !Number.isNaN(parsed.amount)
                        ? String(parsed.amount)
                        : '',
                    date: parsed.date || q.date,
                    time: parsed.time || q.time,
                    merchant: parsed.merchant || '',
                    bank_name: parsed.bank_name || '',
                    ref_no: parsed.ref_no || '',
                    note: parsed.note || '',
                    isDuplicate,
                  }
                : q
            )
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === itemId
                ? {
                    ...q,
                    status: 'error',
                    errorMsg: err instanceof Error ? err.message : 'อ่านสลิปไม่สำเร็จ',
                  }
                : q
            )
          );
        }
      })
    );

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const updateItem = (id: string, patch: Partial<SlipQueueItem>) => {
    setQueue((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const next = { ...q, ...patch };
        if (patch.ref_no !== undefined) {
          const norm = patch.ref_no.trim().toLowerCase();
          next.isDuplicate = Boolean(norm && existingRefs.has(norm));
        }
        return next;
      })
    );
  };

  const removeItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.id !== id);
    });
  };

  const saveOne = async (item: SlipQueueItem): Promise<boolean> => {
    if (!user) return false;
    const amt = Number(item.amount);
    if (!amt || amt <= 0) {
      showToast(`กรุณากรอกจำนวนเงินสำหรับ "${item.fileName}"`, 'error');
      return false;
    }
    if (!item.account_id) {
      showToast('กรุณาเลือกบัญชี', 'error');
      return false;
    }
    if (item.type === 'transfer' && (!item.to_account_id || item.to_account_id === item.account_id)) {
      showToast('กรุณาเลือกบัญชีปลายทางที่ถูกต้อง', 'error');
      return false;
    }

    const supabase = createClient();
    const occurredAt = new Date(`${item.date}T${item.time || '12:00'}:00`).toISOString();

    const { error } = await supabase.from('transactions').insert({
      user_id: user.id,
      account_id: item.account_id,
      to_account_id: item.type === 'transfer' ? item.to_account_id : null,
      category_id: item.type === 'transfer' ? null : item.category_id,
      subcategory_id: item.type === 'transfer' ? null : item.subcategory_id,
      type: item.type,
      amount: amt,
      occurred_at: occurredAt,
      merchant: item.merchant.trim() || null,
      bank_name: item.bank_name.trim() || null,
      ref_no: item.ref_no.trim() || null,
      note: item.note.trim() || null,
      source: 'slip',
    });

    if (error) {
      showToast('บันทึกไม่สำเร็จ กรุณาลองใหม่', 'error');
      return false;
    }

    URL.revokeObjectURL(item.previewUrl);
    setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, status: 'saved' } : q)));
    return true;
  };

  const handleSaveOne = async (item: SlipQueueItem) => {
    const ok = await saveOne(item);
    if (ok) {
      showToast('บันทึกรายการจากสลิปแล้ว');
      await refreshAll();
    }
  };

  const handleSaveAllReady = async () => {
    const readyItems = queue.filter((q) => (q.status === 'ready' || q.status === 'error') && !q.isDuplicate);
    if (readyItems.length === 0) return;
    setSavingAll(true);
    let savedCount = 0;
    for (const item of readyItems) {
      if (Number(item.amount) > 0) {
        const ok = await saveOne(item);
        if (ok) savedCount++;
      }
    }
    setSavingAll(false);
    if (savedCount > 0) {
      showToast(`บันทึกแล้ว ${savedCount} รายการ`);
      await refreshAll();
    }
  };

  const pickerItem = queue.find((q) => q.id === pickerTargetId);
  const readyCount = queue.filter((q) => q.status === 'ready' || q.status === 'error').length;

  return (
    <AppShell
      title="สแกนสลิป"
      subtitle="อ่านด้วย AI · แก้ไขได้ · ไม่เก็บรูปลงระบบ"
      rightAction={
        readyCount > 1 ? (
          <button
            onClick={handleSaveAllReady}
            disabled={savingAll}
            className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm disabled:opacity-60"
          >
            {savingAll && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>บันทึกทั้งหมด</span>
          </button>
        ) : undefined
      }
    >
      {/* Upload Dropzone */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="group flex w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-emerald-500/40 bg-emerald-500/5 px-6 py-8 text-center transition hover:border-emerald-500 hover:bg-emerald-500/10 active:scale-[0.99]"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition group-hover:scale-105">
          <ImagePlus className="h-7 w-7" />
        </div>
        <div>
          <p className="text-base font-bold">เลือกรูปสลิป (ทีละรูปหรือหลายรูป)</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            รองรับทุกธนาคารไทย · รูปจะแสดงชั่วคราวในเครื่องและไม่ถูกอัปโหลดเก็บถาวร
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-medium text-emerald-600 shadow-sm dark:text-emerald-400">
          <Sparkles className="h-3.5 w-3.5" />
          อ่านอัตโนมัติด้วย Gemini Vision
        </span>
      </button>

      {/* Queue */}
      {queue.length > 0 && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-muted)]">
              คิวรีวิว ({queue.filter((q) => q.status !== 'saved').length} รายการรอตรวจ)
            </h2>
            {queue.some((q) => q.status === 'saved') && (
              <button
                onClick={() => setQueue((prev) => prev.filter((q) => q.status !== 'saved'))}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                ล้างที่บันทึกแล้ว
              </button>
            )}
          </div>

          {queue.map((item) => {
            const cat = categories.find((c) => c.id === item.category_id);
            const sub = subcategories.find((s) => s.id === item.subcategory_id);

            if (item.status === 'saved') {
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm"
                >
                  <span className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    บันทึกแล้ว: {item.merchant || item.fileName} (฿{item.amount})
                  </span>
                </div>
              );
            }

            return (
              <div
                key={item.id}
                className={cn(
                  'overflow-hidden rounded-3xl border bg-[var(--surface)] shadow-sm',
                  item.isDuplicate ? 'border-amber-500/60' : 'border-[var(--border)]'
                )}
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <Upload className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span className="truncate text-xs font-medium text-[var(--text-muted)]">
                      {item.fileName}
                    </span>
                    {item.status === 'parsing' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-600 dark:text-sky-400">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        กำลังอ่านสลิป...
                      </span>
                    )}
                    {item.bank_name && (
                      <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium">
                        {item.bank_name}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Duplicate warning */}
                {item.isDuplicate && (
                  <div className="flex items-center gap-2 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>พบเลขอ้างอิงนี้ในระบบแล้ว ({item.ref_no}) — อาจเป็นสลิปซ้ำ!</span>
                  </div>
                )}

                {item.status === 'error' && (
                  <div className="flex items-center gap-2 bg-rose-500/15 px-4 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{item.errorMsg} — สามารถแก้ไขข้อมูลเองด้านล่างได้</span>
                  </div>
                )}

                <div className="grid gap-4 p-4 sm:grid-cols-[110px_1fr]">
                  {/* Temporary preview thumbnail */}
                  <div className="mx-auto w-28 sm:w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.fileName}
                      className="max-h-44 w-full rounded-2xl border border-[var(--border)] object-cover"
                    />
                  </div>

                  {/* Editable fields */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
                      {([
                        ['expense', 'รายจ่าย', 'text-rose-500'],
                        ['income', 'รายรับ', 'text-emerald-500'],
                        ['transfer', 'โอนเงิน', 'text-sky-500'],
                      ] as const).map(([val, label, activeColor]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            updateItem(item.id, {
                              type: val,
                              category_id: val === item.type ? item.category_id : null,
                              subcategory_id: val === item.type ? item.subcategory_id : null,
                            })
                          }
                          className={cn(
                            'rounded-lg py-1.5 text-xs font-semibold transition',
                            item.type === val
                              ? `bg-[var(--surface)] shadow-sm ${activeColor}`
                              : 'text-[var(--text-muted)]'
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-0.5 block text-[11px] text-[var(--text-muted)]">
                          จำนวนเงิน (บาท)
                        </label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          value={item.amount}
                          onChange={(e) => updateItem(item.id, { amount: e.target.value })}
                          placeholder="0.00"
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm font-bold outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-[11px] text-[var(--text-muted)]">
                          บัญชี
                        </label>
                        <select
                          value={item.account_id}
                          onChange={(e) => updateItem(item.id, { account_id: e.target.value })}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-2 text-sm outline-none focus:border-emerald-500"
                        >
                          {accounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.icon} {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {item.type === 'transfer' ? (
                      <div>
                        <label className="mb-0.5 block text-[11px] text-[var(--text-muted)]">
                          ไปยังบัญชี
                        </label>
                        <select
                          value={item.to_account_id}
                          onChange={(e) => updateItem(item.id, { to_account_id: e.target.value })}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-2 text-sm outline-none focus:border-emerald-500"
                        >
                          <option value="">เลือกบัญชีปลายทาง</option>
                          {accounts
                            .filter((a) => a.id !== item.account_id)
                            .map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.icon} {a.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPickerTargetId(item.id)}
                        className="flex w-full items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-sm"
                      >
                        {cat ? (
                          <span className="flex items-center gap-1.5 font-medium">
                            <span>{cat.icon}</span>
                            <span>{cat.name}</span>
                            {sub && (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                                {sub.name}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            + เลือกหมวดหมู่ / หมวดย่อย
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-emerald-500" />
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="date"
                        value={item.date}
                        onChange={(e) => updateItem(item.id, { date: e.target.value })}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                      />
                      <input
                        type="time"
                        value={item.time}
                        onChange={(e) => updateItem(item.id, { time: e.target.value })}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        value={item.merchant}
                        onChange={(e) => updateItem(item.id, { merchant: e.target.value })}
                        placeholder="ผู้รับ / ร้านค้า"
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                      />
                      <input
                        value={item.ref_no}
                        onChange={(e) => updateItem(item.id, { ref_no: e.target.value })}
                        placeholder="เลขอ้างอิง (กันซ้ำ)"
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>

                    <input
                      value={item.note}
                      onChange={(e) => updateItem(item.id, { note: e.target.value })}
                      placeholder="หมายเหตุเพิ่มเติม..."
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
                    />

                    <button
                      type="button"
                      disabled={item.status === 'parsing'}
                      onClick={() => handleSaveOne(item)}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>ยืนยันและบันทึกรายการนี้</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pickerItem && pickerItem.type !== 'transfer' && (
        <CategoryPicker
          open={Boolean(pickerTargetId)}
          onClose={() => setPickerTargetId(null)}
          type={pickerItem.type}
          categories={categories}
          subcategories={subcategories}
          selectedCategoryId={pickerItem.category_id}
          selectedSubcategoryId={pickerItem.subcategory_id}
          onSelect={(cId, sId) => {
            updateItem(pickerItem.id, { category_id: cId, subcategory_id: sId });
          }}
        />
      )}
    </AppShell>
  );
}
