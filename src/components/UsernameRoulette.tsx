import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'framer-motion';
import {
  AtSign,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  RotateCw,
  X,
} from 'lucide-react';
import { ROULETTE, ROULETTE_TEXTS } from '../config/appConfig';
import { generateUsername, generateUsernames } from '../lib/usernameGenerator';
import { useHaptic, useReducedMotionPrefers } from '../hooks/useTelegram';

const ITEM_H = ROULETTE.itemHeight;
const VISIBLE = ROULETTE.visibleItems;
const CONTAINER_H = ITEM_H * VISIBLE;
const CENTER = Math.floor(VISIBLE / 2);

/** Разгон → равномерное вращение → плавное торможение с нулевой скоростью на конце */
const SPIN_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1];

/** Смещение, при котором элемент с индексом i оказывается в центре */
function yForIndex(index: number): number {
  return (CENTER - index) * ITEM_H;
}

/** Состояние статуса в подвале карточки */
type ResultStatus = 'idle' | 'received' | 'rejected';

const STATUS_STYLES: Record<ResultStatus, { label: string; color: string }> = {
  idle: { label: ROULETTE_TEXTS.statusWaiting, color: '#9298AD' },
  received: { label: ROULETTE_TEXTS.statusReceived, color: '#A78BFA' },
  rejected: { label: ROULETTE_TEXTS.statusRejected, color: '#9298AD' },
};

interface ReelItemProps {
  name: string;
  index: number;
  y: MotionValue<number>;
}

/** Элемент ленты: плавно гаснет по мере удаления от центра */
function ReelItem({ name, index, y }: ReelItemProps) {
  const itemCenter = (index + 0.5) * ITEM_H;
  const distance = useTransform(y, (value) => Math.abs(value + itemCenter - CONTAINER_H / 2));
  const opacity = useTransform(distance, [0, ITEM_H], [1, 0.45]);
  const scale = useTransform(distance, [0, ITEM_H], [1, 0.94]);

  return (
    <div className="flex items-center justify-center" style={{ height: ITEM_H }}>
      <motion.span
        style={{ opacity, scale }}
        className="text-[21px] font-semibold tracking-tight text-white"
      >
        {name}
      </motion.span>
    </div>
  );
}

interface UsernameRouletteProps {
  /** Вызывается после остановки: юзернейм сохранён в историю */
  onResult: (name: string) => void;
  /** Вызывается по кнопке «Отказаться»: юзернейм удаляется из истории */
  onReject: (name: string) => void;
}

/**
 * Главная страница: герой-блок «Поймай своё новое имя.»,
 * карточка рулетки-слота с плавной прокруткой и кнопка «Крутить».
 * После остановки результат сохраняется, пока не нажата «Отказаться».
 */
export default function UsernameRoulette({ onResult, onReject }: UsernameRouletteProps) {
  const reducedMotion = useReducedMotionPrefers();
  const triggerHaptic = useHaptic();

  // Начальная лента: достаточно элементов, чтобы результат был в центре
  const initialItemsRef = useRef<string[] | null>(null);
  if (initialItemsRef.current === null) {
    initialItemsRef.current = generateUsernames(VISIBLE + 4);
  }

  const [items, setItems] = useState<string[]>(initialItemsRef.current);
  const itemsRef = useRef<string[]>(initialItemsRef.current);

  const [spinning, setSpinning] = useState(false);
  const spinningRef = useRef(false);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<ResultStatus>('idle');
  const [pulseKey, setPulseKey] = useState(0);

  const y = useMotionValue(yForIndex(CENTER));
  const animationRef = useRef<AnimationPlaybackControls | null>(null);
  const blurAnimationRef = useRef<AnimationPlaybackControls | null>(null);
  const mountedRef = useRef(true);

  /*
   * Motion blur управляется ЯВНОЙ анимацией (0 → 2.4 → 0), а не скоростью ленты.
   * Раньше blur считался из useVelocity(y): при обрезке ленты после остановки
   * y резко менялся, скорость «взрывалась» и blur оставался висеть на всех
   * элементах, включая выпавший юзернейм. Теперь значение всегда
   * возвращается в ровно 0 после прокрутки — лента остаётся чёткой.
   */
  const blurMV = useMotionValue(0);
  const blurFilter = useMotionTemplate`blur(${blurMV}px)`;

  // Останавливаем анимации при размонтировании
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      animationRef.current?.stop();
      blurAnimationRef.current?.stop();
      blurMV.set(0);
    };
  }, [blurMV]);

  const spin = useCallback(() => {
    if (spinningRef.current) return;
    spinningRef.current = true;
    setSpinning(true);
    setJustSaved(null);
    setResultStatus('idle');
    triggerHaptic();

    const old = itemsRef.current;

    // Лента: старая часть + прокрутка + результат + хвост для центрирования
    const mid = generateUsernames(ROULETTE.spinPositions, old[old.length - 1]);
    let target = generateUsername();
    for (let i = 0; i < 10 && target === mid[mid.length - 1]; i += 1) {
      target = generateUsername();
    }
    const trailing = generateUsernames(ROULETTE.trailingItems, target);

    const next = [...old, ...mid, target, ...trailing];
    const targetIndex = old.length + mid.length;

    itemsRef.current = next;
    setItems(next);

    const duration = reducedMotion ? ROULETTE.reducedSpinDuration : ROULETTE.spinDuration;

    // Явная анимация blur: разгон → удержание → плавное затухание в 0
    blurMV.set(0);
    if (!reducedMotion) {
      blurAnimationRef.current = animate(blurMV, [0, 2.4, 2.4, 0], {
        duration,
        times: [0, 0.12, 0.68, 1],
        ease: 'easeInOut',
      });
    }

    animationRef.current = animate(y, yForIndex(targetIndex), {
      duration,
      ease: SPIN_EASE,
      onComplete: () => {
        // Гарантируем полное снятие blur сразу после остановки
        blurAnimationRef.current?.stop();
        blurMV.set(0);

        if (!mountedRef.current) return;

        // Обрезаем ленту, сохраняя визуальное положение центра
        const from = Math.max(0, targetIndex - CENTER);
        const sliced = next.slice(from);
        itemsRef.current = sliced;
        setItems(sliced);
        y.set(yForIndex(CENTER));

        spinningRef.current = false;
        setSpinning(false);
        setPulseKey((key) => key + 1);
        onResult(target);
        setJustSaved(target);
        setResultStatus('received');
      },
    });
  }, [blurMV, onResult, reducedMotion, triggerHaptic, y]);

  const handleReject = useCallback(() => {
    if (!justSaved) return;
    onReject(justSaved);
    setJustSaved(null);
    setResultStatus('rejected');
    triggerHaptic();
  }, [justSaved, onReject, triggerHaptic]);

  // Фильтр применяется всегда: в покое blurMV = 0 → blur(0px), лента чёткая
  const blurStyle = { filter: blurFilter };
  const status = STATUS_STYLES[resultStatus];

  return (
    <section className="px-5 pt-2">
      {/* ── Герой-блок ─────────────────────────────── */}
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ background: '#A78BFA', boxShadow: '0 0 8px rgba(167, 139, 250, 0.9)' }}
        />
        <span className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
          {ROULETTE_TEXTS.heroLabel}
        </span>
        <span
          aria-hidden="true"
          className="h-px flex-1"
          style={{
            background:
              'linear-gradient(to right, rgba(255,255,255,0.22), rgba(255,255,255,0))',
          }}
        />
      </div>

      <h1 className="mt-4 text-[34px] font-bold leading-[1.08] tracking-[-0.02em] text-white">
        {ROULETTE_TEXTS.heroTitleTop}
        <br />
        <span className="text-[#A78BFA]">{ROULETTE_TEXTS.heroTitleBottom}</span>
      </h1>

      <p className="mt-3 text-[14px] leading-[1.5] text-[#9298AD]">
        {ROULETTE_TEXTS.heroSubtitle}
      </p>

      {/* ── Карточка рулетки ───────────────────────── */}
      <div
        className="mt-6 rounded-[24px] border border-white/[0.08] bg-[#151822] p-4"
        style={{ boxShadow: '0 10px 36px rgba(0, 0, 0, 0.28)' }}
      >
        {/* Шапка карточки */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[#A78BFA]"
              style={{
                background: 'rgba(124, 92, 252, 0.16)',
                boxShadow: '0 4px 14px rgba(124, 92, 252, 0.25)',
              }}
            >
              <AtSign size={18} strokeWidth={2.5} />
            </span>
            <span className="truncate text-[13px] font-bold uppercase tracking-[0.1em] text-white">
              {ROULETTE_TEXTS.cardTitle}
            </span>
          </div>

          <span
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5"
            role="status"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${spinning ? 'animate-pulse' : ''}`}
              style={{
                background: spinning ? '#A78BFA' : 'rgba(167, 139, 250, 0.65)',
                boxShadow: '0 0 6px rgba(167, 139, 250, 0.7)',
              }}
            />
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9298AD]">
              {spinning ? ROULETTE_TEXTS.statusSpinning : ROULETTE_TEXTS.statusReady}
            </span>
          </span>
        </div>

        {/* Лента-слот */}
        <div
          className="relative mt-4 overflow-hidden rounded-[16px] border border-white/[0.04] bg-[#0B0D14]"
          style={{ height: CONTAINER_H }}
        >
          <div className="absolute inset-0">
            <motion.div style={{ y, ...blurStyle }} className="absolute inset-x-0 top-0">
              {items.map((name, index) => (
                <ReelItem key={`${name}-${index}`} name={name} index={index} y={y} />
              ))}
            </motion.div>
          </div>

          {/* Затемнение верхнего и нижнего краёв */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(11,13,20,0.95) 0%, rgba(11,13,20,0) 16%, rgba(11,13,20,0) 84%, rgba(11,13,20,0.95) 100%)',
            }}
          />

          {/* Центральная рамка со стрелками */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 flex items-center justify-between rounded-[14px] border border-[#7C5CFC]/45 px-2.5"
            style={{
              top: CENTER * ITEM_H,
              height: ITEM_H,
              background: 'rgba(124, 92, 252, 0.08)',
            }}
          >
            <ChevronRight size={18} strokeWidth={2.5} className="text-[#A78BFA]" />
            <ChevronLeft size={18} strokeWidth={2.5} className="text-[#A78BFA]" />
          </div>

          {/* Акцентная подсветка результата после остановки */}
          {pulseKey > 0 && !spinning && (
            <motion.div
              key={pulseKey}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 rounded-[14px] border border-[#A78BFA]/70"
              style={{
                top: CENTER * ITEM_H,
                height: ITEM_H,
                background: 'rgba(124, 92, 252, 0.12)',
                boxShadow:
                  '0 0 26px rgba(167, 139, 250, 0.35), inset 0 0 14px rgba(167, 139, 250, 0.1)',
              }}
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: 1, scale: [1, 1.04, 1] }}
              transition={{
                opacity: { duration: 0.3, ease: 'easeOut' },
                scale: { duration: 0.28, ease: 'easeOut' },
              }}
            />
          )}
        </div>

        {/* Подвал карточки */}
        <div className="mt-3.5 flex items-center justify-between gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9298AD]">
            {ROULETTE_TEXTS.footerLabel}
          </span>
          <motion.span
            key={resultStatus}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em]"
            style={{ color: status.color }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: status.color,
                boxShadow: `0 0 6px ${status.color}`,
              }}
            />
            {status.label}
          </motion.span>
        </div>
      </div>

      {/* ── Кнопка прокрутки ───────────────────────── */}
      <div className="mt-5">
        <motion.button
          type="button"
          onClick={spin}
          disabled={spinning}
          whileTap={spinning ? undefined : { scale: 0.96 }}
          transition={{ duration: 0.15 }}
          aria-label={spinning ? ROULETTE_TEXTS.spinning : ROULETTE_TEXTS.spin}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-[18px] text-[16px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]/70 disabled:cursor-not-allowed disabled:opacity-60"
          style={{
            background: 'linear-gradient(135deg, #7C5CFC 0%, #A78BFA 100%)',
            boxShadow: '0 10px 32px rgba(124, 92, 252, 0.4)',
          }}
        >
          <motion.span
            animate={spinning ? { rotate: 360 } : { rotate: 0 }}
            transition={
              spinning
                ? { repeat: Infinity, duration: 0.9, ease: 'linear' }
                : { duration: 0.25, ease: 'easeOut' }
            }
            className="flex"
          >
            <RotateCw size={19} strokeWidth={2.4} />
          </motion.span>
          {spinning ? ROULETTE_TEXTS.spinning : ROULETTE_TEXTS.spin}
        </motion.button>
      </div>

      {/* Подсказка под кнопкой */}
      <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[12px] text-[#9298AD]">
        <CircleCheck size={13} strokeWidth={2} className="shrink-0" />
        {ROULETTE_TEXTS.footnote}
      </p>

      {/* Отказ от выпавшего юзернейма */}
      <AnimatePresence>
        {justSaved && !spinning && (
          <motion.div
            key="reject"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-3"
          >
            <motion.button
              type="button"
              onClick={handleReject}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.15 }}
              aria-label={ROULETTE_TEXTS.reject}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[16px] border border-white/[0.08] bg-[#1C2030] text-[14px] font-medium text-[#9298AD] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C5CFC]/60"
            >
              <X size={15} strokeWidth={2.4} />
              {ROULETTE_TEXTS.reject}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
