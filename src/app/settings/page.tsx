'use client';

import { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  LogOut,
  KeyRound,
  Download,
  Sun,
  Moon,
  X,
  Loader2,
  Smartphone,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ACCOUNT_EMOJIS, EmojiPicker, IconValue } from '@/components/EmojiPicker';
import { useData } from '@/components/DataProvider';
import { useTheme } from '@/components/ThemeProvider';
import { useToast } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { exportTransactionsToExcel } from '@/lib/excel';
import { cn, formatTHB } from '@/lib/format';
import {
  ACCOUNT_TYPE_LABELS,
  COLOR_PALETTE,
  type Account,
  type AccountType,
} from '@/lib/types';

export default function SettingsPage() {
  const {
    user,
    accounts,
    categories,
    subcategories,
    transactions,
    customGroups,
    accountBalances,
    refreshAll,
    signOut,
    geminiKeyOverride,
    setGeminiKeyOverride,
  } = useData();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [keyInput, setKeyInput] = useState(geminiKeyOverride);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [initialBalance, setInitialBalance] = useState('0');
  const [icon, setIcon] = useState('🏦');
  const [color, setColor] = useState('#10b981');
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setType('bank');
    setInitialBalance('0');
    setIcon('🏦');
    setColor(COLOR_PALETTE[0]);
    setModalOpen(true);
  };

  const openEdit = (acc: Account) => {
    setEditing(acc);
    setName(acc.name);
    setType(acc.type);
    setInitialBalance(String(acc.initial_balance));
    setIcon(acc.icon);
    setColor(acc.color);
    setModalOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        user_id: user.id,
        name: name.trim(),
        type,
        initial_balance: Number(initialBalance) || 0,
        icon: icon.trim() || '💳',
        color,
      };
      if (editing) {
        const { error } = await supabase
          .from('accounts')
          .update(payload)
          .eq('id', editing.id)
          .eq('user_id', user.id);
        if (error) throw error;
        showToast('แก้ไขบัญชีเรียบร้อย');
      } else {
        const { error } = await supabase
          .from('accounts')
          .insert({ ...payload, sort_order: accounts.length });
        if (error) throw error;
        showToast('เพิ่มบัญชีใหม่เรียบร้อย');
      }
      await refreshAll();
      setModalOpen(false);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'ไม่ทราบสาเหตุ';
      console.error('Save account error:', err);
      showToast(`บันทึกบัญชีไม่สำเร็จ: ${msg}`, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (acc: Account) => {
    if (accounts.length <= 1) {
      showToast('ต้องมีอย่างน้อย 1 บัญชีในระบบ', 'error');
      return;
    }
    if (!confirm(`ต้องการลบบัญชี "${acc.name}" และรายการในบัญชีนี้ใช่ไหม?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from('accounts').delete().eq('id', acc.id);
    if (error) {
      showToast('ลบบัญชีไม่สำเร็จ', 'error');
      return;
    }
    showToast('ลบบัญชีเรียบร้อย');
    await refreshAll();
  };

  const handleExportAll = () => {
    exportTransactionsToExcel({
      transactions,
      accounts,
      categories,
      subcategories,
      customGroups,
      selectedAccountId: 'all',
      periodLabel: 'ข้อมูลทั้งหมด',
    });
    showToast('Export ไฟล์ Excel ทั้งหมดเรียบร้อย');
  };

  const saveGeminiKey = () => {
    setGeminiKeyOverride(keyInput);
    showToast(
      keyInput.trim()
        ? 'บันทึก Gemini API Key ส่วนตัวแล้ว'
        : 'ล้าง Key ส่วนตัว (กลับไปใช้ค่าเริ่มต้นของระบบ)'
    );
  };

  return (
    <AppShell
      title="ตั้งค่า & บัญชี"
      subtitle={user?.email ?? ''}
    >
      <div className="space-y-5">
        {/* Accounts section */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-muted)]">
              บัญชี / กระเป๋าเงิน ({accounts.length})
            </h2>
            <button
              onClick={openAdd}
              className="flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              เพิ่มบัญชี
            </button>
          </div>

          <div className="space-y-2">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3"
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-xl"
                  style={{ backgroundColor: `${acc.color}22` }}
                >
                  <IconValue icon={acc.icon} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{acc.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {ACCOUNT_TYPE_LABELS[acc.type]} · ยอดปัจจุบัน{' '}
                    <span className="font-semibold text-[var(--text)]">
                      {formatTHB(accountBalances[acc.id] ?? 0)}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => openEdit(acc)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteAccount(acc)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Gemini API Key Override */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-2 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-bold">Gemini API Key ส่วนตัว (ไม่บังคับ)</h2>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-[var(--text-muted)]">
            ระบบใช้ API Key จากฝั่ง Server เป็นค่าเริ่มต้นอยู่แล้ว แต่หากต้องการใช้ Key ส่วนตัวของคุณเองสามารถกรอกทับได้ที่นี่ (เก็บเฉพาะในเครื่องนี้)
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="เว้นว่างเพื่อใช้ Key ของระบบ"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs outline-none focus:border-emerald-500"
            />
            <button
              onClick={saveGeminiKey}
              className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white"
            >
              บันทึก
            </button>
          </div>
        </section>

        {/* General & Export */}
        <section className="divide-y divide-[var(--border)] overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
          <button
            onClick={toggleTheme}
            className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-indigo-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              ธีมการแสดงผล
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
            </span>
          </button>

          <button
            onClick={handleExportAll}
            className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              <Download className="h-4 w-4 text-emerald-500" />
              Export ข้อมูลทั้งหมดเป็น Excel (.xlsx)
            </span>
            <span className="text-xs text-[var(--text-muted)]">5 Sheets</span>
          </button>

          <div className="flex items-start gap-2.5 px-4 py-3.5 text-xs text-[var(--text-muted)]">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
            <span>
              <strong>ติดตั้งบน iPhone / iPad:</strong> เปิดเว็บนี้ใน Safari แล้วกดปุ่ม <strong>แชร์ (Share)</strong> → <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
            </span>
          </div>
        </section>

        {/* Sign out */}
        <button
          onClick={signOut}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          ออกจากระบบ
        </button>
      </div>

      {/* Add/Edit Account Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveAccount}
            className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editing ? 'แก้ไขบัญชี' : 'เพิ่มบัญชีใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-[72px_1fr] gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[var(--text-muted)]">อีโมจิ</label>
                  <input
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] py-2.5 text-center text-xl outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--text-muted)]">ชื่อบัญชี</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น กสิกรส่วนตัว, บัญชีร้าน"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[var(--text-muted)]">ประเภท</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as AccountType)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none"
                  >
                    {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--text-muted)]">ยอดเริ่มต้น (บาท)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-muted)]">เลือกไอคอนบัญชี</label>
                <EmojiPicker value={icon} onChange={setIcon} emojis={ACCOUNT_EMOJIS} />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-muted)]">สีประจำบัญชี</label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={cn(
                        'h-7 w-7 rounded-full transition',
                        color === c && 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface)]'
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-semibold text-white"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editing ? 'บันทึกการแก้ไข' : 'สร้างบัญชี'}</span>
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
