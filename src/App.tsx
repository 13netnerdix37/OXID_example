import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Settings } from 'lucide-react';
import Header from './components/Header';
import UsernameRoulette from './components/UsernameRoulette';
import ProfilePage from './components/ProfilePage';
import BottomNavigation from './components/BottomNavigation';
import { useTelegram, useReducedMotionPrefers } from './hooks/useTelegram';
import { useUsernameHistory } from './hooks/useUsernameHistory';
import { DEFAULT_NAV_ID, NAV_ITEMS, PLACEHOLDER_TEXT } from './config/appConfig';

type TabId = 'home' | 'stats' | 'profile' | 'settings';

/** Заглушка для разделов «Статистика» и «Настройки» */
function PlaceholderPage({ tabId }: { tabId: TabId }) {
  const item = NAV_ITEMS.find((nav) => nav.id === tabId);
  const Icon = item?.icon ?? Settings;

  return (
    <div className="flex flex-col items-center justify-center gap-3 px-5 py-24 text-center">
      <span
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.08] bg-[#151822] text-[#9298AD]"
      >
        <Icon size={24} strokeWidth={1.8} />
      </span>
      <p className="text-[14px] font-medium text-[#9298AD]">{PLACEHOLDER_TEXT}</p>
    </div>
  );
}

/**
 * MyApp — Telegram Mini App с рулеткой юзернеймов.
 * Главная: рулетка. Профиль: история сохранённых юзернеймов.
 */
export default function App() {
  const user = useTelegram();
  const reducedMotion = useReducedMotionPrefers();
  const [tab, setTab] = useState<string>(DEFAULT_NAV_ID);
  const { history, addUsername, rejectLast, removeAt } = useUsernameHistory();

  return (
    <div className="relative min-h-screen min-h-[100dvh] w-full overflow-x-hidden bg-[#0B0D14]">
      {/* Мягкое фоновое свечение */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 mx-auto h-72 max-w-[480px]"
        style={{
          background:
            'radial-gradient(75% 100% at 50% 0%, rgba(124, 92, 252, 0.18) 0%, rgba(124, 92, 252, 0) 100%)',
        }}
      />

      <motion.main
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="relative z-10 mx-auto w-full max-w-[480px]"
        style={{
          /* Отступ снизу, чтобы контент не перекрывался нижней навигацией */
          paddingBottom: 'calc(88px + env(safe-area-inset-bottom, 0px))',
          paddingTop: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <Header user={user} />

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {tab === 'home' && <UsernameRoulette onResult={addUsername} onReject={rejectLast} />}
            {tab === 'profile' && <ProfilePage history={history} onDelete={removeAt} />}
            {tab === 'stats' && <PlaceholderPage tabId="stats" />}
            {tab === 'settings' && <PlaceholderPage tabId="settings" />}
          </motion.div>
        </AnimatePresence>
      </motion.main>

      <BottomNavigation active={tab} onChange={setTab} />
    </div>
  );
}
