'use client';

import { cn } from '@/lib/format';

export const CATEGORY_EMOJIS = [
  '🍚', '🍜', '🍔', '🍕', '🍣', '🛵', '☕', '🧋', '🍰', '🍺',
  '🛒', '🏠', '💡', '📱', '🛠️', '🚇', '🚕', '⛽', '🛣️', '🚗',
  '🛍️', '👕', '👟', '💄', '💇', '💻', '🎧', '💊', '🏥', '🏋️',
  '🛡️', '🎬', '🎮', '📺', '✈️', '🏨', '📚', '🎓', '🐶', '🐱',
  '🎁', '🙏', '🎟️', '💳', '🏦', '🏛️', '🧺', '📦', '💼', '📌',
  '💰', '💵', '💸', '🎉', '🧑‍💻', '🏪', '📈', '🚀', '🏢', '♻️',
  '🧧', '🤝', '🏆', '🧾', '✨', '❤️', '⭐', '🔥', '🌿', '⚡',
];

export const ACCOUNT_EMOJIS = [
  '🏦', '💳', '💵', '💰', '👛', '🪙', '💎', '📱',
  '🛍️', '🏠', '🚗', '✈️', '🎓', '💼', '🏪', '📈',
  '🛡️', '🎁', '🐶', '☕', '🌐', '⭐', '🔥', '🎯',
];

export function EmojiPicker({
  value,
  onChange,
  emojis = CATEGORY_EMOJIS,
}: {
  value: string;
  onChange: (emoji: string) => void;
  emojis?: string[];
}) {
  return (
    <div className="max-h-36 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-2">
      <div className="grid grid-cols-8 gap-1">
        {emojis.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => onChange(em)}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg text-lg transition hover:bg-[var(--surface)]',
              value === em && 'bg-emerald-500/20 ring-2 ring-emerald-500'
            )}
          >
            {em}
          </button>
        ))}
      </div>
    </div>
  );
}
