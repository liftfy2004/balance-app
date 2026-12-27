'use client';

import { useEffect, useMemo, useState } from 'react';
import { X, Check, Trash2, Delete, Loader2, Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useData } from './DataProvider';
import { useToast } from './Toast';
import { EmojiPicker, IconValue } from './EmojiPicker';
import { cn, toLocalDateInput, toLocalTimeInput } from '@/lib/format';
import { COLOR_PALETTE, type Transaction, type TransactionType } from '@/lib/types';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editing?: Transaction | null;
  defaultAccountId?: string;
}

function safeEvaluate(expr: string): number {
  const sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[^0-9+\-*/.]/g, '');
  if (!sanitized) return 0;
  try {
    // Evaluate simple arithmetic safely
    const tokens = sanitized.match(/(\d+(?:\.\d+)?|[+\-*/])/g);
    if (!tokens || tokens.length === 0) return 0;
    const nums: number[] = [];
    const ops: string[] = [];
    for (const t of tokens) {
      if (['+', '-', '*', '/'].includes(t)) {
        ops.push(t);
      } else {
        nums.push(parseFloat(t));
      }
    }
    if (nums.length === 0) return 0;
    // First pass: * and /
    const n2: number[] = [nums[0]];
    const o2: string[] = [];
    for (let i = 0; i < ops.length; i++) {
      const next = nums[i + 1];
      if (next === undefined || Number.isNaN(next)) break;
      if (ops[i] === '*') n2[n2.length - 1] *= next;
      else if (ops[i] === '/') n2[n2.length - 1] = next === 0 ? 0 : n2[n2.length - 1] / next;
      else {
        o2.push(ops[i]);
        n2.push(next);
      }
    }
    // Second pass: + and -
    let res = n2[0];
    for (let i = 0; i < o2.length; i++) {
      if (o2[i] === '+') res += n2[i + 1] ?? 0;
      else if (o2[i] === '-') res -= n2[i + 1] ?? 0;
    }
    return Number.isFinite(res) ? Math.round(res * 100) / 100 : 0;
  } catch {
    return 0;
  }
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
  const [expr, setExpr] = useState('0');
  const [date, setDate] = useState(toLocalDateInput(new Date()));
  const [time, setTime] = useState(toLocalTimeInput(new Date()));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🏷️');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0]);
  const [addingCat, setAddingCat] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const d = new Date(editing.occurred_at);
      setType(editing.type);
      setAccountId(editing.account_id);
      setToAccountId(editing.to_account_id ?? '');
      setCategoryId(editing.category_id);
      setSubcategoryId(editing.subcategory_id);
      setExpr(String(editing.amount));
      setDate(toLocalDateInput(d));
      setTime(toLocalTimeInput(d));
      setNote(editing.note || editing.merchant || '');
    } else {
      const now = new Date();
      setType('expense');
      setAccountId(
        defaultAccountId && defaultAccountId !== 'all'
          ? defaultAccountId
          : accounts[0]?.id ?? ''
      );
      setToAccountId(accounts[1]?.id ?? '');
      setCategoryId(null);
      setSubcategoryId(null);
      setExpr('0');
      setDate(toLocalDateInput(now));
      setTime(toLocalTimeInput(now));
      setNote('');
    }
  }, [accounts, defaultAccountId, editing, open]);

  const visibleCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === (type === 'income' ? 'income' : 'expense'))
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories, type]
  );

  const selectedSubs = useMemo(
    () =>
      categoryId
        ? subcategories.filter((s) => s.category_id === categoryId)
        : [],
    [categoryId, subcategories]
  );

  if (!open) return null;

  const pressKey = (k: string) => {
    if (k === 'BACK') {
      setExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (k === '=') {
      const val = safeEvaluate(expr);
      setExpr(String(val));
      return;
    }
    const isOp = ['+', '-', '×', '÷'].includes(k);
    setExpr((prev) => {
      if (prev === '0' && !isOp && k !== '.') return k;
      if (isOp && ['+', '-', '×', '÷'].includes(prev.slice(-1))) {
        return prev.slice(0, -1) + k;
      }
      return prev + k;
    });
  };

  const displayAmount = safeEvaluate(expr);
  const todayStr = toLocalDateInput(new Date());
  const dateBadge = date === todayStr ? 'TODAY' : date.slice(5);

  const handleSave = async () => {
    if (!user) return;
    const num = safeEvaluate(expr);
    if (!num || num <= 0) {
      showToast('กรุณากดจำนวนเงินให้มากกว่า 0', 'error');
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
        merchant: note.trim() || null,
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
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'บันทึกไม่สำเร็จ';
      showToast(`บันทึกไม่สำเร็จ: ${msg}`, 'error');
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
    <div className="fixed inset-0 z-[60] flex flex-col bg-[var(--surface)]">
      {/* Top Bar */}
      <div className="safe-top flex items-center justify-between border-b border-[var(--border)] px-3 py-2.5">
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-1 rounded-full bg-[var(--surface-muted)] p-1">
          {([
            ['expense', 'ค่าใช้จ่าย'],
            ['income', 'รายรับ'],
            ['transfer', 'โอนเงิน'],
          ] as const).map(([val, label]) => (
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
                'rounded-full px-3.5 py-1.5 text-xs font-bold transition',
                type === val
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-[var(--text-muted)]'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {editing && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="flex h-9 w-9 items-center justify-center rounded-full text-rose-500 hover:bg-rose-500/10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Category 4-Column Icon Grid (or Transfer selector) */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {type === 'transfer' ? (
          <div className="mx-auto max-w-md space-y-4 pt-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4">
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                จากบัญชี
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm font-medium outline-none"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.icon} {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4">
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]">
                ไปยังบัญชี
              </label>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm font-medium outline-none"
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
          </div>
        ) : (
          <div className="mx-auto max-w-lg">
            {/* Optional Subcategory Pills when category selected */}
            {selectedSubs.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl bg-[var(--surface-muted)] p-2">
                {selectedSubs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() =>
                      setSubcategoryId(subcategoryId === sub.id ? null : sub.id)
                    }
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-semibold transition',
                      subcategoryId === sub.id
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[var(--surface)] text-[var(--text)]'
                    )}
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-4 gap-2">
              {visibleCategories.map((cat) => {
                const active = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryId(cat.id);
                      setSubcategoryId(null);
                    }}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-center transition active:scale-95',
                      active
                        ? 'border-2 border-emerald-500 bg-emerald-500/10'
                        : 'border-transparent hover:bg-[var(--surface-muted)]'
                    )}
                  >
                    <span
                      className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl text-2xl"
                      style={{ backgroundColor: `${cat.color}20` }}
                    >
                      <IconValue icon={cat.icon} />
                    </span>
                    <span className="line-clamp-2 text-[11px] font-medium leading-tight">
                      {cat.name}
                    </span>
                  </button>
                );
              })}

              {/* Quick + เพิ่มหมวด button */}
              <button
                type="button"
                onClick={() => {
                  setNewCatName('');
                  setNewCatIcon(type === 'income' ? '💰' : '🏷️');
                  setNewCatColor(COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]);
                  setAddCatOpen(true);
                }}
                className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-emerald-500/50 bg-emerald-500/5 p-2.5 text-center transition hover:bg-emerald-500/10 active:scale-95"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  เพิ่มหมวด
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Green Calculator Keypad */}
      <div className="safe-bottom rounded-t-3xl bg-gradient-to-b from-emerald-500 to-emerald-600 px-3 pb-3 pt-3 text-white shadow-2xl">
        {/* Account + Note + Amount Row */}
        <div className="mb-2 flex items-center gap-2">
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            aria-label="เลือกบัญชี"
            className="h-11 max-w-[110px] shrink-0 truncate rounded-xl bg-white/20 px-2 text-xs font-bold text-white outline-none backdrop-blur-sm"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id} className="text-zinc-900">
                {a.icon} {a.name}
              </option>
            ))}
          </select>

          <div className="flex h-11 flex-1 items-center gap-2 rounded-xl bg-white px-3 text-zinc-900 shadow-inner">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ตัวโน้ต / ร้านค้า"
              className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-zinc-400"
            />
            <span className="shrink-0 text-right text-base font-extrabold text-emerald-700">
              {expr.includes('+') || expr.includes('-') || expr.includes('×') || expr.includes('÷')
                ? expr
                : `฿${displayAmount.toLocaleString('th-TH', { maximumFractionDigits: 2 })}`}
            </span>
          </div>
        </div>

        {/* Date / Equal / Save Row */}
        <div className="mb-2 grid grid-cols-4 gap-2">
          <label className="relative col-span-2 flex h-10 cursor-pointer items-center justify-center rounded-xl bg-emerald-400/50 text-xs font-bold tracking-wide text-white active:scale-95">
            {dateBadge}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
          <button
            type="button"
            onClick={() => pressKey('=')}
            className="flex h-10 items-center justify-center rounded-xl bg-emerald-400/50 text-base font-bold text-white active:scale-95"
          >
            =
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex h-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm active:scale-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-5 w-5 stroke-[2.8]" />}
          </button>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-4 gap-2">
          {['×', '7', '8', '9', '÷', '4', '5', '6', '-', '1', '2', '3', '+', '.', '0', 'BACK'].map(
            (key) => {
              const isOp = ['×', '÷', '-', '+'].includes(key);
              const isBack = key === 'BACK';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => pressKey(key)}
                  className={cn(
                    'flex h-11 items-center justify-center rounded-xl text-base font-bold shadow-sm transition active:scale-95',
                    isOp || isBack
                      ? 'bg-emerald-400/45 text-white'
                      : 'bg-white text-zinc-900'
                  )}
                >
                  {isBack ? <Delete className="h-5 w-5" /> : key}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Quick Add Category Modal */}
      {addCatOpen && type !== 'transfer' && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold">
                เพิ่มหมวด{type === 'income' ? 'รายรับ' : 'รายจ่าย'}ใหม่
              </h3>
              <button
                type="button"
                onClick={() => setAddCatOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-[64px_1fr] gap-2.5">
                <input
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] py-2 text-center text-xl outline-none"
                />
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="ชื่อหมวดหมู่..."
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <p className="mb-1 text-xs text-[var(--text-muted)]">เลือกไอคอน</p>
                <EmojiPicker value={newCatIcon} onChange={setNewCatIcon} />
              </div>

              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTE.slice(0, 14).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewCatColor(c)}
                    className={cn(
                      'h-6 w-6 rounded-full',
                      newCatColor === c && 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface)]'
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={addingCat || !newCatName.trim()}
              onClick={async () => {
                if (!user || !newCatName.trim()) return;
                setAddingCat(true);
                try {
                  const supabase = createClient();
                  const { data, error } = await supabase
                    .from('categories')
                    .insert({
                      user_id: user.id,
                      name: newCatName.trim(),
                      type,
                      icon: newCatIcon.trim() || '📌',
                      color: newCatColor,
                      sort_order: visibleCategories.length,
                    })
                    .select('id')
                    .single();
                  if (error) throw error;
                  await refreshAll();
                  if (data?.id) setCategoryId(data.id);
                  setAddCatOpen(false);
                  showToast('เพิ่มหมวดหมู่ใหม่แล้ว');
                } catch (err: unknown) {
                  const msg =
                    err && typeof err === 'object' && 'message' in err
                      ? String((err as { message: unknown }).message)
                      : 'ไม่ทราบสาเหตุ';
                  showToast(`เพิ่มหมวดหมู่ไม่สำเร็จ: ${msg}`, 'error');
                } finally {
                  setAddingCat(false);
                }
              }}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-semibold text-white disabled:opacity-50"
            >
              {addingCat && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>บันทึกและเลือกหมวดนี้</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
