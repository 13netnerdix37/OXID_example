import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AtSign, Check, Copy, Trash2 } from 'lucide-react';
import { PROFILE_TEXTS } from '../config/appConfig';
import { useHaptic } from '../hooks/useTelegram';

interface UsernameHistoryProps {
  items: string[];
  onDelete: (index: number) => void;
}

interface HistoryRowProps {
  name: string;
  index: number;
  onDelete: (index: number) => void;
}

/** Строка истории: иконка, юзернейм, копирование и удаление */
function HistoryRow({ name, index, onDelete }: HistoryRowProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const triggerHaptic = useHaptic();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (): Promise<void> => {
    triggerHaptic();
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      // Fallback для старых браузеров / запрета буфера обмена
      try {
        const textarea = document.createElement('textarea');
        textarea.value = name;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      } catch {
        return;
      }
    }
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1500);
  };

  const handleDelete = (): void => {
    triggerHaptic();
    onDelete(index);
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2, ease: 'easeIn' } }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="flex items-center gap-3 rounded-[20px] border border-white/[0.08] bg-[#151822] px-4 py-3"
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-[#A78BFA]"
        style={{ background: 'rgba(124, 92, 252, 0.14)' }}
      >
        <AtSign size={16} strokeWidth={2.4} />
      </span>

      <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-white">{name}</span>

      <motion.button
        type="button"
        onClick={handleCopy}
        whileTap={{ scale: 0.9 }}
        transition={{ duration: 0.15 }}
        aria-label={PROFILE_TEXTS.copy}
        title={PROFILE_TEXTS.copy}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-white/[0.06] bg-white/[0.04] text-[#9298AD] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFC]/60"
      >
        {copied ? (
          <Check size={15} strokeWidth={2.6} className="text-[#A78BFA]" />
        ) : (
          <Copy size={15} strokeWidth={2} />
        )}
      </motion.button>

      <motion.button
        type="button"
        onClick={handleDelete}
        whileTap={{ scale: 0.9 }}
        transition={{ duration: 0.15 }}
        aria-label={PROFILE_TEXTS.delete}
        title={PROFILE_TEXTS.delete}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-white/[0.06] bg-white/[0.04] text-[#9298AD] transition-colors hover:text-[#F87171] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFC]/60"
      >
        <Trash2 size={15} strokeWidth={2} />
      </motion.button>
    </motion.li>
  );
}

/**
 * Список сохранённых юзернеймов: от новых к старым,
 * копирование и удаление, пустое состояние.
 */
export default function UsernameHistory({ items, onDelete }: UsernameHistoryProps) {
  // Стабильные ключи строк: одинаковые имена не конфликтуют при удалении других
  const counts = new Map<string, number>();
  const rows = items.map((name, index) => {
    const occurrence = counts.get(name) ?? 0;
    counts.set(name, occurrence + 1);
    return { name, index, rowKey: `${name}#${occurrence}` };
  });

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[22px] border border-dashed border-white/[0.1] bg-[#151822]/60 px-6 py-10 text-center">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1C2030] text-[#9298AD]"
        >
          <AtSign size={22} strokeWidth={2} />
        </span>
        <p className="text-[14px] leading-snug text-[#9298AD]">{PROFILE_TEXTS.empty}</p>
      </div>
    );
  }

  return (
    <motion.ul layout className="flex flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {rows.map((row) => (
          <HistoryRow key={row.rowKey} name={row.name} index={row.index} onDelete={onDelete} />
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
