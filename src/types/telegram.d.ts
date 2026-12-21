/**
 * Типы Telegram Web Apps SDK.
 * Описывают только те части API, которые использует приложение.
 */

interface TelegramWebAppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
  is_premium?: boolean;
}

interface TelegramWebAppInitDataUnsafe {
  query_id?: string;
  user?: TelegramWebAppUser;
  auth_date?: number;
  hash?: string;
}

type CloudStorageItemCallback = (first: unknown, second?: unknown) => void;
type CloudStorageErrorCallback = (error?: unknown) => void;

interface TelegramWebAppCloudStorage {
  getItem(key: string, callback?: CloudStorageItemCallback): void;
  setItem(key: string, value: string, callback?: CloudStorageErrorCallback): void;
  removeItem(key: string, callback?: CloudStorageErrorCallback): void;
}

interface TelegramWebApp {
  initData: string;
  initDataUnsafe: TelegramWebAppInitDataUnsafe;
  version: string;
  platform: string;
  colorScheme: 'light' | 'dark';
  themeParams: Record<string, string | number | boolean>;
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  headerColor: string;
  backgroundColor: string;
  isVerticalSwipesEnabled: boolean;

  ready(): void;
  expand(): void;
  close(): void;
  ready(): void;
  onEvent(eventType: string, callback: () => void): void;
  offEvent(eventType: string, callback: () => void): void;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  disableVerticalSwipes?(): void;
  CloudStorage?: TelegramWebAppCloudStorage;
  HapticFeedback?: {
    impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
    notificationOccurred(type: 'error' | 'success' | 'warning'): void;
    selectionChanged(): void;
  };
}

interface Telegram {
  WebApp?: TelegramWebApp;
}

interface Window {
  Telegram?: Telegram;
}
