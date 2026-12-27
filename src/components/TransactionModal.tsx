'use client';

import { useEffect, useState } from 'react';
import { X, ChevronRight, Trash2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useData } from './DataProvider';
import { useToast } from './Toast';
import { CategoryPicker } from './CategoryPicker';
import { cn, toLocalDateInput, toLocalTimeInput } from '@/lib/format';
import type { Transaction, TransactionType } from '@/lib/types';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editing?: Transaction | null;
  defaultAccountId?: string;
}

export function TransactionModal({
  open,
  onClose,
  editing,
  defaultAccountId,
}: TransactionModalProps) {
  const { user, accounts, categories, subcategories, refreshAll } = useData();
  const { showToast } = useToast();

  const [type, setType] = useState<TransactionType>('expense');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [subcategoryId, setSubcategoryId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toLocalDateInput(new Date()));
  const [time, setTime] = useState(toLocalTimeInput(new Date()));
  const [merchant, setMerchant] = useState('');
  const [note, setNote] = useState('');
  const [refNo, setRefNo] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const d = new Date(editing.occurred_at);
      setType(editing.type);
      setAccountId(editing.account_id);
      setToAccountId(editing.to_account_id ?? '');
      setCategoryId(editing.category_id);
      setSubcategoryId(editing.subcategory_id);
      setAmount(String(editing.amount));
      setDate(toLocalDateInput(d));
      setTime(toLocalTimeInput(d));
      setMerchant(editing.merchant ?? '');
      setNote(editing.note ?? '');
      setRefNo(editing.ref_no ?? '');
    } else {
      const now = new Date();
      setType('expense');
      setAccountId(defaultAccountId && defaultAccountId !== 'all' ? defaultAccountId : accounts[0]?.id ?? '');
      setToAccountId(accounts[1]?.id ?? '');
      setCategoryId(null);
      setSubcategoryId(null);
      setAmount('');
      setDate(toLocalDateInput(now));
      setTime(toLocalTimeInput(now));
      setMerchant('');
      setNote('');
      setRefNo('');
    }
  }, [accounts, defaultAccountId, editing, open]);

  if (!open) return null;

  const selectedCat = categories.find((c) => c.id === categoryId);
  const selectedSub = subcategories.find((s) => s.id === subcategoryId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const num = Number(amount);
    if (!num || num <= 0) {
      showToast('กรุณากรอกจำนวนเงินให้ถูกต้อง', 'error');
      return;
    }
    if (!accountId) {
      showToast('กรุณาเลือกบัญชี', 'error');
      return;
    }
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      showToast('กรุณาเลือกบัญชีปลายทางที่ต่างจากบัญชีต้นทาง', 'error');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const occurredAt = new Date(`${date}T${time || '12:00'}:00`).toISOString();

      const payload = {
        user_id: user.id,
        account_id: accountId,
        to_account_id: type === 'transfer' ? toAccountId : null,
        category_id: type === 'transfer' ? null : categoryId,
        subcategory_id: type === 'transfer' ? null : subcategoryId,
        type,
        amount: num,
        occurred_at: occurredAt,
        merchant: merchant.trim() || null,
        ref_no: refNo.trim() || null,
        note: note.trim() || null,
      };

      if (editing) {
        const { error } = await supabase
          .from('transactions')
          .update(payload)
          .eq('id', editing.id)
          .eq('user_id', user.id);
        if (error) throw error;
        showToast('แก้ไขรายการเรียบร้อย');
      } else {
        const { error } = await supabase
          .from('transactions')
          .insert({ ...payload, source: 'manual' });
        if (error) throw error;
        showToast('บันทึกรายการเรียบร้อย');
      }

      await refreshAll();
      onClose();
    } catch (err) {
      console.error(err);
      showToast('บันทึกไม่สำเร็จ กรุณาลองใหม่', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing || !user) return;
    if (!confirm('ต้องการลบรายการนี้ใช่ไหม?')) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', editing.id)
        .eq('user_id', user.id);
      if (error) throw error;
      showToast('ลบรายการเรียบร้อย');
      await refreshAll();
      onClose();
    } catch {
      showToast('ลบไม่สำเร็จ', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4">
        <form
          onSubmit={handleSave}
          className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-3xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5">
            <h2 className="text-base font-bold">
              {editing ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {/* Type tabs */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--surface-muted)] p-1">
              {([
                ['expense', 'รายจ่าย', 'text-rose-500'],
                ['income', 'รายรับ', 'text-emerald-500'],
                ['transfer', 'โอนเงิน', 'text-sky-500'],
              ] as const).map(([val, label, activeColor]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setType(val);
                    if (val !== type) {
                      setCategoryId(null);
                      setSubcategoryId(null);
                    }
                  }}
                  className={cn(
                    'rounded-xl py-2 text-sm font-semibold transition',
                    type === val
                      ? `bg-[var(--surface)] shadow-sm ${activeColor}`
                      : 'text-[var(--text-muted)]'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Amount */}
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                จำนวนเงิน (บาท)
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-2xl font-bold tracking-tight outline-none focus:border-emerald-500"
              />
            </div>

            {/* Account */}
            <div className={cn('grid gap-3', type === 'transfer' ? 'grid-cols-2' : 'grid-cols-1')}>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  {type === 'transfer' ? 'จากบัญชี' : 'บัญชี'}
                </label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.icon} {a.name}
                    </option>
                  ))}
                </select>
              </div>
              {type === 'transfer' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    ไปยังบัญชี
                  </label>
                  <select
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">เลือกบัญชีปลายทาง</option>
                    {accounts
                      .filter((a) => a.id !== accountId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.icon} {a.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            {/* Category */}
            {type !== 'transfer' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  หมวดหมู่
                </label>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm"
                >
                  {selectedCat ? (
                    <span className="flex items-center gap-2 font-medium">
                      <span>{selectedCat.icon}</span>
                      <span>{selectedCat.name}</span>
                      {selectedSub && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-600 dark:text-emerald-400">
                          {selectedSub.name}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)]">แตะเพื่อเลือกหมวดหมู่</span>
                  )}
                  <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                </button>
              </div>
            )}

            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  วันที่
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  เวลา
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Merchant & Note */}
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                ร้านค้า / ผู้รับ-ผู้โอน
              </label>
              <input
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="เช่น Starbucks, 7-Eleven"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                หมายเหตุ
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="รายละเอียดเพิ่มเติม..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="safe-bottom flex items-center gap-2 border-t border-[var(--border)] px-4 pt-3">
            {editing && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-500 transition hover:bg-rose-500/25"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editing ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'}</span>
            </button>
          </div>
        </form>
      </div>

      {type !== 'transfer' && (
        <CategoryPicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          type={type}
          categories={categories}
          subcategories={subcategories}
          selectedCategoryId={categoryId}
          selectedSubcategoryId={subcategoryId}
          onSelect={(cId, sId) => {
            setCategoryId(cId);
            setSubcategoryId(sId);
          }}
        />
      )}
    </>
  );
}
