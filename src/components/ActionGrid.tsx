import { motion } from 'framer-motion';
import { ACTION_ITEMS, SECTIONS_TITLE } from '../config/appConfig';
import ActionCard from './ActionCard';

/**
 * Заголовок «Основные разделы» и сетка 2x2 из четырёх карточек.
 */
export default function ActionGrid() {
  return (
    <section className="mt-7 px-5">
      <motion.h2
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.18 }}
        className="mb-3 text-[15px] font-semibold tracking-tight text-white"
      >
        {SECTIONS_TITLE}
      </motion.h2>

      <div className="grid grid-cols-2 gap-3.5">
        {ACTION_ITEMS.map((item, index) => (
          <ActionCard key={item.id} item={item} index={index} />
        ))}
      </div>
    </section>
  );
}
