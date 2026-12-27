import {
  endOfDay,
  endOfMonth,
  endOfYear,
  format,
  startOfDay,
  startOfMonth,
  startOfYear,
} from 'date-fns';
import type { PeriodMode } from './types';

export function formatTHB(amount: number, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);
  if (amount < 0) return `-฿${formatted}`;
  if (showSign && amount > 0) return `+฿${formatted}`;
  return `฿${formatted}`;
}

export function formatCompactTHB(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}฿${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}฿${(abs / 1_000).toFixed(1)}k`;
  return `${sign}฿${Math.round(abs)}`;
}

const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

const THAI_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

export function formatThaiDate(dateInput: string | Date, full = false): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '-';
  const day = d.getDate();
  const month = full ? THAI_MONTHS_FULL[d.getMonth()] : THAI_MONTHS_SHORT[d.getMonth()];
  const beYear = d.getFullYear() + 543;
  return `${day} ${month} ${beYear}`;
}

export function formatThaiMonthYear(dateInput: Date): string {
  return `${THAI_MONTHS_FULL[dateInput.getMonth()]} ${dateInput.getFullYear() + 543}`;
}

export function formatThaiTime(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return '';
  return format(d, 'HH:mm');
}

export function toLocalDateInput(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function toLocalTimeInput(d: Date): string {
  return format(d, 'HH:mm');
}

export function getPeriodRange(
  mode: PeriodMode,
  anchorDate: Date,
  customStart?: string,
  customEnd?: string
): { start: Date; end: Date; label: string } {
  if (mode === 'day') {
    const start = startOfDay(anchorDate);
    const end = endOfDay(anchorDate);
    return { start, end, label: formatThaiDate(anchorDate, true) };
  }
  if (mode === 'month') {
    const start = startOfMonth(anchorDate);
    const end = endOfMonth(anchorDate);
    return { start, end, label: formatThaiMonthYear(anchorDate) };
  }
  if (mode === 'year') {
    const start = startOfYear(anchorDate);
    const end = endOfYear(anchorDate);
    return { start, end, label: `ปี พ.ศ. ${anchorDate.getFullYear() + 543}` };
  }
  const s = customStart ? startOfDay(new Date(customStart)) : startOfMonth(anchorDate);
  const e = customEnd ? endOfDay(new Date(customEnd)) : endOfDay(anchorDate);
  return { start: s, end: e, label: `${formatThaiDate(s)} - ${formatThaiDate(e)}` };
}

export function thaiMonthShort(index: number): string {
  return THAI_MONTHS_SHORT[index] ?? '';
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}
