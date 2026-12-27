'use client';

import { useMemo, useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Pencil,
  Trash2,
  X,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { EmojiPicker, IconValue } from '@/components/EmojiPicker';
import { useData } from '@/components/DataProvider';
import { useToast } from '@/components/Toast';
import { createClient } from '@/lib/supabase/client';
import { seedDefaultCategoriesForUser } from '@/lib/seed';
import { cn } from '@/lib/format';
import {
  COLOR_PALETTE,
  type Category,
  type CategoryType,
  type Subcategory,
} from '@/lib/types';

function SortableCategoryRow({
  cat,
  subs,
  index,
  total,
  expanded,
  onToggleExpand,
  onMove,
  onEdit,
  onDelete,
  onAddSub,
  onDeleteSub,
}: {
  cat: Category;
  subs: Subcategory[];
  index: number;
  total: number;
  expanded: boolean;
  onToggleExpand: () => void;
  onMove: (direction: -1 | 1) => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddSub: (name: string) => Promise<void>;
  onDeleteSub: (sub: Subcategory) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: cat.id });
  const [newSubName, setNewSubName] = useState('');
  const [addingSub, setAddingSub] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  const handleAddSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubName.trim()) return;
    setAddingSub(true);
    await onAddSub(newSubName.trim());
    setNewSubName('');
    setAddingSub(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition',
        isDragging && 'shadow-xl ring-2 ring-emerald-500/40'
      )}
    >
      <div className="flex items-center gap-2 px-2.5 py-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="ลากเพื่อสลับตำแหน่ง"
          className="cursor-grab touch-none rounded-lg p-1 text-[var(--text-muted)] active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl text-lg"
            style={{ backgroundColor: `${cat.color}22` }}
          >
            <IconValue icon={cat.icon} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{cat.name}</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {subs.length} หมวดหมู่ย่อย
            </p>
          </div>
          <ChevronRight
            className={cn(
              'ml-auto h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform',
              expanded && 'rotate-90'
            )}
          />
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            aria-label="เลื่อนขึ้น"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] disabled:opacity-25"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            aria-label="เลื่อนลง"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] disabled:opacity-25"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onEdit}
            aria-label="แก้ไข"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="ลบ"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-[var(--border)] bg-[var(--surface-muted)]/40 px-3 py-3">
          <div className="flex flex-wrap gap-1.5">
            {subs.map((sub) => (
              <span
                key={sub.id}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium"
              >
                {sub.name}
                <button
                  type="button"
                  onClick={() => onDeleteSub(sub)}
                  className="text-[var(--text-muted)] hover:text-rose-500"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {subs.length === 0 && (
              <span className="text-xs text-[var(--text-muted)]">ยังไม่มีหมวดหมู่ย่อย</span>
            )}
          </div>

          <form onSubmit={handleAddSub} className="mt-2.5 flex gap-2">
            <input
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
              placeholder="เพิ่มหมวดหมู่ย่อยใหม่..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={addingSub || !newSubName.trim()}
              className="flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {addingSub ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              เพิ่ม
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function CategoriesPage() {
  const { user, categories, subcategories, refreshAll } = useData();
  const { showToast } = useToast();

  const [tab, setTab] = useState<CategoryType>('expense');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('📌');
  const [color, setColor] = useState(COLOR_PALETTE[0]);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } })
  );

  const list = useMemo(
    () =>
      categories
        .filter((c) => c.type === tab)
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories, tab]
  );

  const persistOrder = async (ordered: Category[]) => {
    const supabase = createClient();
    await Promise.all(
      ordered.map((c, idx) =>
        supabase.from('categories').update({ sort_order: idx }).eq('id', c.id)
      )
    );
    await refreshAll();
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = list.findIndex((c) => c.id === active.id);
    const newIndex = list.findIndex((c) => c.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(list, oldIndex, newIndex);
    await persistOrder(reordered);
    showToast('สลับลำดับหมวดหมู่แล้ว');
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const reordered = arrayMove(list, index, target);
    await persistOrder(reordered);
  };

  const openAdd = () => {
    setEditing(null);
    setName('');
    setIcon(tab === 'expense' ? '🏷️' : '💰');
    setColor(COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
    setModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      if (editing) {
        const { error } = await supabase
          .from('categories')
          .update({ name: name.trim(), icon: icon.trim() || '📌', color })
          .eq('id', editing.id)
          .eq('user_id', user.id);
        if (error) throw error;
        showToast('แก้ไขหมวดหมู่เรียบร้อย');
      } else {
        const { error } = await supabase.from('categories').insert({
          user_id: user.id,
          name: name.trim(),
          type: tab,
          icon: icon.trim() || '📌',
          color,
          sort_order: list.length,
        });
        if (error) throw error;
        showToast('เพิ่มหมวดหมู่ใหม่เรียบร้อย');
      }
      await refreshAll();
      setModalOpen(false);
    } catch {
      showToast('บันทึกหมวดหมู่ไม่สำเร็จ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(`ต้องการลบหมวดหมู่ "${cat.name}" ใช่ไหม?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from('categories').delete().eq('id', cat.id);
    if (error) {
      showToast('ลบไม่สำเร็จ', 'error');
      return;
    }
    showToast('ลบหมวดหมู่แล้ว');
    await refreshAll();
  };

  const handleAddSub = async (catId: string, subName: string) => {
    if (!user) return;
    const supabase = createClient();
    const existingCount = subcategories.filter((s) => s.category_id === catId).length;
    const { error } = await supabase.from('subcategories').insert({
      user_id: user.id,
      category_id: catId,
      name: subName,
      sort_order: existingCount,
    });
    if (error) {
      showToast('เพิ่มหมวดหมู่ย่อยไม่สำเร็จ', 'error');
      return;
    }
    await refreshAll();
    showToast('เพิ่มหมวดหมู่ย่อยแล้ว');
  };

  const handleDeleteSub = async (sub: Subcategory) => {
    const supabase = createClient();
    await supabase.from('subcategories').delete().eq('id', sub.id);
    await refreshAll();
  };

  return (
    <AppShell
      title="หมวดหมู่"
      subtitle="ลากวางหรือกดลูกศรเพื่อสลับลำดับ · แตะเพื่อจัดการหมวดย่อย"
      rightAction={
        <button
          onClick={openAdd}
          className="flex h-9 items-center gap-1 rounded-full bg-emerald-500 px-3 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          <span>เพิ่มหมวด</span>
        </button>
      }
    >
      {/* Tabs */}
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1">
        <button
          onClick={() => setTab('expense')}
          className={cn(
            'rounded-xl py-2 text-sm font-semibold transition',
            tab === 'expense'
              ? 'bg-rose-500/15 text-rose-500'
              : 'text-[var(--text-muted)]'
          )}
        >
          รายจ่าย ({categories.filter((c) => c.type === 'expense').length})
        </button>
        <button
          onClick={() => setTab('income')}
          className={cn(
            'rounded-xl py-2 text-sm font-semibold transition',
            tab === 'income'
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'text-[var(--text-muted)]'
          )}
        >
          รายรับ ({categories.filter((c) => c.type === 'income').length})
        </button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={list.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {list.length === 0 ? (
            <div className="soft-card rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center">
              <p className="text-sm font-medium text-[var(--text-muted)]">
                ยังไม่มีหมวดหมู่ในแท็บนี้
              </p>
              <button
                type="button"
                onClick={async () => {
                  if (!user) return;
                  try {
                    await seedDefaultCategoriesForUser(user.id);
                    await refreshAll();
                    showToast('เพิ่มหมวดหมู่เริ่มต้น 64 หมวดพร้อมไอคอนแล้ว');
                  } catch (err: unknown) {
                    const msg =
                      err && typeof err === 'object' && 'message' in err
                        ? String((err as { message: unknown }).message)
                        : 'ไม่ทราบสาเหตุ';
                    showToast(`เพิ่มหมวดหมู่ไม่สำเร็จ: ${msg}`, 'error');
                  }
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600"
              >
                <Plus className="h-4 w-4" />
                โหลดหมวดหมู่เริ่มต้น 64 หมวดพร้อมไอคอน
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {list.map((cat, idx) => (
                <SortableCategoryRow
                  key={cat.id}
                  cat={cat}
                  subs={subcategories.filter((s) => s.category_id === cat.id)}
                  index={idx}
                  total={list.length}
                  expanded={expandedId === cat.id}
                  onToggleExpand={() =>
                    setExpandedId(expandedId === cat.id ? null : cat.id)
                  }
                  onMove={(dir) => handleMove(idx, dir)}
                  onEdit={() => openEdit(cat)}
                  onDelete={() => handleDeleteCategory(cat)}
                  onAddSub={(subName) => handleAddSub(cat.id, subName)}
                  onDeleteSub={handleDeleteSub}
                />
              ))}
            </div>
          )}
        </SortableContext>
      </DndContext>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveCategory}
            className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editing ? 'แก้ไขหมวดหมู่' : `เพิ่มหมวดหมู่${tab === 'expense' ? 'รายจ่าย' : 'รายรับ'}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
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
                  <label className="mb-1 block text-xs text-[var(--text-muted)]">ชื่อหมวดหมู่</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น ค่ากาแฟ, ค่าหอพัก"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-muted)]">เลือกไอคอน</label>
                <EmojiPicker value={icon} onChange={setIcon} />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-muted)]">สี</label>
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
              <span>{editing ? 'บันทึกการแก้ไข' : 'เพิ่มหมวดหมู่'}</span>
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
