import { motion } from 'framer-motion';
import { WELCOME_CARD } from '../config/appConfig';

/**
 * Приветственная карточка с градиатным фоном и декоративными фигурами.
 * Без кнопок — только визуальный блок.
 */
export default function WelcomeCard() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut', delay: 0.1 }}
      className="relative mx-5 mt-4 overflow-hidden rounded-[24px] px-6 py-7"
      style={{
        background:
          'linear-gradient(135deg, #5B3DF0 0%, #7C5CFC 45%, #9B7BFF 75%, #A78BFA 100%)',
        boxShadow: '0 12px 40px rgba(124, 92, 252, 0.35)',
      }}
    >
      {/* Декоративные абстрактные элементы */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-12 top-10 h-16 w-16 rotate-12 rounded-2xl border border-white/25 bg-white/10 backdrop-blur-sm"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 right-6 h-9 w-9 rounded-full border border-white/30 bg-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-6 top-1/2 h-24 w-24 -translate-y-1/2 rotate-45 rounded-3xl border border-white/15"
      />

      {/* Мягкое свечение */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 80% at 20% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 55%)',
        }}
      />

      {/* Содержимое */}
      <div className="relative z-10">
        <h2 className="text-[22px] font-bold leading-tight tracking-tight text-white">
          {WELCOME_CARD.title}
        </h2>
        <p className="mt-1.5 text-[14px] font-medium leading-snug text-white/85">
          {WELCOME_CARD.subtitle}
        </p>

        {/* Тонкая акцентная линия */}
        <div
          aria-hidden="true"
          className="mt-4 h-1 w-14 rounded-full bg-white/70"
          style={{ boxShadow: '0 0 12px rgba(255,255,255,0.5)' }}
        />
      </div>
    </motion.section>
  );
}
