import { motion } from 'framer-motion';
import { PROFILE_TEXTS } from '../config/appConfig';
import UsernameHistory from './UsernameHistory';

interface ProfilePageProps {
  history: string[];
  onDelete: (index: number) => void;
}

/**
 * Раздел «Профиль»: история сохранённых юзернеймов со счётчиком.
 */
export default function ProfilePage({ history, onDelete }: ProfilePageProps) {
  return (
    <section className="px-5 pt-4">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-white">
          {PROFILE_TEXTS.title}
        </h2>
        <motion.span
          key={history.length}
          initial={{ opacity: 0.6, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="shrink-0 rounded-full border border-white/[0.08] bg-[#151822] px-3 py-1 text-[12px] font-medium text-[#9298AD]"
        >
          {PROFILE_TEXTS.saved(history.length)}
        </motion.span>
      </div>

      <UsernameHistory items={history} onDelete={onDelete} />
    </section>
  );
}
