import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { HISTORY_LIMIT, MIN_USERNAME_LENGTH, MAX_USERNAME_LENGTH } from './constants.js';

/**
 * Адаптер SQLite (локальная разработка и хостинги без DATABASE_URL).
 * Путь к базе: DB_PATH или server/data/users.db.
 * Если DB_PATH недоступен — фолбэк на путь по умолчанию.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = path.join(__dirname, 'data');

function openDatabase() {
  const candidates = [];
  if (process.env.DB_PATH) candidates.push(path.resolve(process.env.DB_PATH));
  candidates.push(path.join(defaultDataDir, 'users.db'));

  let lastError = null;
  for (const candidate of candidates) {
    try {
      fs.mkdirSync(path.dirname(candidate), { recursive: true });
      const database = new Database(candidate);
      database.pragma('journal_mode = WAL');
      console.log(`[db:sqlite] ${candidate}`);
      return database;
    } catch (err) {
      lastError = err;
      console.warn(`[db:sqlite] Не удалось открыть ${candidate}: ${err.message}`);
      if (err.code === 'EACCES' || err.code === 'EROFS') {
        console.warn(
          '[db:sqlite] Проверьте: диск примонтирован по этому пути и DB_PATH указывает в его пределы.',
        );
      }
    }
  }
  throw lastError ?? new Error('Не удалось открыть базу данных');
}

const db = openDatabase();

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
const trimStmt = db.prepare(
  `DELETE FROM usernames
    WHERE user_id = ?
      AND id NOT IN (
        SELECT id FROM usernames WHERE user_id = ? ORDER BY id DESC LIMIT ?
      )`,
);

function listFor(userId) {
  return selList.all(userId, HISTORY_LIMIT).map((row) => row.username);
}

export async function listUsernames(userId) {
  return listFor(userId);
}

export async function addUsername(userId, username) {
  const run = db.transaction(() => {
    const newest = selNewest.get(userId);
    if (newest && newest.username === username) return listFor(userId);
    ins.run(userId, username, new Date().toISOString());
    trimStmt.run(userId, userId, HISTORY_LIMIT);
    return listFor(userId);
  });
  return run();
}

export async function rejectNewest(userId, username) {
  const run = db.transaction(() => {
    const newest = selNewest.get(userId);
    if (!newest || newest.username !== username) return listFor(userId);
    delById.run(newest.id);
    return listFor(userId);
  });
  return run();
}

export async function removeAt(userId, index) {
  const run = db.transaction(() => {
    const row = selIdByOffset.get(userId, index);
    if (row) delById.run(row.id);
    return listFor(userId);
  });
  return run();
}

export async function mergeUsernames(userId, names) {
  const run = db.transaction(() => {
    const existing = new Set(listFor(userId));
    for (const name of [...names].reverse()) {
      if (existing.has(name)) continue;
      if (
        typeof name !== 'string' ||
        !name.startsWith('@') ||
        name.length - 1 < MIN_USERNAME_LENGTH ||
        name.length > MAX_USERNAME_LENGTH
      ) {
        continue;
      }
      ins.run(userId, name, new Date().toISOString());
      existing.add(name);
    }
    trimStmt.run(userId, userId, HISTORY_LIMIT);
    return listFor(userId);
  });
  return run();
}
