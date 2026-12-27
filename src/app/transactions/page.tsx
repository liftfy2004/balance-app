'use client';

import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  ArrowLeftRight,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { TransactionModal } from '@/components/TransactionModal';
import { useData } from '@/components/DataProvider';
import { useToast } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { exportTransactionsToExcel } from '@/lib/excel';
import {
  cn,
  formatTHB,
  formatThaiDate,
  formatThaiTime,
} from '@/lib/format';
import type { Transaction, TransactionType } from '@/lib/types';

export default function TransactionsPage() {
  const { user, accounts, categories, subcategories, transactions, customGroups, refreshAll } = useData();
  const { showToast } = useToast();

  const handleQuickDelete = async (e: React.MouseEvent, tx: Transaction) => {
    e.stopPropagation();
    if (!user) return;
    if (!confirm('ต้องการลบรายการนี้ใช่ไหม?')) return;
    const supabase = createClient();
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', tx.id)
      .eq('user_id', user.id);
    if (error) {
      showToast('ลบรายการไม่สำเร็จ', 'error');
      return;
    }
    showToast('ลบรายการเรียบร้อย');
    await refreshAll();
  };

  const [query, setQuery] = useState('');
  const [accountFilter, setAccountFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const subMap = useMemo(() => new Map(subcategories.map((s) => [s.id, s])), [subcategories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (accountFilter !== 'all') {
        if (tx.account_id !== accountFilter && tx.to_account_id !== accountFilter) return false;
      }
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (!q) return true;
      const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
      const sub = tx.subcategory_id ? subMap.get(tx.subcategory_id) : undefined;
      return (
        (tx.merchant?.toLowerCase().includes(q) ?? false) ||
        (tx.note?.toLowerCase().includes(q) ?? false) ||
        (tx.ref_no?.toLowerCase().includes(q) ?? false) ||
        (cat?.name.toLowerCase().includes(q) ?? false) ||
        (sub?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [accountFilter, catMap, query, subMap, transactions, typeFilter]);

  const grouped = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const dateKey = new Date(tx.occurred_at).toISOString().slice(0, 10);
      const list = groups.get(dateKey) ?? [];
      list.push(tx);
      groups.set(dateKey, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const handleExport = () => {
    exportTransactionsToExcel({
      transactions: filtered,
      accounts,
      categories,
      subcategories,
      customGroups,
      selectedAccountId: accountFilter,
      periodLabel: 'ทั้งหมดที่กรอง',
    });
    showToast('Export ไฟล์ Excel เรียบร้อยแล้ว');
  };

  return (
    <AppShell
      title="รายการทั้งหมด"
      subtitle={`${filtered.length} รายการ`}
      rightAction={
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleExport}
            className="flex h-9 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Excel</span>
          </button>
          <button
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
            className="flex h-9 items-center gap-1 rounded-full bg-emerald-500 px-3 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่ม</span>
          </button>
        </div>
      }
    >
      {/* Filters */}
      <div className="mb-4 space-y-2.5">
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาร้านค้า, หมวดหมู่, หมายเหตุ, เลขอ้างอิง..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium outline-none"
          >
            <option value="all">ทุกบัญชี</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.icon} {a.name}
              </option>
            ))}
          </select>

          <div className="flex gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
            {([
              ['all', 'ทั้งหมด'],
              ['expense', 'รายจ่าย'],
              ['income', 'รายรับ'],
              ['transfer', 'โอน'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setTypeFilter(val)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition',
                  typeFilter === val
                    ? 'bg-emerald-500 text-white'
                    : 'text-[var(--text-muted)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped list */}
      {grouped.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
          <p className="text-sm font-medium text-[var(--text-muted)]">
            ยังไม่มีรายการที่ตรงกับเงื่อนไข
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateKey, items]) => {
            const dayExpense = items
              .filter((t) => t.type === 'expense')
              .reduce((s, t) => s + Number(t.amount), 0);
            const dayIncome = items
              .filter((t) => t.type === 'income')
              .reduce((s, t) => s + Number(t.amount), 0);

            return (
              <div key={dateKey}>
                <div className="mb-1.5 flex items-center justify-between px-1 text-xs">
                  <span className="font-semibold text-[var(--text-muted)]">
                    {formatThaiDate(dateKey, true)}
                  </span>
                  <div className="flex items-center gap-2.5 font-medium">
                    {dayIncome > 0 && (
                      <span className="text-emerald-500">+{formatTHB(dayIncome)}</span>
                    )}
                    {dayExpense > 0 && (
                      <span className="text-rose-500">-{formatTHB(dayExpense)}</span>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  {items.map((tx) => {
                    const acc = accMap.get(tx.account_id);
                    const toAcc = tx.to_account_id ? accMap.get(tx.to_account_id) : undefined;
                    const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
                    const sub = tx.subcategory_id ? subMap.get(tx.subcategory_id) : undefined;

                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-[var(--surface-muted)]/60"
                      >
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                          style={{
                            backgroundColor:
                              tx.type === 'transfer'
                                ? 'rgba(14,165,233,0.15)'
                                : cat
                                ? `${cat.color}22`
                                : 'rgba(113,113,122,0.15)',
                          }}
                        >
                          {tx.type === 'transfer' ? (
                            <ArrowLeftRight className="h-4 w-4 text-sky-500" />
                          ) : (
                            cat?.icon ?? '📌'
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-semibold">
                              {tx.type === 'transfer'
                                ? `โอน: ${acc?.name ?? ''} → ${toAcc?.name ?? ''}`
                                : cat?.name ?? 'ไม่ระบุหมวดหมู่'}
                            </p>
                            {sub && (
                              <span className="shrink-0 rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                                {sub.name}
                              </span>
                            )}
                            {tx.source === 'slip' && (
                              <ScanLine className="h-3 w-3 shrink-0 text-emerald-500" />
                            )}
                          </div>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {formatThaiTime(tx.occurred_at)} · {acc?.name ?? '-'}
                            {tx.merchant ? ` · ${tx.merchant}` : ''}
                            {tx.note ? ` · ${tx.note}` : ''}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 text-right">
                          <p
                            className={cn(
                              'text-sm font-bold',
                              tx.type === 'income'
                                ? 'text-emerald-500'
                                : tx.type === 'expense'
                                ? 'text-rose-500'
                                : 'text-sky-500'
                            )}
                          >
                            {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                            {formatTHB(Number(tx.amount))}
                          </p>
                          <span
                            role="button"
                            tabIndex={0}
                            aria-label="ลบรายการ"
                            onClick={(e) => handleQuickDelete(e, tx)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editingTx}
        defaultAccountId={accountFilter}
      />
    </AppShell>
  );
}
