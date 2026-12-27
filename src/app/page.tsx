'use client';

import { useMemo, useState } from 'react';
import {
  addDays,
  addMonths,
  addYears,
  getDaysInMonth,
  isWithinInterval,
} from 'date-fns';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  TrendingUp,
  TrendingDown,
  Scale,
  Layers,
  Pencil,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { IconValue } from '@/components/EmojiPicker';
import { TransactionModal } from '@/components/TransactionModal';
import { CustomGroupModal } from '@/components/CustomGroupModal';
import { useData } from '@/components/DataProvider';
import { useToast } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { exportTransactionsToExcel } from '@/lib/excel';
import {
  cn,
  formatCompactTHB,
  formatTHB,
  getPeriodRange,
  thaiMonthShort,
  toLocalDateInput,
} from '@/lib/format';
import type { CustomGroup, PeriodMode } from '@/lib/types';

export default function DashboardPage() {
  const {
    accounts,
    categories,
    subcategories,
    transactions,
    customGroups,
    accountBalances,
    refreshAll,
  } = useData();
  const { showToast } = useToast();

  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(new Date());
  const [customStart, setCustomStart] = useState(
    toLocalDateInput(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  );
  const [customEnd, setCustomEnd] = useState(toLocalDateInput(new Date()));
  const [drillCategoryId, setDrillCategoryId] = useState<string | null>(null);
  const [pieType, setPieType] = useState<'expense' | 'income'>('expense');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<CustomGroup | null>(null);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const subMap = useMemo(() => new Map(subcategories.map((s) => [s.id, s])), [subcategories]);

  const { start, end, label: periodLabel } = useMemo(
    () => getPeriodRange(periodMode, anchorDate, customStart, customEnd),
    [anchorDate, customEnd, customStart, periodMode]
  );

  const scopedTxs = useMemo(() => {
    return transactions.filter((tx) => {
      const d = new Date(tx.occurred_at);
      if (!isWithinInterval(d, { start, end })) return false;
      if (selectedAccountId !== 'all') {
        if (tx.account_id !== selectedAccountId && tx.to_account_id !== selectedAccountId) {
          return false;
        }
      }
      return true;
    });
  }, [end, selectedAccountId, start, transactions]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of scopedTxs) {
      if (tx.type === 'transfer') continue;
      if (selectedAccountId !== 'all' && tx.account_id !== selectedAccountId) continue;
      if (tx.type === 'income') income += Number(tx.amount);
      if (tx.type === 'expense') expense += Number(tx.amount);
    }
    return { income, expense, net: income - expense };
  }, [scopedTxs, selectedAccountId]);

  const totalBalanceAll = useMemo(() => {
    if (selectedAccountId !== 'all') return accountBalances[selectedAccountId] ?? 0;
    return Object.values(accountBalances).reduce((s, v) => s + v, 0);
  }, [accountBalances, selectedAccountId]);

  // Pie Chart data (category OR drill-down subcategory)
  const pieData = useMemo(() => {
    const map = new Map<string, { id: string; name: string; icon: string; color: string; value: number }>();

    for (const tx of scopedTxs) {
      if (tx.type !== pieType) continue;
      if (selectedAccountId !== 'all' && tx.account_id !== selectedAccountId) continue;

      if (drillCategoryId) {
        if (tx.category_id !== drillCategoryId) continue;
        const sub = tx.subcategory_id ? subMap.get(tx.subcategory_id) : undefined;
        const key = sub?.id ?? '__none__';
        const cur = map.get(key) ?? {
          id: key,
          name: sub?.name ?? 'ไม่ระบุหมวดย่อย',
          icon: '•',
          color: catMap.get(drillCategoryId)?.color ?? '#64748b',
          value: 0,
        };
        cur.value += Number(tx.amount);
        map.set(key, cur);
      } else {
        const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
        const key = cat?.id ?? '__none__';
        const cur = map.get(key) ?? {
          id: key,
          name: cat?.name ?? 'ไม่ระบุหมวดหมู่',
          icon: cat?.icon ?? '📌',
          color: cat?.color ?? '#64748b',
          value: 0,
        };
        cur.value += Number(tx.amount);
        map.set(key, cur);
      }
    }

    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [catMap, drillCategoryId, pieType, scopedTxs, selectedAccountId, subMap]);

  const pieTotal = useMemo(() => pieData.reduce((s, d) => s + d.value, 0), [pieData]);

  // Bar chart data (Yearly -> 12 months, Month -> days, Day/Custom -> by day)
  const barData = useMemo(() => {
    if (periodMode === 'year') {
      const months = Array.from({ length: 12 }, (_, idx) => ({
        label: thaiMonthShort(idx),
        รายรับ: 0,
        รายจ่าย: 0,
      }));
      for (const tx of scopedTxs) {
        if (tx.type === 'transfer') continue;
        if (selectedAccountId !== 'all' && tx.account_id !== selectedAccountId) continue;
        const m = new Date(tx.occurred_at).getMonth();
        if (tx.type === 'income') months[m].รายรับ += Number(tx.amount);
        else months[m].รายจ่าย += Number(tx.amount);
      }
      return months;
    }

    if (periodMode === 'month') {
      const daysCount = getDaysInMonth(anchorDate);
      const days = Array.from({ length: daysCount }, (_, i) => ({
        label: String(i + 1),
        รายรับ: 0,
        รายจ่าย: 0,
      }));
      for (const tx of scopedTxs) {
        if (tx.type === 'transfer') continue;
        if (selectedAccountId !== 'all' && tx.account_id !== selectedAccountId) continue;
        const dayIdx = new Date(tx.occurred_at).getDate() - 1;
        if (dayIdx >= 0 && dayIdx < daysCount) {
          if (tx.type === 'income') days[dayIdx].รายรับ += Number(tx.amount);
          else days[dayIdx].รายจ่าย += Number(tx.amount);
        }
      }
      return days;
    }

    const byDate = new Map<string, { label: string; รายรับ: number; รายจ่าย: number }>();
    for (const tx of scopedTxs) {
      if (tx.type === 'transfer') continue;
      if (selectedAccountId !== 'all' && tx.account_id !== selectedAccountId) continue;
      const d = new Date(tx.occurred_at);
      const key = toLocalDateInput(d);
      const cur = byDate.get(key) ?? {
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        รายรับ: 0,
        รายจ่าย: 0,
      };
      if (tx.type === 'income') cur.รายรับ += Number(tx.amount);
      else cur.รายจ่าย += Number(tx.amount);
      byDate.set(key, cur);
    }
    return Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => v);
  }, [anchorDate, periodMode, scopedTxs, selectedAccountId]);

  // Top Spending list
  const topSpending = useMemo(() => {
    return scopedTxs
      .filter(
        (t) =>
          t.type === 'expense' &&
          (selectedAccountId === 'all' || t.account_id === selectedAccountId)
      )
      .sort((a, b) => Number(b.amount) - Number(a.amount))
      .slice(0, 5);
  }, [scopedTxs, selectedAccountId]);

  // Custom Group Calculations
  const groupStats = useMemo(() => {
    return customGroups.map((g) => {
      const catSet = new Set(g.category_ids ?? []);
      const subSet = new Set(g.subcategory_ids ?? []);
      let total = 0;
      let count = 0;
      for (const tx of scopedTxs) {
        if (tx.type !== g.type) continue;
        if (selectedAccountId !== 'all' && tx.account_id !== selectedAccountId) continue;
        const hitCat = tx.category_id ? catSet.has(tx.category_id) : false;
        const hitSub = tx.subcategory_id ? subSet.has(tx.subcategory_id) : false;
        if (hitCat || hitSub) {
          total += Number(tx.amount);
          count++;
        }
      }
      const denom = g.type === 'expense' ? totals.expense : totals.income;
      const pct = denom > 0 ? Math.min(100, (total / denom) * 100) : 0;
      return { group: g, total, count, pct };
    });
  }, [customGroups, scopedTxs, selectedAccountId, totals.expense, totals.income]);

  const stepPeriod = (dir: -1 | 1) => {
    if (periodMode === 'day') setAnchorDate((d) => addDays(d, dir));
    else if (periodMode === 'month') setAnchorDate((d) => addMonths(d, dir));
    else if (periodMode === 'year') setAnchorDate((d) => addYears(d, dir));
  };

  const handleExport = () => {
    exportTransactionsToExcel({
      transactions: scopedTxs,
      accounts,
      categories,
      subcategories,
      customGroups,
      selectedAccountId,
      periodLabel,
    });
    showToast('Export ไฟล์ Excel (5 Sheets) เรียบร้อยแล้ว');
  };

  const handleDeleteGroup = async (g: CustomGroup) => {
    if (!confirm(`ต้องการลบกลุ่ม "${g.name}" ใช่ไหม?`)) return;
    const supabase = createClient();
    await supabase.from('custom_groups').delete().eq('id', g.id);
    await refreshAll();
    showToast('ลบกลุ่มหมวดหมู่แล้ว');
  };

  const drillCategory = drillCategoryId ? catMap.get(drillCategoryId) : undefined;

  return (
    <AppShell
      title="Balance"
      subtitle={
        selectedAccountId === 'all'
          ? 'รวมทุกบัญชี'
          : accounts.find((a) => a.id === selectedAccountId)?.name ?? ''
      }
      rightAction={
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleExport}
            className="flex h-9 items-center gap-1 rounded-full bg-white/20 px-3 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/30"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Excel</span>
          </button>
          <button
            onClick={() => setTxModalOpen(true)}
            className="flex h-9 items-center gap-1 rounded-full bg-white px-3.5 text-xs font-bold text-emerald-700 shadow-sm transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>จด</span>
          </button>
        </div>
      }
      headerContent={
        <div className="flex gap-2.5 overflow-x-auto pb-1 pt-1">
          <button
            onClick={() => setSelectedAccountId('all')}
            className={cn(
              'flex w-16 shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition',
              selectedAccountId === 'all'
                ? 'bg-white/28 ring-2 ring-white/70'
                : 'bg-white/10 hover:bg-white/20'
            )}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 text-lg shadow-sm">
              🌐
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold text-white">
              ทั้งหมด
            </span>
          </button>

          {accounts.map((acc) => (
            <button
              key={acc.id}
              onClick={() => setSelectedAccountId(acc.id)}
              className={cn(
                'flex w-16 shrink-0 flex-col items-center gap-1.5 rounded-2xl p-2 transition',
                selectedAccountId === acc.id
                  ? 'bg-white/28 ring-2 ring-white/70'
                  : 'bg-white/10 hover:bg-white/20'
              )}
            >
              <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white/90 text-lg shadow-sm">
                <IconValue icon={acc.icon} />
              </span>
              <span className="w-full truncate text-center text-[10px] font-semibold text-white">
                {acc.name}
              </span>
            </button>
          ))}

          <a
            href="/settings"
            className="flex w-16 shrink-0 flex-col items-center gap-1.5 rounded-2xl bg-white/10 p-2 transition hover:bg-white/20"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-white/70 bg-white/10 text-white">
              <Plus className="h-5 w-5" />
            </span>
            <span className="w-full truncate text-center text-[10px] font-semibold text-white">
              เพิ่มบัญชี
            </span>
          </a>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Period switcher */}
        <div className="soft-card rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
            {([
              ['day', 'รายวัน'],
              ['month', 'รายเดือน'],
              ['year', 'รายปี'],
              ['custom', 'กำหนดเอง'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setPeriodMode(val)}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-semibold transition',
                  periodMode === val
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {periodMode === 'custom' ? (
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none"
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs outline-none"
              />
            </div>
          ) : (
            <div className="mt-2.5 flex items-center justify-between px-1">
              <button
                onClick={() => stepPeriod(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold">{periodLabel}</span>
              <button
                onClick={() => stepPeriod(1)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Total balance hero + KPI Cards (soft card style matching reference) */}
        <div className="soft-card rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
              {selectedAccountId === 'all' ? '🌐 รวมทุกบัญชี' : '💳 บัญชีที่เลือก'}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {periodLabel}
            </span>
          </div>
          <p
            className={cn(
              'mt-2.5 text-3xl font-extrabold tracking-tight',
              totalBalanceAll >= 0 ? 'text-emerald-500' : 'text-rose-500'
            )}
          >
            {formatTHB(totalBalanceAll)}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3.5">
            <div className="rounded-2xl bg-[var(--surface-muted)]/70 p-2.5">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                รายรับ
              </div>
              <p className="mt-0.5 truncate text-sm font-bold text-emerald-500">
                {formatTHB(totals.income)}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-muted)]/70 p-2.5">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                รายจ่าย
              </div>
              <p className="mt-0.5 truncate text-sm font-bold text-rose-500">
                {formatTHB(totals.expense)}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-muted)]/70 p-2.5">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                <Scale className="h-3.5 w-3.5 text-pink-500" />
                สุทธิ
              </div>
              <p
                className={cn(
                  'mt-0.5 truncate text-sm font-bold',
                  totals.net >= 0 ? 'text-emerald-500' : 'text-rose-500'
                )}
              >
                {formatTHB(totals.net, true)}
              </p>
            </div>
          </div>
        </div>

        {/* Account Balance Mini Cards when viewing All */}
        {selectedAccountId === 'all' && accounts.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => setSelectedAccountId(acc.id)}
                className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition hover:border-emerald-500/40"
              >
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <span>{acc.icon}</span>
                  <span className="truncate font-medium">{acc.name}</span>
                </div>
                <p className="mt-1 truncate text-base font-bold">
                  {formatTHB(accountBalances[acc.id] ?? 0)}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* Custom Category Groups Analysis */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-violet-500" />
              <h2 className="text-sm font-bold">กลุ่มหมวดหมู่ที่ตั้งชื่อเอง</h2>
            </div>
            <button
              onClick={() => {
                setEditingGroup(null);
                setGroupModalOpen(true);
              }}
              className="flex items-center gap-1 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400"
            >
              <Plus className="h-3.5 w-3.5" />
              สร้างกลุ่ม
            </button>
          </div>

          {groupStats.length === 0 ? (
            <p className="rounded-2xl bg-[var(--surface-muted)]/60 px-4 py-5 text-center text-xs text-[var(--text-muted)]">
              เลือกหลายหมวดหมู่หรือหมวดย่อยมารวมกันแล้วตั้งชื่อใหม่เพื่อวิเคราะห์ยอดรวมได้ เช่น “ค่ากินทั้งหมด” หรือ “Fixed Costs”
            </p>
          ) : (
            <div className="space-y-2.5">
              {groupStats.map(({ group, total, count, pct }) => (
                <div
                  key={group.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: group.color }}
                        />
                        <p className="truncate text-sm font-bold">{group.name}</p>
                        <span className="shrink-0 rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                          {group.type === 'expense' ? 'รายจ่าย' : 'รายรับ'} · {count} รายการ
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="mr-1 text-sm font-bold">{formatTHB(total)}</span>
                      <button
                        onClick={() => {
                          setEditingGroup(group);
                          setGroupModalOpen(true);
                        }}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteGroup(group)}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: group.color }}
                    />
                  </div>
                  <p className="mt-1 text-right text-[10px] text-[var(--text-muted)]">
                    คิดเป็น {pct.toFixed(1)}% ของ{group.type === 'expense' ? 'รายจ่าย' : 'รายรับ'}ในช่วงนี้
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pie chart by Category with Subcategory drill-down */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {drillCategoryId && (
                <button
                  onClick={() => setDrillCategoryId(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-muted)]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <h2 className="text-sm font-bold">
                {drillCategory
                  ? `${drillCategory.icon} ${drillCategory.name} (หมวดย่อย)`
                  : 'สัดส่วนตามหมวดหมู่'}
              </h2>
            </div>
            {!drillCategoryId && (
              <div className="flex gap-1 rounded-xl bg-[var(--surface-muted)] p-0.5">
                {([
                  ['expense', 'รายจ่าย'],
                  ['income', 'รายรับ'],
                ] as const).map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setPieType(v)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[11px] font-semibold',
                      pieType === v
                        ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
          </div>

          {pieData.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              ไม่มีข้อมูลในช่วงเวลานี้
            </p>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={2}
                      onClick={(entry) => {
                        if (!drillCategoryId && entry?.id && entry.id !== '__none__') {
                          setDrillCategoryId(entry.id);
                        }
                      }}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} className="cursor-pointer outline-none" />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => formatTHB(val)}
                      contentStyle={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {pieData.map((item) => {
                  const pct = pieTotal > 0 ? (item.value / pieTotal) * 100 : 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={Boolean(drillCategoryId) || item.id === '__none__'}
                      onClick={() => setDrillCategoryId(item.id)}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition hover:bg-[var(--surface-muted)] disabled:hover:bg-transparent"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-medium">
                        {item.icon} {item.name}
                      </span>
                      <span className="ml-auto shrink-0 font-bold">{formatTHB(item.value)}</span>
                      <span className="w-10 shrink-0 text-right text-[10px] text-[var(--text-muted)]">
                        {pct.toFixed(0)}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Bar chart */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="mb-3 text-sm font-bold">
            เปรียบเทียบรายรับ - รายจ่าย ({periodMode === 'year' ? 'รายเดือนทั้งปี' : periodMode === 'month' ? 'รายวันในเดือน' : 'ตามช่วงเวลา'})
          </h2>
          {barData.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">
              ไม่มีข้อมูลในช่วงเวลานี้
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.18)" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={formatCompactTHB} tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={(val: number) => formatTHB(val)}
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="รายรับ" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="รายจ่าย" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Top Spending */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="mb-3 text-sm font-bold">Top Spending (รายจ่ายสูงสุด 5 อันดับ)</h2>
          {topSpending.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              ยังไม่มีรายการรายจ่ายในช่วงเวลานี้
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {topSpending.map((tx, idx) => {
                const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
                return (
                  <div key={tx.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-xs font-bold text-[var(--text-muted)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {cat?.icon ?? '📌'} {tx.merchant || cat?.name || 'ไม่ระบุ'}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {cat?.name ?? '-'} {tx.note ? `· ${tx.note}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-rose-500">
                      -{formatTHB(Number(tx.amount))}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        defaultAccountId={selectedAccountId}
      />

      <CustomGroupModal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        editing={editingGroup}
      />
    </AppShell>
  );
}
