'use client';

import { useEffect, useState } from 'react';
import { X, Loader2, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useData } from './DataProvider';
import { useToast } from './Toast';
import { cn } from '@/lib/format';
import {
  COLOR_PALETTE,
  type CategoryType,
  type CustomGroup,
} from '@/lib/types';

interface CustomGroupModalProps {
  open: boolean;
  onClose: () => void;
  editing?: CustomGroup | null;
}

export function CustomGroupModal({ open, onClose, editing }: CustomGroupModalProps) {
  const { user, categories, subcategories, refreshAll } = useData();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [type, setType] = useState<CategoryType>('expense');
  const [color, setColor] = useState('#8b5cf6');
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [selectedSubs, setSelectedSubs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setType(editing.type);
      setColor(editing.color);
      setSelectedCats(editing.category_ids ?? []);
      setSelectedSubs(editing.subcategory_ids ?? []);
    } else {
      setName('');
      setType('expense');
      setColor('#8b5cf6');
      setSelectedCats([]);
      setSelectedSubs([]);
    }
  }, [editing, open]);

  if (!open) return null;

  const toggleCat = (id: string) => {
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSub = (id: string) => {
    setSelectedSubs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    if (selectedCats.length === 0 && selectedSubs.length === 0) {
      showToast('กรุณาเลือกอย่างน้อย 1 หมวดหมู่หรือหมวดย่อย', 'error');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        user_id: user.id,
        name: name.trim(),
        type,
        color,
        category_ids: selectedCats,
        subcategory_ids: selectedSubs,
      };
      if (editing) {
        const { error } = await supabase
          .from('custom_groups')
          .update(payload)
          .eq('id', editing.id)
          .eq('user_id', user.id);
        if (error) throw error;
        showToast('แก้ไขกลุ่มหมวดหมู่แล้ว');
      } else {
        const { error } = await supabase.from('custom_groups').insert(payload);
        if (error) throw error;
        showToast('สร้างกลุ่มหมวดหมู่ใหม่แล้ว');
      }
      await refreshAll();
      onClose();
    } catch {
      showToast('บันทึกกลุ่มไม่สำเร็จ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const visibleCats = categories.filter((c) => c.type === type);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={handleSave}
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5">
          <h3 className="text-base font-bold">
            {editing ? 'แก้ไขกลุ่มหมวดหมู่' : 'สร้างกลุ่มหมวดหมู่เพื่อวิเคราะห์'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-muted)]">
              ชื่อกลุ่มที่ต้องการ (เช่น ค่ากินทั้งหมด, Fixed Costs)
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ตั้งชื่อกลุ่ม..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--surface-muted)] p-1">
            {([
              ['expense', 'รวมรายจ่าย'],
              ['income', 'รวมรายรับ'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setType(val);
                  if (val !== type) {
                    setSelectedCats([]);
                    setSelectedSubs([]);
                  }
                }}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-semibold transition',
                  type === val
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[var(--text-muted)]">สีของกลุ่ม</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.slice(0, 12).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    'h-6 w-6 rounded-full',
                    color === c && 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--surface)]'
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[var(--text-muted)]">
              เลือกหมวดหมู่หรือหมวดย่อยที่ต้องการนำมารวม ({selectedCats.length} หมวดหลัก ·{' '}
              {selectedSubs.length} หมวดย่อย)
            </label>
            <div className="space-y-2">
              {visibleCats.map((cat) => {
                const catChecked = selectedCats.includes(cat.id);
                const subs = subcategories.filter((s) => s.category_id === cat.id);
                return (
                  <div
                    key={cat.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleCat(cat.id)}
                      className="flex w-full items-center gap-2 text-left text-sm font-medium"
                    >
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          catChecked
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'border-[var(--border)] bg-[var(--surface)]'
                        )}
                      >
                        {catChecked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span>{cat.icon}</span>
                      <span className="truncate">{cat.name}</span>
                    </button>

                    {subs.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-7">
                        {subs.map((sub) => {
                          const subChecked = selectedSubs.includes(sub.id);
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => toggleSub(sub.id)}
                              className={cn(
                                'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition',
                                subChecked
                                  ? 'border-violet-500 bg-violet-500 text-white'
                                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
                              )}
                            >
                              {sub.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="safe-bottom border-t border-[var(--border)] px-4 pt-3">
          <button
            type="submit"
            disabled={saving}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-semibold text-white"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{editing ? 'บันทึกการแก้ไข' : 'สร้างกลุ่มหมวดหมู่'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
