/**
 * Выбор хранилища:
 * — задан DATABASE_URL (Neon/PostgreSQL) → PostgreSQL;
 * — иначе → SQLite (локальная разработка).
 *
 * Интерфейс обоих адаптеров одинаков (async):
 * listUsernames, addUsername, rejectNewest, removeAt, mergeUsernames
 */

let storePromise = null;

export function getStore() {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.DATABASE_URL) {
        console.log('[store] PostgreSQL (DATABASE_URL задан)');
        return await import('./db-pg.js');
      }
      console.log('[store] SQLite');
      return await import('./db-sqlite.js');
    })();
  }
  return storePromise;
}
