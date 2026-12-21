import type { LucideIcon } from 'lucide-react';
import { Zap, Gift, Star, Gem, House, ChartNoAxesColumn, UserRound, Settings } from 'lucide-react';

/**
 * Конфигурация приложения.
 * Здесь хранятся названия, иконки, цвета и настройки —
 * всё, что легко менять без изменения компонентов.
 */

export const APP_NAME = 'MyApp';

/** Демонстрационные данные пользователя (приложение вне Telegram) */
export const DEMO_USER = {
  firstName: 'Александр',
  lastName: '',
  username: '@username',
  photoUrl: '',
} as const;

/** Палитра приложения */
export const COLORS = {
  background: '#0B0D14',
  card: '#151822',
  elevated: '#1C2030',
  accent: '#7C5CFC',
  accentSoft: '#A78BFA',
  textPrimary: '#FFFFFF',
  textSecondary: '#9298AD',
  border: 'rgba(255,255,255,0.08)',
} as const;

/** Приветственная карточка */
export const WELCOME_CARD = {
  title: 'Добро пожаловать!',
  subtitle: 'Все возможности в одном месте.',
} as const;

/** Заголовок секции карточек */
export const SECTIONS_TITLE = 'Основные разделы';

/** Тип цвета акцента карточки */
export type AccentKey = 'purple' | 'pink' | 'orange' | 'blue';

export interface AccentColors {
  /** Основной цвет акцента (иконка, свечение) */
  color: string;
  /** Цвет контейнера иконки (rgba фон) */
  container: string;
  /** Цвет стрелки */
  arrow: string;
}

/** Палитры акцентов для карточек разделов */
export const ACCENT_COLORS: Record<AccentKey, AccentColors> = {
  purple: {
    color: '#A78BFA',
    container: 'rgba(124, 92, 252, 0.16)',
    arrow: 'rgba(167, 139, 250, 0.9)',
  },
  pink: {
    color: '#F472B6',
    container: 'rgba(244, 114, 182, 0.14)',
    arrow: 'rgba(244, 114, 182, 0.9)',
  },
  orange: {
    color: '#FB923C',
    container: 'rgba(251, 146, 60, 0.14)',
    arrow: 'rgba(251, 146, 60, 0.9)',
  },
  blue: {
    color: '#38BDF8',
    container: 'rgba(56, 189, 248, 0.14)',
    arrow: 'rgba(56, 189, 248, 0.9)',
  },
};

export interface ActionItem {
  id: string;
  label: string;
  icon: LucideIcon;
  accent: AccentKey;
}

/** Основные разделы (сетка 2x2) */
export const ACTION_ITEMS: ActionItem[] = [
  { id: 'section-1', label: 'Раздел 1', icon: Zap, accent: 'purple' },
  { id: 'section-2', label: 'Раздел 2', icon: Gift, accent: 'pink' },
  { id: 'section-3', label: 'Раздел 3', icon: Star, accent: 'orange' },
  { id: 'section-4', label: 'Раздел 4', icon: Gem, accent: 'blue' },
];

/**
 * Настройки рулетки юзернеймов
 */
export const ROULETTE = {
  /** Длительность полной прокрутки, сек */
  spinDuration: 3.3,
  /** Длительность прокрутки при prefers-reduced-motion, сек */
  reducedSpinDuration: 1.1,
  /** Сколько позиций прокручивается лента за один раз */
  spinPositions: 32,
  /** Высота одного элемента ленты, px */
  itemHeight: 66,
  /** Сколько элементов видно одновременно (нечётное) */
  visibleItems: 3,
  /** Минимальная длина юзернейма без символа @ */
  minUsernameLength: 5,
  /** Максимум сохранённых юзернеймов в истории */
  historyLimit: 50,
  /** Дополнительные элементы после результата (для центрирования) */
  trailingItems: 4,
} as const;

/** Тексты рулетки и главной страницы */
export const ROULETTE_TEXTS = {
  spin: 'Крутить',
  spinning: 'Крутится…',
  reject: 'Отказаться',
  /* Заголовок-герой */
  heroLabel: 'Мини-игра / 01',
  heroTitleTop: 'Поймай своё',
  heroTitleBottom: 'новое имя.',
  heroSubtitle: 'Крути рулетку и собирай коллекцию случайных юзернеймов.',
  /* Карточка рулетки */
  cardTitle: 'Рулетка имён',
  statusReady: 'Готова к прокруту',
  statusSpinning: 'Крутится…',
  footerLabel: 'Твой юзернейм',
  statusWaiting: 'Ожидание',
  statusReceived: 'Получено',
  statusRejected: 'Отказано',
  footnote: 'Результат сохранится в профиле',
} as const;

/** Тексты раздела «Профиль» */
export const PROFILE_TEXTS = {
  title: 'История юзернеймов',
  saved: (count: number): string => `Сохранено: ${count}`,
  empty: 'Пока пусто. Крутите рулетку на главной!',
  copy: 'Копировать',
  delete: 'Удалить',
} as const;

/** Заглушка для разделов «Статистика» и «Настройки» */
export const PLACEHOLDER_TEXT = 'Раздел в разработке' as const;

/** Пункты нижней навигации */
export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Главная', icon: House },
  { id: 'stats', label: 'Статистика', icon: ChartNoAxesColumn },
  { id: 'profile', label: 'Профиль', icon: UserRound },
  { id: 'settings', label: 'Настройки', icon: Settings },
];

/** Активный пункт навигации по умолчанию */
export const DEFAULT_NAV_ID = 'home';

/** Максимальная ширина контента на больших экранах */
export const MAX_CONTENT_WIDTH = 480;
