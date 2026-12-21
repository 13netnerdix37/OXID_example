import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ActionItem } from '../config/appConfig';
import { ACCENT_COLORS } from '../config/appConfig';
import { useHaptic } from '../hooks/useTelegram';

interface ActionCardProps {
  item: ActionItem;
  index: number;
}

/**
 * Большая карточка-кнопка раздела: цветной контейнер иконки, название,
 * стрелка в правом верхнем углу, тонкая граница, лёгкий градиент
 * и анимация нажатия.
 */
export default function ActionCard({ item, index }: ActionCardProps) {
  const accent = ACCENT_COLORS[item.accent];
  const Icon = item.icon;
  const triggerHaptic = useHaptic();

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut', delay: 0.2 + index * 0.07 }}
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -2 }}
      onClick={triggerHaptic}
      aria-label={item.label}
      className="group relative flex h-full w-full flex-col items-start justify-between overflow-hidden rounded-[22px] border border-white/[0.08] p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFC]/60"
      style={{
        background: `linear-gradient(160deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 45%), ${accent.container.replace(/0\.\d+\)$/, '0.10)')}, #151822)`,
        transition: 'box-shadow 200ms ease, border-color 200ms ease',
        boxShadow: '0 4px 18px rgba(0,0,0,0.25)',
      }}
    >
      {/* Едва заметный цветной градиент поверх фона */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(90% 70% at 15% 0%, ${accent.container} 0%, rgba(255,255,255,0) 60%)`,
        }}
      />

      {/* Стрелка в правом верхнем углу */}
      <span
        aria-hidden="true"
        className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.04]"
        style={{ color: accent.arrow }}
      >
        <ArrowUpRight size={13} strokeWidth={2.4} />
      </span>

      {/* Контейнер иконки */}
      <span
        className="relative z-10 flex h-12 w-12 items-center justify-center rounded-[14px]"
        style={{
          background: accent.container,
          boxShadow: `0 6px 18px ${accent.container}`,
          color: accent.color,
        }}
      >
        <Icon size={22} strokeWidth={2} />
      </span>

      {/* Название */}
      <span className="relative z-10 mt-4 text-[15px] font-semibold text-white">
        {item.label}
      </span>

      {/* Мягкое свечение при наведении (десктоп) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(80% 60% at 50% 120%, ${accent.container} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
    </motion.button>
  );
}
