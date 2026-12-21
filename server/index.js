import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateInitData } from './auth.js';
import {
  addUsername,
  isValidUsername,
  listUsernames,
  mergeUsernames,
  rejectNewest,
  removeAt,
} from './db.js';

/**
 * MyApp API server.
 * — Строгая авторизация: валидация Telegram initData по BOT_TOKEN.
 * — Хранение: SQLite (server/data/users.db).
 * — В продакшене отдаёт собранный фронт из dist/.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);
const BOT_TOKEN = (process.env.BOT_TOKEN ?? '').trim();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

if (!BOT_TOKEN) {
  console.warn(
    '[api] BOT_TOKEN не задан. Создайте .env (см. .env.example) — ' +
      'без токена API будет отвечать 503, приложение работает локально.',
  );
}

/* ─────────────────────────── Health ─────────────────────────── */

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, authReady: Boolean(BOT_TOKEN) });
});

/* ─────────────────────────── Auth ───────────────────────────── */

function auth(req, res, next) {
  if (!BOT_TOKEN) {
    res.status(503).json({ error: 'missing_bot_token' });
    return;
  }
  const initData = req.get('x-telegram-init-data') ?? '';
  const user = validateInitData(initData, BOT_TOKEN);
  if (!user) {
    res.status(401).json({ error: 'invalid_init_data' });
    return;
  }
  req.telegramUser = user;
  next();
}

/* ─────────────────────────── API ────────────────────────────── */

app.get('/api/usernames', auth, (req, res) => {
  res.json({ usernames: listUsernames(req.telegramUser.id) });
});

app.post('/api/usernames', auth, (req, res) => {
  const username = req.body?.username;
  if (!isValidUsername(username)) {
    res.status(400).json({ error: 'invalid_username' });
    return;
  }
  res.json({ usernames: addUsername(req.telegramUser.id, username) });
});

app.post('/api/usernames/reject', auth, (req, res) => {
  const username = req.body?.username;
  if (!isValidUsername(username)) {
    res.status(400).json({ error: 'invalid_username' });
    return;
  }
  res.json({ usernames: rejectNewest(req.telegramUser.id, username) });
});

app.delete('/api/usernames/:index', auth, (req, res) => {
  const index = Number(req.params.index);
  if (!Number.isInteger(index) || index < 0 || index > 10_000) {
    res.status(400).json({ error: 'invalid_index' });
    return;
  }
  res.json({ usernames: removeAt(req.telegramUser.id, index) });
});

app.post('/api/usernames/merge', auth, (req, res) => {
  const usernames = req.body?.usernames;
  if (!Array.isArray(usernames)) {
    res.status(400).json({ error: 'invalid_payload' });
    return;
  }
  const clean = usernames.filter(isValidUsername).slice(0, 50);
  res.json({ usernames: mergeUsernames(req.telegramUser.id, clean) });
});

/* ────────────────── Статика фронта (prod) ───────────────────── */

const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  // SPA-fallback: всё кроме /api → index.html
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

/* ─────────────────────── Ошибки ─────────────────────────────── */

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'invalid_json' });
    return;
  }
  console.error('[api] error:', err);
  res.status(500).json({ error: 'internal_error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[api] MyApp API: http://localhost:${PORT} (auth: ${BOT_TOKEN ? 'on' : 'off'})`);
});
