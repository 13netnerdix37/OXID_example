import { useEffect, useState, useMemo, useCallback } from 'react';
import { DEMO_USER, COLORS } from '../config/appConfig';

/**
 * Данные пользователя для отображения в интерфейсе.
 * Вне Telegram используются демонстрационные данные.
 */
export interface AppUser {
  firstName: string;
  lastName: string;
  username: string;
  photoUrl: string;
  /** true, если открыто внутри Telegram */
  isTelegram: boolean;
}

const FALLBACK_USER: AppUser = {
  firstName: DEMO_USER.firstName,
  lastName: DEMO_USER.lastName,
  username: DEMO_USER.username,
  photoUrl: DEMO_USER.photoUrl,
  isTelegram: false,
};

function readTelegramUser(): AppUser {
  if (typeof window === 'undefined') return FALLBACK_USER;

  const tg = window.Telegram?.WebApp;
  const user = tg?.initDataUnsafe?.user;

  if (!user) return FALLBACK_USER;

  const firstName = user.first_name?.trim();
  const username = user.username ? `@${user.username.replace(/^@/, '')}` : '';

  return {
    firstName: firstName || FALLBACK_USER.firstName,
    lastName: user.last_name ?? '',
    username: username || FALLBACK_USER.username,
    photoUrl: user.photo_url ?? '',
    isTelegram: true,
  };
}

/**
 * Инициализирует Telegram Web Apps SDK и возвращает данные пользователя.
 * Вызывает ready(), expand(), устанавливает цвета фона и верхней панели.
 * Приложение корректно работает вне Telegram (демо-данные).
 */
export function useTelegram(): AppUser {
  const [user, setUser] = useState<AppUser>(() => readTelegramUser());

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;

    try {
      tg.ready();
      tg.expand();

      // Цвет фона приложения
      if (typeof tg.setBackgroundColor === 'function') {
        tg.setBackgroundColor(COLORS.background);
      }

      // Цвет верхней панели Telegram
      if (typeof tg.setHeaderColor === 'function') {
        tg.setHeaderColor(COLORS.background);
      }
    } catch {
      // SDK может быть недоступен — интерфейс работает на демо-данных
    }

    setUser(readTelegramUser());
  }, []);

  return user;
}

/**
 * Возвращает объект Telegram.WebApp (или null вне Telegram).
 */
export function useTelegramWebApp(): TelegramWebApp | null {
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(() =>
    typeof window !== 'undefined' ? (window.Telegram?.WebApp ?? null) : null,
  );

  useEffect(() => {
    setWebApp(window.Telegram?.WebApp ?? null);
  }, []);

  return webApp;
}

/**
 * Плавное появление интерфейса с учётом prefers-reduced-motion.
 */
export function useReducedMotionPrefers(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(media.matches);

    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Лёгкая тактильная отклик-анимация (только внутри Telegram).
 */
export function useHaptic(): () => void {
  const tg = useTelegramWebApp();

  return useCallback(() => {
    try {
      tg?.HapticFeedback?.impactOccurred('light');
    } catch {
      // no-op
    }
  }, [tg]);
}

/**
 * Начальная буква для градиатного аватара.
 */
export function useInitialLetter(name: string): string {
  return useMemo(() => {
    const trimmed = name.trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
  }, [name]);
}
