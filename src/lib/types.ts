export type AccountType =
  | 'bank'
  | 'cash'
  | 'credit'
  | 'ewallet'
  | 'savings'
  | 'investment'
  | 'other';

export type CategoryType = 'expense' | 'income';
export type TransactionType = 'expense' | 'income' | 'transfer';

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  initial_balance: number;
  color: string;
  icon: string;
  sort_order: number;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface Subcategory {
  id: string;
  user_id: string;
  category_id: string;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  type: TransactionType;
  amount: number;
  occurred_at: string;
  merchant: string | null;
  bank_name: string | null;
  ref_no: string | null;
  note: string | null;
  source: 'manual' | 'slip';
  created_at: string;
}

export interface CustomGroup {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  color: string;
  category_ids: string[];
  subcategory_ids: string[];
  sort_order: number;
  created_at: string;
}

export type PeriodMode = 'day' | 'month' | 'year' | 'custom';

export interface ParsedSlipResult {
  amount: number | null;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:mm
  merchant: string | null;
  bank_name: string | null;
  ref_no: string | null;
  type_guess: 'expense' | 'income' | 'transfer';
  note: string | null;
  raw_summary?: string | null;
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  bank: 'บัญชีธนาคาร',
  cash: 'เงินสด',
  credit: 'บัตรเครดิต',
  ewallet: 'E-Wallet',
  savings: 'เงินเก็บ',
  investment: 'การลงทุน',
  other: 'อื่นๆ',
};

export const COLOR_PALETTE = [
  '#10b981', '#059669', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#ef4444', '#f97316', '#f59e0b',
  '#eab308', '#84cc16', '#22c55e', '#64748b', '#78716c',
];
