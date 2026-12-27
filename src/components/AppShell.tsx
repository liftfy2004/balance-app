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
  { href: '/settings', label: 'เพิ่มเติม', icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  rightAction,
  headerContent,
  children,
}: {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  headerContent?: React.ReactNode;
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
        <div className="pink-header flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg shadow-pink-500/30">
          <Wallet className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-pink-500" />
          <span>กำลังโหลด Balance...</span>
        </div>
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-10">
        <div className="soft-card rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-500/15 text-pink-500">
            <Database className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">ตั้งค่าการเชื่อมต่อ Supabase</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
            กรุณาใส่ <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> และ{' '}
            <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> ในไฟล์ <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">.env.local</code>
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24">
      <header className="safe-top pink-header relative z-20 rounded-b-[28px] text-white shadow-sm">
        <div className="mx-auto max-w-4xl px-4 pb-4 pt-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
              {subtitle && (
                <p className="truncate text-xs text-white/80">{subtitle}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {rightAction}
              <button
                onClick={toggleTheme}
                aria-label="สลับโหมดสี"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-200" />
                ) : (
                  <Moon className="h-4 w-4 text-white" />
                )}
              </button>
            </div>
          </div>

          {headerContent && <div className="mt-3">{headerContent}</div>}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-4">{children}</main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xl">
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
                      'pink-header -mt-6 flex h-13 w-13 items-center justify-center rounded-2xl text-white shadow-lg shadow-pink-500/35 transition active:scale-95',
                      active && 'ring-4 ring-pink-500/25'
                    )}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span
                    className={cn(
                      'mt-1 text-[10px] font-semibold',
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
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
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                )}
              >
                <Icon className={cn('h-5 w-5', active && 'stroke-[2.4]')} />
                <span className="text-[10px] font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
