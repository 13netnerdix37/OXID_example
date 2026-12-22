import pg from 'pg';
import { HISTORY_LIMIT } from './constants.js';

/**
 * Адаптер PostgreSQL (Vercel + Neon и любой хост с DATABASE_URL).
 * Схема создаётся автоматически при первом обращении.
 * Параметры — $1, $2, ... (нативный PostgreSQL).
 */

const { Pool } = pg;

function createPool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL не задан');
  // Neon и другие облачные БД — SSL без проверки CA (стандартная практика);
  // локальный PostgreSQL — без SSL.
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  return new Pool({
    connectionString: url,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 3,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
  });
}

const pool = createPool();

let schemaReady = null;
function ensureSchema() {
  if (!schemaReady) {
    schemaReady = pool.query(`
      CREATE TABLE IF NOT EXISTS usernames (
        id         BIGSERIAL PRIMARY KEY,
        user_id    BIGINT NOT NULL,
        username   TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_usernames_user_id
        ON usernames (user_id, id DESC);
    `);
    schemaReady.then(() => console.log('[db:pg] схема готова'));
  }
  return schemaReady;
}

async function inTx(fn) {
  await ensureSchema();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listFor(executor, userId) {
  const { rows } = await executor.query(
    'SELECT username FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT $2',
    [userId, HISTORY_LIMIT],
  );
  return rows.map((row) => row.username);
}

export async function listUsernames(userId) {
  await ensureSchema();
  return listFor(pool, userId);
}

export async function addUsername(userId, username) {
  return inTx(async (client) => {
    const newest = await client.query(
      'SELECT username FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT 1',
      [userId],
    );
    if (newest.rows[0]?.username === username) return listFor(client, userId);

    await client.query(
      'INSERT INTO usernames (user_id, username, created_at) VALUES ($1, $2, $3)',
      [userId, username, new Date().toISOString()],
    );
    await client.query(
      `DELETE FROM usernames
        WHERE user_id = $1
          AND id NOT IN (
            SELECT id FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT $2
          )`,
      [userId, HISTORY_LIMIT],
    );
    return listFor(client, userId);
  });
}

export async function rejectNewest(userId, username) {
  return inTx(async (client) => {
    const newest = await client.query(
      'SELECT id, username FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT 1',
      [userId],
    );
    const row = newest.rows[0];
    if (!row || row.username !== username) return listFor(client, userId);
    await client.query('DELETE FROM usernames WHERE id = $1', [row.id]);
    return listFor(client, userId);
  });
}

export async function removeAt(userId, index) {
  return inTx(async (client) => {
    const found = await client.query(
      'SELECT id FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT 1 OFFSET $2',
      [userId, index],
    );
    if (found.rows[0]) {
      await client.query('DELETE FROM usernames WHERE id = $1', [found.rows[0].id]);
    }
    return listFor(client, userId);
  });
}

export async function mergeUsernames(userId, names) {
  return inTx(async (client) => {
    const existingRows = await client.query(
      'SELECT username FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT $2',
      [userId, HISTORY_LIMIT],
    );
    const existing = new Set(existingRows.rows.map((r) => r.username));

    for (const name of [...names].reverse()) {
      if (existing.has(name)) continue;
      await client.query(
        'INSERT INTO usernames (user_id, username, created_at) VALUES ($1, $2, $3)',
        [userId, name, new Date().toISOString()],
      );
      existing.add(name);
    }
    await client.query(
      `DELETE FROM usernames
        WHERE user_id = $1
          AND id NOT IN (
            SELECT id FROM usernames WHERE user_id = $1 ORDER BY id DESC LIMIT $2
          )`,
      [userId, HISTORY_LIMIT],
    );
    return listFor(client, userId);
  });
}
