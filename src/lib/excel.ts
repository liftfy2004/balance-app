import * as XLSX from 'xlsx';
import type { Account, Category, CustomGroup, Subcategory, Transaction } from './types';
import { formatThaiDate, formatThaiTime } from './format';

interface ExportOptions {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  subcategories: Subcategory[];
  customGroups: CustomGroup[];
  selectedAccountId: string; // 'all' or account id
  periodLabel: string;
}

function safeSheetName(name: string, used: Set<string>): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 28) || 'Account';
  let candidate = cleaned;
  let i = 2;
  while (used.has(candidate)) {
    candidate = `${cleaned.slice(0, 25)} ${i}`;
    i++;
  }
  used.add(candidate);
  return candidate;
}

export function exportTransactionsToExcel({
  transactions,
  accounts,
  categories,
  subcategories,
  customGroups,
  selectedAccountId,
  periodLabel,
}: ExportOptions) {
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const subMap = new Map(subcategories.map((s) => [s.id, s]));

  const wb = XLSX.utils.book_new();
  const usedSheetNames = new Set<string>();

  // 1) Summary Sheet
  let totalIncome = 0;
  let totalExpense = 0;
  let totalTransfer = 0;
  for (const tx of transactions) {
    const amt = Number(tx.amount);
    if (tx.type === 'income') totalIncome += amt;
    else if (tx.type === 'expense') totalExpense += amt;
    else totalTransfer += amt;
  }

  const summaryRows: (string | number)[][] = [
    ['รายงานสรุป Balance'],
    ['ช่วงเวลา', periodLabel],
    [
      'บัญชี',
      selectedAccountId === 'all'
        ? 'รวมทุกบัญชี'
        : accMap.get(selectedAccountId)?.name ?? '-',
    ],
    ['จำนวนรายการทั้งหมด', transactions.length],
    [],
    ['รายการสรุป', 'จำนวนเงิน (บาท)'],
    ['รายรับรวม', Number(totalIncome.toFixed(2))],
    ['รายจ่ายรวม', Number(totalExpense.toFixed(2))],
    ['คงเหลือสุทธิ (รายรับ - รายจ่าย)', Number((totalIncome - totalExpense).toFixed(2))],
    ['ยอดโอนระหว่างบัญชี', Number(totalTransfer.toFixed(2))],
    [],
    ['สรุปตามบัญชี', 'รายรับ', 'รายจ่าย', 'สุทธิ'],
  ];

  const scopedAccounts =
    selectedAccountId === 'all'
      ? accounts
      : accounts.filter((a) => a.id === selectedAccountId);

  for (const acc of scopedAccounts) {
    let inc = 0;
    let exp = 0;
    for (const tx of transactions) {
      if (tx.account_id !== acc.id) continue;
      if (tx.type === 'income') inc += Number(tx.amount);
      if (tx.type === 'expense') exp += Number(tx.amount);
    }
    summaryRows.push([
      acc.name,
      Number(inc.toFixed(2)),
      Number(exp.toFixed(2)),
      Number((inc - exp).toFixed(2)),
    ]);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, safeSheetName('สรุปภาพรวม', usedSheetNames));

  // 2) Transactions Sheet
  const txRows = transactions.map((tx) => {
    const acc = accMap.get(tx.account_id);
    const toAcc = tx.to_account_id ? accMap.get(tx.to_account_id) : undefined;
    const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
    const sub = tx.subcategory_id ? subMap.get(tx.subcategory_id) : undefined;
    const typeLabel =
      tx.type === 'income' ? 'รายรับ' : tx.type === 'expense' ? 'รายจ่าย' : 'โอนระหว่างบัญชี';

    return {
      วันที่: formatThaiDate(tx.occurred_at),
      เวลา: formatThaiTime(tx.occurred_at),
      ประเภท: typeLabel,
      บัญชี: acc?.name ?? '-',
      บัญชีปลายทาง: toAcc?.name ?? '',
      หมวดหมู่หลัก: cat ? `${cat.icon} ${cat.name}` : tx.type === 'transfer' ? 'โอนเงิน' : 'ไม่ระบุ',
      หมวดหมู่ย่อย: sub?.name ?? '',
      จำนวนเงิน: Number(tx.amount),
      ผู้รับหรือผู้โอน: tx.merchant ?? '',
      ธนาคาร: tx.bank_name ?? '',
      เลขอ้างอิง: tx.ref_no ?? '',
      หมายเหตุ: tx.note ?? '',
      ที่มา: tx.source === 'slip' ? 'สแกนสลิป' : 'กรอกเอง',
    };
  });

  const wsTx = XLSX.utils.json_to_sheet(
    txRows.length > 0 ? txRows : [{ หมายเหตุ: 'ไม่มีรายการในช่วงเวลานี้' }]
  );
  wsTx['!cols'] = [
    { wch: 16 }, { wch: 8 }, { wch: 14 }, { wch: 20 }, { wch: 20 },
    { wch: 24 }, { wch: 18 }, { wch: 14 }, { wch: 24 }, { wch: 16 },
    { wch: 22 }, { wch: 26 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, safeSheetName('รายการทั้งหมด', usedSheetNames));

  // 3) Category Summary Sheet
  const catTotals = new Map<string, { type: string; name: string; amount: number; count: number }>();
  for (const tx of transactions) {
    if (tx.type === 'transfer') continue;
    const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
    const key = `${tx.type}:${tx.category_id ?? 'none'}`;
    const existing = catTotals.get(key) ?? {
      type: tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      name: cat ? `${cat.icon} ${cat.name}` : 'ไม่ระบุหมวดหมู่',
      amount: 0,
      count: 0,
    };
    existing.amount += Number(tx.amount);
    existing.count += 1;
    catTotals.set(key, existing);
  }

  const catSummaryRows = Array.from(catTotals.values())
    .sort((a, b) => b.amount - a.amount)
    .map((r) => ({
      ประเภท: r.type,
      หมวดหมู่: r.name,
      จำนวนรายการ: r.count,
      ยอดรวม: Number(r.amount.toFixed(2)),
    }));

  const wsCat = XLSX.utils.json_to_sheet(
    catSummaryRows.length > 0 ? catSummaryRows : [{ หมวดหมู่: 'ไม่มีข้อมูล' }]
  );
  wsCat['!cols'] = [{ wch: 12 }, { wch: 28 }, { wch: 14 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsCat, safeSheetName('สรุปตามหมวดหมู่', usedSheetNames));

  // 4) Custom Groups Summary Sheet
  const groupRows = customGroups.map((g) => {
    const catSet = new Set(g.category_ids);
    const subSet = new Set(g.subcategory_ids);
    let total = 0;
    let count = 0;
    for (const tx of transactions) {
      if (tx.type !== g.type) continue;
      const hitCat = tx.category_id ? catSet.has(tx.category_id) : false;
      const hitSub = tx.subcategory_id ? subSet.has(tx.subcategory_id) : false;
      if (hitCat || hitSub) {
        total += Number(tx.amount);
        count += 1;
      }
    }
    const memberNames = [
      ...g.category_ids.map((id) => catMap.get(id)?.name).filter(Boolean),
      ...g.subcategory_ids.map((id) => subMap.get(id)?.name).filter(Boolean),
    ].join(', ');
    return {
      ชื่อกลุ่ม: g.name,
      ประเภท: g.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      หมวดหมู่ที่รวม: memberNames || '-',
      จำนวนรายการ: count,
      ยอดรวม: Number(total.toFixed(2)),
    };
  });

  const wsGroups = XLSX.utils.json_to_sheet(
    groupRows.length > 0 ? groupRows : [{ ชื่อกลุ่ม: 'ยังไม่ได้สร้างกลุ่มหมวดหมู่' }]
  );
  wsGroups['!cols'] = [{ wch: 24 }, { wch: 12 }, { wch: 40 }, { wch: 14 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsGroups, safeSheetName('กลุ่มที่ตั้งชื่อเอง', usedSheetNames));

  // 5) Per-account sheets when exporting ALL
  if (selectedAccountId === 'all') {
    for (const acc of accounts) {
      const accTxs = transactions.filter(
        (t) => t.account_id === acc.id || t.to_account_id === acc.id
      );
      if (accTxs.length === 0) continue;
      const rows = accTxs.map((tx) => {
        const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
        const sub = tx.subcategory_id ? subMap.get(tx.subcategory_id) : undefined;
        const isIncomingTransfer = tx.type === 'transfer' && tx.to_account_id === acc.id;
        return {
          วันที่: formatThaiDate(tx.occurred_at),
          เวลา: formatThaiTime(tx.occurred_at),
          ประเภท:
            tx.type === 'income'
              ? 'รายรับ'
              : tx.type === 'expense'
              ? 'รายจ่าย'
              : isIncomingTransfer
              ? 'รับโอน'
              : 'โอนออก',
          หมวดหมู่: cat ? `${cat.icon} ${cat.name}` : tx.type === 'transfer' ? 'โอนเงิน' : '-',
          หมวดหมู่ย่อย: sub?.name ?? '',
          จำนวนเงิน: Number(tx.amount),
          ผู้รับหรือผู้โอน: tx.merchant ?? '',
          หมายเหตุ: tx.note ?? '',
        };
      });
      const wsAcc = XLSX.utils.json_to_sheet(rows);
      wsAcc['!cols'] = [
        { wch: 16 }, { wch: 8 }, { wch: 12 }, { wch: 22 }, { wch: 16 },
        { wch: 14 }, { wch: 22 }, { wch: 24 },
      ];
      XLSX.utils.book_append_sheet(wb, wsAcc, safeSheetName(acc.name, usedSheetNames));
    }
  }

  const safePeriod = periodLabel.replace(/[\\/?*[\]:\s]+/g, '_');
  const filename = `Balance_${safePeriod}.xlsx`;
  XLSX.writeFile(wb, filename);
}
