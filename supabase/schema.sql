-- ============================================================
-- Balance App - Supabase PostgreSQL Schema
-- วิธีใช้: เปิด Supabase Dashboard -> SQL Editor -> วางโค้ดนี้ทั้งหมดแล้วกด Run
-- ============================================================

-- เปิดใช้งาน UUID
create extension if not exists "pgcrypto";

-- 1. Accounts (บัญชี/กระเป๋าเงิน)
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'bank' check (type in ('bank', 'cash', 'credit', 'ewallet', 'savings', 'investment', 'other')),
  initial_balance numeric(14, 2) not null default 0,
  color text not null default '#10b981',
  icon text not null default '💳',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Categories (หมวดหมู่หลัก รายรับ/รายจ่าย)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('expense', 'income')),
  icon text not null default '📌',
  color text not null default '#6366f1',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Subcategories (หมวดหมู่ย่อย)
create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Transactions (รายการรายรับ / รายจ่าย / โอนระหว่างบัญชี)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  to_account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  type text not null check (type in ('expense', 'income', 'transfer')),
  amount numeric(14, 2) not null check (amount >= 0),
  occurred_at timestamptz not null default now(),
  merchant text,
  bank_name text,
  ref_no text,
  note text,
  source text not null default 'manual' check (source in ('manual', 'slip')),
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date on public.transactions (user_id, occurred_at desc);
create index if not exists idx_transactions_ref_no on public.transactions (user_id, ref_no) where ref_no is not null;
create index if not exists idx_categories_user_type on public.categories (user_id, type, sort_order);

-- 5. Custom Category Groups (กลุ่มหมวดหมู่ที่ผู้ใช้ตั้งชื่อเองเพื่อวิเคราะห์บน Dashboard)
create table if not exists public.custom_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'expense' check (type in ('expense', 'income')),
  color text not null default '#8b5cf6',
  category_ids uuid[] not null default '{}',
  subcategory_ids uuid[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. Enable Row Level Security (แยกข้อมูลผู้ใช้แต่ละคนขาดจากกัน)
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.transactions enable row level security;
alter table public.custom_groups enable row level security;

-- Drop existing policies safely before recreating
drop policy if exists "Users manage own accounts" on public.accounts;
create policy "Users manage own accounts" on public.accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own categories" on public.categories;
create policy "Users manage own categories" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own subcategories" on public.subcategories;
create policy "Users manage own subcategories" on public.subcategories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own custom_groups" on public.custom_groups;
create policy "Users manage own custom_groups" on public.custom_groups
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
