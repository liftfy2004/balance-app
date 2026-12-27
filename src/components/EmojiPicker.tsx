'use client';

import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { cn } from '@/lib/format';

export function isImageIcon(icon?: string | null): boolean {
  if (!icon) return false;
  return icon.startsWith('data:image/') || icon.startsWith('http://') || icon.startsWith('https://');
}

export function IconValue({
  icon,
  className,
}: {
  icon?: string | null;
  className?: string;
}) {
  const val = icon || '📌';
  if (isImageIcon(val)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={val}
        alt="icon"
        className={cn('h-full w-full rounded-xl object-cover', className)}
      />
    );
  }
  return <span className={className}>{val}</span>;
}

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
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const SIZE = 96;
        const canvas = document.createElement('canvas');
        canvas.width = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        // Center-crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, SIZE, SIZE);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        onChange(dataUrl);
      } finally {
        URL.revokeObjectURL(url);
        if (fileRef.current) fileRef.current.value = '';
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const displayEmojis = emojis
    ? emojis
    : groupId === 'all'
    ? CATEGORY_EMOJIS
    : EMOJI_GROUPS.find((g) => g.id === groupId)?.emojis ?? CATEGORY_EMOJIS;

  return (
    <div className="space-y-2">
      {/* Upload custom photo as icon */}
      <div className="flex items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImagePick}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-500/50 bg-emerald-500/5 py-2 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500/10 dark:text-emerald-400"
        >
          <ImagePlus className="h-4 w-4" />
          เลือกรูปภาพจากเครื่องเป็นไอคอน
        </button>
        {isImageIcon(value) && (
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-emerald-500/40">
            <IconValue icon={value} />
          </div>
        )}
      </div>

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
