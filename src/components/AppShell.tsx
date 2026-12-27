'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import {
  LayoutDashboard,
  ListOrdered,
  ScanLine,
  Tags,
  Settings,
  Sun,
  Moon,
  Wallet,
  Loader2,
  Database,
} from 'lucide-react';
import { useData } from './DataProvider';
import { useTheme } from './ThemeProvider';
import { cn } from '@/lib/format';

const NAV_ITEMS = [
  { href: '/', label: 'สรุป', icon: LayoutDashboard },
  { href: '/transactions', label: 'รายการ', icon: ListOrdered },
  { href: '/scan', label: 'สแกนสลิป', icon: ScanLine, primary: true },
  { href: '/categories', label: 'หมวดหมู่', icon: Tags },
  { href: '/settings', label: 'ตั้งค่า', icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  rightAction,
  children,
}: {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, configured, loading } = useData();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!loading && configured && !user && pathname !== '/auth') {
      router.replace('/auth');
    }
  }, [configured, loading, pathname, router, user]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg)] text-[var(--text-muted)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
          <Wallet className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>กำลังโหลด Balance...</span>
        </div>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-10">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
            <Database className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">ตั้งค่าการเชื่อมต่อ Supabase</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
            แอป <strong>Balance</strong> พร้อมใช้งานแล้ว! เหลือเพียงเชื่อมต่อฐานข้อมูล Supabase เพื่อรองรับผู้ใช้หลายคนและการซิงก์ข้อมูลข้ามเครื่องบน iOS
          </p>
          <ol className="mt-4 space-y-2.5 text-sm text-[var(--text)]">
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-600 dark:text-emerald-400">1</span>
              <span>สร้างโปรเจกต์ฟรีที่ <strong>supabase.com</strong></span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-600 dark:text-emerald-400">2</span>
              <span>เปิด <strong>SQL Editor</strong> แล้วรันโค้ดจากไฟล์ <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">supabase/schema.sql</code></span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-600 dark:text-emerald-400">3</span>
              <span>นำ <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">URL</code> และ <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">anon key</code> มาใส่ในไฟล์ <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">.env.local</code></span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-600 dark:text-emerald-400">4</span>
              <span>รีสตาร์ต <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">npm run dev</code> แล้วเริ่มใช้งานได้เลย</span>
            </li>
          </ol>
          <p className="mt-4 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            ✓ ค่า <code>GEMINI_API_KEY</code> สำหรับอ่านสลิปถูกใส่ไว้ใน <code>.env.local</code> เรียบร้อยแล้ว
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <header className="safe-top sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight">{title}</h1>
            {subtitle && (
              <p className="truncate text-xs text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {rightAction}
            <button
              onClick={toggleTheme}
              aria-label="สลับโหมดสี"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] transition hover:opacity-80"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-4">{children}</main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-xl">
        <div className="mx-auto grid max-w-4xl grid-cols-5 items-end px-2 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            if (item.primary) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center justify-center pb-1"
                >
                  <span
                    className={cn(
                      '-mt-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/35 transition active:scale-95',
                      active && 'ring-4 ring-emerald-500/25'
                    )}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span
                    className={cn(
                      'mt-1 text-[10px] font-semibold',
                      active ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition',
                  active
                    ? 'text-emerald-500'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'stroke-[2.4]')} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
