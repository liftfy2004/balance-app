'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet, Mail, Lock, Loader2, Eye, EyeOff } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useData } from '@/components/DataProvider';
import { useToast } from '@/components/Toast';

export default function AuthPage() {
  const router = useRouter();
  const { user, loading } = useData();
  const { showToast } = useToast();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace('/');
    }
  }, [loading, router, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      showToast('ยังไม่ได้ตั้งค่า Supabase ใน .env.local', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const supabase = createClient();
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        showToast('เข้าสู่ระบบสำเร็จ');
        router.replace('/');
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          showToast('สมัครสมาชิกและเข้าสู่ระบบเรียบร้อย');
          router.replace('/');
        } else {
          showToast('สมัครสำเร็จ! กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ', 'info');
          setMode('login');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาด';
      showToast(
        msg.includes('Invalid login')
          ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
          : msg.includes('already registered')
          ? 'อีเมลนี้ถูกใช้งานแล้ว'
          : msg,
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-xl shadow-emerald-500/25">
            <Wallet className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Balance</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            บันทึกรายรับรายจ่าย · อ่านสลิป · แยกบัญชี · วิเคราะห์ครบ
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-[var(--surface-muted)] p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                mode === 'signup'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                อีเมล
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 focus-within:border-emerald-500">
                <Mail className="h-4 w-4 text-[var(--text-muted)]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                รหัสผ่าน
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 focus-within:border-emerald-500">
                <Lock className="h-4 w-4 text-[var(--text-muted)]" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className="w-full bg-transparent text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="text-[var(--text-muted)]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex h-11 w-11/12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === 'login' ? 'เข้าสู่ระบบ' : 'สร้างบัญชีผู้ใช้'}</span>
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
          เปิดใน Safari บน iOS แล้วกด <strong>แชร์ → เพิ่มไปยังหน้าจอโฮม</strong> เพื่อใช้เหมือนแอปจริง
        </p>
      </div>
    </div>
  );
}
