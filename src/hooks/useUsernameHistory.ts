import { useCallback, useEffect, useRef, useState } from 'react';
import { ROULETTE } from '../config/appConfig';

/**
 * История выпавших юзернеймов.
 *
 * Источники данных:
 * 1) API-бэкенда (/api/usernames) — внутри Telegram, строгая авторизация
 *    по подписи initData; сервер — источник истины.
 * 2) Telegram CloudStorage + localStorage — fallback, когда бэкенд
 *    недоступен (вне Telegram, оффлайн, сервер не развёрнут).
 *
 * Стратегия: локальное обновление мгновенное (оптимистичное),
 * затем синхронизация с сервером; при успехе adopting-список с сервера.
 * Все ошибки перехватываются — приложение не падает.
 */

const STORAGE_KEY = 'myapp_username_history';
const API_BASE = '/api';
const API_TIMEOUT_MS = 4000;

type HistoryList = string[];

/** Проверка, что значение — валидный юзернейм */
function isValidName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('@') &&
    value.length - 1 >= ROULETTE.minUsernameLength &&
    value.length <= 41
  );
}

/** Приводит сырые данные к валидному списку */
function sanitize(raw: string | null): HistoryList {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: HistoryList = [];
    for (const item of parsed) {
      if (isValidName(item)) result.push(item);
      if (result.length >= ROULETTE.historyLimit) break;
    }
    return result;
  } catch {
    return [];
  }
}

function readLocal(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeLocal(value: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Приватный режим / переполнение — тихо игнорируем
  }
}

function getCloudStorage(): TelegramWebAppCloudStorage | null {
  try {
    return window.Telegram?.WebApp?.CloudStorage ?? null;
  } catch {
    return null;
  }
}

/** Чтение из CloudStorage с таймаутом (поддерживает обе конвенции колбэка) */
function readCloud(timeoutMs = 1500): Promise<string | null> {
  return new Promise((resolve) => {
    const storage = getCloudStorage();
    if (!storage) {
      resolve(null);
      return;
    }

    let settled = false;
    const finish = (value: string | null): void => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);

    try {
      storage.getItem(STORAGE_KEY, (first: unknown, second?: unknown) => {
        window.clearTimeout(timer);
        const isError = (v: unknown): boolean => v instanceof Error;
        if (isError(first) || isError(second)) {
          finish(null);
          return;
        }
        const value = typeof first === 'string' ? first : typeof second === 'string' ? second : null;
        finish(value && value.length > 0 ? value : null);
      });
    } catch {
      window.clearTimeout(timer);
      finish(null);
    }
  });
}

/** Запись в CloudStorage, best-effort */
function writeCloud(value: string): void {
  const storage = getCloudStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, value, () => {
      /* результат не критичен */
    });
  } catch {
    // Старые версии Telegram без поддержки — игнорируем
  }
}

/** Локальный кэш (для офлайн-доступа) */
function persistLocal(list: HistoryList): void {
  const json = JSON.stringify(list);
  writeLocal(json);
  writeCloud(json);
}

/**
 * Запрос к API бэкенда.
 * Возвращает список с сервера или null (нет initData / сервер недоступен /
 * ошибка авторизации) — тогда работает локальный режим.
 */
async function apiRequest(
  path: string,
  init?: { method?: 'GET' | 'POST' | 'DELETE'; body?: unknown },
): Promise<HistoryList | null> {
  const initData = window.Telegram?.WebApp?.initData ?? '';
  if (!initData) return null; // Вне Telegram — только локальное хранение

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': initData,
      },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const list = (data as { usernames?: unknown }).usernames;
    if (!Array.isArray(list)) return null;
    return list.filter(isValidName).slice(0, ROULETTE.historyLimit);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface UsernameHistoryApi {
  /** Список юзернеймов (новые сверху) */
  history: HistoryList;
  /** Данные загружены */
  loaded: boolean;
  /** Сохранить новый юзернейм */
  addUsername: (name: string) => void;
  /** Отказаться от только что выпавшего юзернейма */
  rejectLast: (name: string) => void;
  /** Удалить юзернейм по индексу */
  removeAt: (index: number) => void;
}

export function useUsernameHistory(): UsernameHistoryApi {
  const [history, setHistory] = useState<HistoryList>([]);
  const [loaded, setLoaded] = useState(false);
  const historyRef = useRef<HistoryList>([]);
  const loadedRef = useRef(false);
  /** Порядковый номер синхронизации: защита от гонок ответов сервера */
  const syncSeqRef = useRef(0);

  // Загрузка при монтировании: сервер → иначе облако/локально
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const cloudValue = await readCloud();
      const localValue = readLocal();
      const localList = sanitize(cloudValue ?? localValue);

      let final: HistoryList;
      const serverList = await apiRequest('/usernames');

      if (serverList !== null) {
        if (serverList.length === 0 && localList.length > 0) {
          // Миграция: сервер пуст, а локальная история есть → отправляем её
          const merged = await apiRequest('/usernames/merge', {
            method: 'POST',
            body: { usernames: localList },
          });
          final = merged ?? [];
        } else {
          final = serverList;
        }
      } else {
        final = localList;
      }

      if (cancelled || loadedRef.current) return;
      loadedRef.current = true;
      historyRef.current = final;
      setHistory(final);
      setLoaded(true);
      persistLocal(final);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /** Локальная фиксация состояния + персист кэша */
  const commit = useCallback((next: HistoryList) => {
    historyRef.current = next;
    setHistory(next);
    persistLocal(next);
  }, []);

  /**
   * Синхронизация с сервером: сервер — источник истины,
   * но только если это самый свежий запрос (guard от гонок).
   */
  const pushAndAdopt = useCallback(
    (path: string, method: 'POST' | 'DELETE', body?: unknown) => {
      const seq = ++syncSeqRef.current;
      void apiRequest(path, { method, body }).then((list) => {
        if (list === null || seq !== syncSeqRef.current) return;
        historyRef.current = list;
        setHistory(list);
        persistLocal(list);
      });
    },
    [],
  );

  const addUsername = useCallback(
    (name: string) => {
      if (!isValidName(name)) return;
      const prev = historyRef.current;
      // Не сохраняем одинаковые юзернеймы подряд
      if (prev[0] === name) return;
      const next = [name, ...prev].slice(0, ROULETTE.historyLimit);
      commit(next);
      pushAndAdopt('/usernames', 'POST', { username: name });
    },
    [commit, pushAndAdopt],
  );

  const rejectLast = useCallback(
    (name: string) => {
      const prev = historyRef.current;
      if (prev[0] !== name) return;
      commit(prev.slice(1));
      pushAndAdopt('/usernames/reject', 'POST', { username: name });
    },
    [commit, pushAndAdopt],
  );

  const removeAt = useCallback(
    (index: number) => {
      const prev = historyRef.current;
      if (index < 0 || index >= prev.length) return;
      commit(prev.filter((_, i) => i !== index));
      pushAndAdopt(`/usernames/${index}`, 'DELETE');
    },
    [commit, pushAndAdopt],
  );

  return { history, loaded, addUsername, rejectLast, removeAt };
}
