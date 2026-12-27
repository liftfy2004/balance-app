'use client';

import { useState } from 'react';
import { cn } from '@/lib/format';

export const EMOJI_GROUPS: { id: string; label: string; emojis: string[] }[] = [
  {
    id: 'all',
    label: 'ทั้งหมด',
    emojis: [],
  },
  {
    id: 'food',
    label: 'อาหาร',
    emojis: [
      '🍚', '🍜', '🍝', '🍲', '🍛', '🍱', '🍣', '🍤', '🥟', '🍔',
      '🍟', '🍕', '🌭', '🥪', '🌮', '🥗', '🍳', '🥩', '🍗', '🥓',
      '🍞', '🥐', '🥞', '🧇', '🍰', '🧁', '🍩', '🍪', '🍫', '🍦',
      '🍿', '🍎', '🍉', '🍌', '🍇', '🍓', '🥑', '☕', '🍵', '🧋',
      '🥤', '🧃', '🥛', '🍺', '🍻', ' wine' === ' wine' ? '🍷' : '🍷', ' cocktail' === ' cocktail' ? '🍸' : '🍸', '🥂', '🛵', '🍽️',
    ],
  },
  {
    id: 'home',
    label: 'บ้าน/บิล',
    emojis: [
      '🏠', '🏡', '🏢', '🏨', '🛏️', '🛋️', '🪑', '🚪', '🛁', '🚿',
      '🚽', '🧹', '🧺', '🧻', '🧼', '🧽', '🧴', '💡', '🔌', '🔋',
      '💧', '🔥', '❄️', '🌡️', '🛠️', '🔧', '🔨', '🪛', '🪴', '🌳',
      '📱', '☎️', '📡', '📺', '🗑️', '🔑', '🔐', '📦', '📬', '🧾',
    ],
  },
  {
    id: 'travel',
    label: 'เดินทาง',
    emojis: [
      '🚗', '🚕', '🚙', '🚌', '🚎', '🚐', '🚑', '🏍️', '🛵', '🚲',
      '🛴', '🚨', '🚇', '🚆', '🚄', '🚈', '🚂', '⛴️', '🚢', '⛵',
      '✈️', '🛫', '🛬', '🚁', '⛽', '⚡', '🛣️', '🅿️', '🗺️', '🧭',
      '🏖️', '🏝️', '🏔️', '🏕️', '🗼', '🗽', '🎡', '🎢', '🧳', '🎫',
    ],
  },
  {
    id: 'shop',
    label: 'ช้อป/สวย',
    emojis: [
      '🛒', '🛍️', '👕', '👔', '👗', '👖', '🩳', '🧥', '🧦', '👟',
      '👠', '👡', '👢', '🧢', '👒', '👜', '🎒', '🧳', '👓', '🕶️',
      '⌚', '💍', '💎', '💄', '💋', '💅', '💇', '💆', '🧴', '🪥',
      '🧼', '🪒', '🎁', '🎀', '🎈', '🎉', '🎊', '🏷️', '🔖', '💳',
    ],
  },
  {
    id: 'health',
    label: 'สุขภาพ',
    emojis: [
      '💊', '💉', '🩺', '🩹', '🏥', '🦷', '🦴', '👁️', '🧠', '❤️',
      '🫀', '🧘', '🏃', '🚶', '🚴', '🏊', '🏋️', '🤸', '⚽', '🏀',
      '🏸', '🎾', '🏓', '⛳', '🥊', '🎳', '🎯', '🛡️', '🌿', '🍎',
    ],
  },
  {
    id: 'work',
    label: 'งาน/เรียน',
    emojis: [
      '💼', '💻', '🖥️', '⌨️', '🖱️', '🖨️', '📱', '📷', '📹', '🎧',
      '🎤', '🎬', '🎮', '🕹️', '📚', '📖', '📒', '📝', '✏️', '🖊️',
      '📏', '📐', '🎓', '🏫', '🔬', '🧪', '🎨', '🖌️', '🎹', '🎸',
      '🎵', '🎶', '📰', '📊', '📈', '📉', '🗓️', '⏰', '💡', '🚀',
    ],
  },
  {
    id: 'money',
    label: 'การเงิน',
    emojis: [
      '💰', '💵', '💴', '💶', '💷', '💸', '🪙', '💳', '🏦', '🏛️',
      '💎', '📈', '📉', '📊', '🧾', '📑', '🧮', '⚖️', '🤝', '🧧',
      '🏆', '🥇', '🎟️', '🎰', '🏪', '🏬', '🏭', '🏗️', '♻️', '✨',
    ],
  },
  {
    id: 'life',
    label: 'ครอบครัว',
    emojis: [
      '👶', '👧', '👦', '👩', '👨', '👵', '👴', '👨‍👩‍👧', '👩‍❤️‍👨', '🐶',
      '🐱', '🐰', '🐹', '🐦', '🐟', '🐢', '🐾', '🙏', '⛪', '🕌',
      '💐', '🌹', '🌻', '🌈', '☀️', '🌙', '⭐', '🔥', '💯', '📌',
    ],
  },
];

export const CATEGORY_EMOJIS: string[] = Array.from(
  new Set(EMOJI_GROUPS.filter((g) => g.id !== 'all').flatMap((g) => g.emojis))
);

export const ACCOUNT_EMOJIS: string[] = [
  '🏦', '💳', '💵', '💰', '👛', '🪙', '💎', '📱',
  '🛍️', '🏠', '🚗', '✈️', '🎓', '💼', '🏪', '📈',
  '🛡️', '🎁', '🐶', '☕', '🌐', '⭐', '🔥', '🎯',
  '💸', '🧾', '🏦', '🏛️', '📊', '🚀', '👶', '❤️',
  '🌿', '⚡', '🔒', '💼', '🧳', '🎮', '🎬', '🍔',
].filter((v, i, a) => a.indexOf(v) === i);

export function EmojiPicker({
  value,
  onChange,
  emojis,
}: {
  value: string;
  onChange: (emoji: string) => void;
  emojis?: string[];
}) {
  const [groupId, setGroupId] = useState<string>('all');

  const displayEmojis = emojis
    ? emojis
    : groupId === 'all'
    ? CATEGORY_EMOJIS
    : EMOJI_GROUPS.find((g) => g.id === groupId)?.emojis ?? CATEGORY_EMOJIS;

  return (
    <div className="space-y-2">
      {!emojis && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {EMOJI_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupId(g.id)}
              className={cn(
                'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition',
                groupId === g.id
                  ? 'bg-emerald-500 text-white'
                  : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      )}

      <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-2">
        <div className="grid grid-cols-8 gap-1">
          {displayEmojis.map((em) => (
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
    </div>
  );
}
