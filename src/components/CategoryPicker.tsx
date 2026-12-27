'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, Search, X, Check } from 'lucide-react';
import type { Category, CategoryType, Subcategory } from '@/lib/types';
import { cn } from '@/lib/format';

interface CategoryPickerProps {
  open: boolean;
  onClose: () => void;
  type: CategoryType;
  categories: Category[];
  subcategories: Subcategory[];
  selectedCategoryId: string | null;
  selectedSubcategoryId: string | null;
  onSelect: (categoryId: string, subcategoryId: string | null) => void;
}

export function CategoryPicker({
  open,
  onClose,
  type,
  categories,
  subcategories,
  selectedCategoryId,
  selectedSubcategoryId,
  onSelect,
}: CategoryPickerProps) {
  const [query, setQuery] = useState('');
  const [expandedCatId, setExpandedCatId] = useState<string | null>(selectedCategoryId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((c) => c.type === type)
      .filter((c) => {
        if (!q) return true;
        if (c.name.toLowerCase().includes(q)) return true;
        return subcategories.some(
          (s) => s.category_id === c.id && s.name.toLowerCase().includes(q)
        );
      });
  }, [categories, query, subcategories, type]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5">
          <h3 className="text-base font-bold">
            เลือกหมวดหมู่{type === 'income' ? 'รายรับ' : 'รายจ่าย'}
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[var(--border)] px-4 py-2.5">
          <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2">
            <Search className="h-4 w-4 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาหมวดหมู่หรือหมวดย่อย..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
            />
            {query && (
              <button onClick={() => setQuery('')} className="text-[var(--text-muted)]">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              ไม่พบหมวดหมู่ที่ค้นหา
            </p>
          ) : (
            <div className="space-y-1.5">
              {filtered.map((cat) => {
                const subs = subcategories.filter((s) => s.category_id === cat.id);
                const isSelected = selectedCategoryId === cat.id;
                const isExpanded = expandedCatId === cat.id || (query.trim().length > 0 && subs.length > 0);

                return (
                  <div
                    key={cat.id}
                    className={cn(
                      'overflow-hidden rounded-2xl border transition',
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-[var(--border)] bg-[var(--surface)]'
                    )}
                  >
                    <div className="flex items-center gap-2 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(cat.id, null);
                          onClose();
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                          style={{ backgroundColor: `${cat.color}22` }}
                        >
                          {cat.icon}
                        </span>
                        <span className="truncate text-sm font-medium">{cat.name}</span>
                        {isSelected && !selectedSubcategoryId && (
                          <Check className="ml-auto h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                      </button>

                      {subs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedCatId(isExpanded ? null : cat.id)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--text-muted)]"
                        >
                          <ChevronRight
                            className={cn(
                              'h-4 w-4 transition-transform',
                              isExpanded && 'rotate-90'
                            )}
                          />
                        </button>
                      )}
                    </div>

                    {isExpanded && subs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] bg-[var(--surface-muted)]/50 px-3 py-2.5">
                        {subs.map((sub) => {
                          const subActive =
                            selectedCategoryId === cat.id &&
                            selectedSubcategoryId === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => {
                                onSelect(cat.id, sub.id);
                                onClose();
                              }}
                              className={cn(
                                'rounded-full border px-3 py-1 text-xs font-medium transition',
                                subActive
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-emerald-500/40'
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
          )}
        </div>
      </div>
    </div>
  );
}
