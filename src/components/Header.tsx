import { motion } from 'framer-motion';
import { Settings } from 'lucide-react';
import type { AppUser } from '../hooks/useTelegram';
import { useInitialLetter, useHaptic } from '../hooks/useTelegram';

interface HeaderProps {
  user: AppUser;
}

/**
 * Верхняя часть приложения: аватар, приветствие, username и кнопка настроек.
 * Вне Telegram или при отсутствии фото отображается градиатный круг с первой буквой.
 */
export default function Header({ user }: HeaderProps) {
  const initial = useInitialLetter(user.firstName);
  const triggerHaptic = useHaptic();

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="flex items-center gap-3 px-5 pt-4 pb-1"
    >
      {/* Аватар */}
      {user.photoUrl ? (
        <img
          src={user.photoUrl}
          alt={fullName}
          className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white/10"
          draggable={false}
        />
      ) : (
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-white ring-2 ring-white/10"
          style={{
            background: 'linear-gradient(135deg, #7C5CFC 0%, #A78BFA 55%, #C4B5FD 100%)',
            boxShadow: '0 4px 16px rgba(124, 92, 252, 0.35)',
          }}
          aria-hidden="true"
        >
          {initial}
        </div>
      )}

      {/* Текст */}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-semibold leading-tight text-white">
          Привет, {user.firstName}!
        </h1>
        <p className="truncate text-[13px] leading-tight text-[#9298AD]">{user.username}</p>
      </div>

      {/* Кнопка настроек */}
      <motion.button
        type="button"
        aria-label="Настройки"
        whileTap={{ scale: 0.92 }}
        transition={{ duration: 0.15 }}
        onClick={triggerHaptic}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#151822] text-[#9298AD] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFC]/60"
      >
        <Settings size={18} strokeWidth={2} />
      </motion.button>
    </motion.header>
  );
}
