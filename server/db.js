import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

/**
 * Хранилище юзернеймов: SQLite, таблица на пользователя.
 * Держите константы в синхроне с src/config/appConfig.ts (ROULETTE).
 */

const MIN_USERNAME_LENGTH = 5; // без символа @
const HISTORY_LIMIT = 50;
const MAX_USERNAME_LENGTH = 41; // @ + 40 символов

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/*
 * Путь к базе:
 * — локально: server/data/users.db (по умолчанию);
 * — на хостинге с постоянным диском: задайте DB_PATH,
 *   например DB_PATH=/data/users.db (папка создастся сама).
 */
const defaultDataDir = path.join(__dirname, 'data');
const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(defaultDataDir, 'users.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
console.log(`[db] ${dbPath}`);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS usernames (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL,
    username   TEXT    NOT NULL,
    created_at TEXT    NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_usernames_user_id
    ON usernames (user_id, id DESC);
`);

/** Валидация юзернейма (зеркало клиентской) */
export function isValidUsername(value) {
  return (
    typeof value === 'string' &&
    value.startsWith('@') &&
    value.length - 1 >= MIN_USERNAME_LENGTH &&
    value.length <= MAX_USERNAME_LENGTH
  );
}

const selNewest = db.prepare(
  'SELECT id, username FROM usernames WHERE user_id = ? ORDER BY id DESC LIMIT 1',
);
const selList = db.prepare(
  'SELECT username FROM usernames WHERE user_id = ? ORDER BY id DESC LIMIT ?',
);
const ins = db.prepare(
  'INSERT INTO usernames (user_id, username, created_at) VALUES (?, ?, ?)',
);
const delById = db.prepare('DELETE FROM usernames WHERE id = ?');
const selIdByOffset = db.prepare(
  'SELECT id FROM usernames WHERE user_id = ? ORDER BY id DESC LIMIT 1 OFFSET ?',
);

/** Список юзернеймов: от новых к старым */
export function listUsernames(userId) {
  return selList.all(userId, HISTORY_LIMIT).map((row) => row.username);
}

const trimToLimit = db.transaction((userId) => {
  db.prepare(
    `DELETE FROM usernames
      WHERE user_id = ?
        AND id NOT IN (
          SELECT id FROM usernames WHERE user_id = ? ORDER BY id DESC LIMIT ?
        )`,
  ).run(userId, userId, HISTORY_LIMIT);
});

/**
 * Добавить юзернейм: без дубликатов подряд, с лимитом истории.
 * Возвращает актуальный список.
 */
export function addUsername(userId, username) {
  const run = db.transaction(() => {
    const newest = selNewest.get(userId);
    if (newest && newest.username === username) return listUsernames(userId);
    ins.run(userId, username, new Date().toISOString());
    trimToLimit(userId);
    return listUsernames(userId);
  });
  return run();
}

/** Отказ: удалить самый новый, если он совпадает с указанным */
export function rejectNewest(userId, username) {
  const run = db.transaction(() => {
    const newest = selNewest.get(userId);
    if (!newest || newest.username !== username) return listUsernames(userId);
    delById.run(newest.id);
    return listUsernames(userId);
  });
  return run();
}

/** Удалить по индексу (0 — самый новый) */
export function removeAt(userId, index) {
  const run = db.transaction(() => {
    const row = selIdByOffset.get(userId, index);
    if (row) delById.run(row.id);
    return listUsernames(userId);
  });
  return run();
}

/**
 * Миграция: принять клиентский список, если он новее пустого сервера.
 * Добавляет недостающие имена (в порядке от старых к новым), лимит — 50.
 */
export function mergeUsernames(userId, names) {
  const run = db.transaction(() => {
    const existing = new Set(listUsernames(userId));
    // names приходит новыми сверху → добавляем от старых к новым
    for (const name of [...names].reverse()) {
      if (existing.has(name)) continue;
      if (!isValidUsername(name)) continue;
      ins.run(userId, name, new Date().toISOString());
      existing.add(name);
    }
    trimToLimit(userId);
    return listUsernames(userId);
  });
  return run();
}
