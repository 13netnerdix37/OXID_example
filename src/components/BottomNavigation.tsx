import { motion } from 'framer-motion';
import { NAV_ITEMS } from '../config/appConfig';
import { useHaptic } from '../hooks/useTelegram';

interface BottomNavigationProps {
  /** Идентификатор активного раздела */
  active: string;
  /** Вызывается при выборе пункта навигации */
  onChange: (id: string) => void;
}

/**
 * Фиксированная нижняя панель навигации.
 * Полупрозрачный фон, размытие заднего фона, тонкая верхняя граница,
 * поддержка safe area iPhone. Переключение разделов с анимацией нажатия.
 */
export default function BottomNavigation({ active, onChange }: BottomNavigationProps) {
  const triggerHaptic = useHaptic();

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08]"
      style={{
        background: 'rgba(11, 13, 20, 0.72)',
        backdropFilter: 'blur(18px) saturate(160%)',
        WebkitBackdropFilter: 'blur(18px) saturate(160%)',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)',
        paddingTop: '10px',
      }}
    >
      <div className="mx-auto flex w-full max-w-[480px] items-stretch justify-around gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === active;

          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={{ duration: 0.15 }}
              onClick={() => {
                triggerHaptic();
                onChange(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFC]/60"
            >
              <span
                className="flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200"
                style={
                  isActive
                    ? {
                        background: 'rgba(124, 92, 252, 0.16)',
                        color: '#A78BFA',
                        boxShadow: '0 0 16px rgba(124, 92, 252, 0.25)',
                      }
                    : { color: '#9298AD' }
                }
              >
                <Icon size={20} strokeWidth={isActive ? 2.3 : 1.9} />
              </span>
              <span
                className="truncate text-[11px] font-medium transition-colors duration-200"
                style={{ color: isActive ? '#A78BFA' : '#9298AD' }}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
