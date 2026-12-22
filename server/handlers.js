import { validateInitData } from './auth.js';
import { getStore } from './store.js';
import { isValidUsername, HISTORY_LIMIT } from './constants.js';

/**
 * Бизнес-логика API (общая для Express-сервера и Vercel Functions).
 * Каждый обработчик принимает initData и полезную нагрузку,
 * возвращает { status, body } — без привязки к фреймворку.
 */

function authGate(initData) {
  const token = (process.env.BOT_TOKEN ?? '').trim();
  if (!token) return { failure: { status: 503, body: { error: 'missing_bot_token' } } };
  const user = validateInitData(String(initData ?? ''), token);
  if (!user) return { failure: { status: 401, body: { error: 'invalid_init_data' } } };
  return { user };
}

export async function health() {
  const ready = Boolean((process.env.BOT_TOKEN ?? '').trim());
  return { status: 200, body: { ok: true, authReady: ready } };
}

export async function getList(initData) {
  const gate = authGate(initData);
  if (gate.failure) return gate.failure;
  const store = await getStore();
  return { status: 200, body: { usernames: await store.listUsernames(gate.user.id) } };
}

export async function postUsername(initData, payload) {
  const gate = authGate(initData);
  if (gate.failure) return gate.failure;
  const username = payload?.username;
  if (!isValidUsername(username)) {
    return { status: 400, body: { error: 'invalid_username' } };
  }
  const store = await getStore();
  return { status: 200, body: { usernames: await store.addUsername(gate.user.id, username) } };
}

export async function postReject(initData, payload) {
  const gate = authGate(initData);
  if (gate.failure) return gate.failure;
  const username = payload?.username;
  if (!isValidUsername(username)) {
    return { status: 400, body: { error: 'invalid_username' } };
  }
  const store = await getStore();
  return { status: 200, body: { usernames: await store.rejectNewest(gate.user.id, username) } };
}

export async function postMerge(initData, payload) {
  const gate = authGate(initData);
  if (gate.failure) return gate.failure;
  const usernames = payload?.usernames;
  if (!Array.isArray(usernames)) {
    return { status: 400, body: { error: 'invalid_payload' } };
  }
  const clean = usernames.filter(isValidUsername).slice(0, HISTORY_LIMIT);
  const store = await getStore();
  return { status: 200, body: { usernames: await store.mergeUsernames(gate.user.id, clean) } };
}

export async function deleteUsername(initData, rawIndex) {
  const gate = authGate(initData);
  if (gate.failure) return gate.failure;
  const index = Number(rawIndex);
  if (!Number.isInteger(index) || index < 0 || index > 10_000) {
    return { status: 400, body: { error: 'invalid_index' } };
  }
  const store = await getStore();
  return { status: 200, body: { usernames: await store.removeAt(gate.user.id, index) } };
}
