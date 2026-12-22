import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  deleteUsername,
  getList,
  health,
  postMerge,
  postReject,
  postUsername,
} from './handlers.js';

/**
 * MyApp API server (локальная разработка и любой VPS).
 * Вся бизнес-логика — в handlers.js (общая с Vercel Functions).
 * В продакшене на Vercel этот сервер не используется — там api/*.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

const initDataOf = (req) => req.get('x-telegram-init-data') ?? '';
const send = (res, result) => res.status(result.status).json(result.body);

/** Обёртка: вызов обработчика + единая обработка ошибок */
function route(handler, pickArgs) {
  return async (req, res, next) => {
    try {
      const args = pickArgs ? pickArgs(req) : [initDataOf(req)];
      send(res, await handler(...args));
    } catch (err) {
      next(err);
    }
  };
}

app.get('/api/health', route(health, () => []));
app.get('/api/usernames', route(getList));
app.post('/api/usernames', route(postUsername, (req) => [initDataOf(req), req.body ?? {}]));
app.post('/api/usernames/reject', route(postReject, (req) => [initDataOf(req), req.body ?? {}]));
app.post('/api/usernames/merge', route(postMerge, (req) => [initDataOf(req), req.body ?? {}]));
app.delete(
  '/api/usernames/:index',
  route(deleteUsername, (req) => [initDataOf(req), req.params.index]),
);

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
  console.log(
    `[api] http://localhost:${PORT} (auth: ${process.env.BOT_TOKEN ? 'on' : 'off'}, db: ${
      process.env.DATABASE_URL ? 'postgres' : 'sqlite'
    })`,
  );
});
