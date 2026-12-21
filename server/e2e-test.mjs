/**
 * Временный e2e-тест API (запуск: node server/e2e-test.mjs).
 * Проверяет: валидацию initData, CRUD юзернеймов, reject, merge, отказы.
 */
import crypto from 'node:crypto';

const BASE = 'http://localhost:3001';
const TOKEN = process.env.BOT_TOKEN ?? '123456789:TEST_TOKEN_FOR_LOCAL_DEVELOPMENT';

let passed = 0;
let failed = 0;

function check(name, cond, extra = '') {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${name} ${extra}`);
  }
}

/** Генерирует валидный initData (как это делает Telegram) */
function makeInitData(userId, { authAgeSec = 60, corrupt = false } = {}) {
  const params = {
    query_id: 'AAH_test_query_id',
    user: JSON.stringify({ id: userId, first_name: 'Тест', username: 'tester' }),
    auth_date: String(Math.floor(Date.now() / 1000) - authAgeSec),
  };
  const dataCheckString = Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  let hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  if (corrupt) hash = hash.replace(/^./, (c) => (c === '0' ? '1' : '0'));
  const search = new URLSearchParams({ ...params, hash });
  return search.toString();
}

async function call(method, path, initData, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(initData ? { 'X-Telegram-Init-Data': initData } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* пусто */
  }
  return { status: res.status, data };
}

const idA = 111111;
const idB = 222222; // второй пользователь — изоляция данных
const initA = makeInitData(idA);
const initB = makeInitData(idB);

console.log('\n— Health —');
{
  const r = await call('GET', '/api/health');
  check('GET /api/health → 200', r.status === 200 && r.data?.ok === true);
}

console.log('\n— Авторизация —');
{
  const r1 = await call('GET', '/api/usernames');
  check('без initData → 401', r1.status === 401, `got ${r1.status}`);
  const r2 = await call('GET', '/api/usernames', makeInitData(idA, { corrupt: true }));
  check('битая подпись → 401', r2.status === 401, `got ${r2.status}`);
  const r3 = await call('GET', '/api/usernames', makeInitData(idA, { authAgeSec: 999999 }));
  check('просроченный auth_date → 401', r3.status === 401, `got ${r3.status}`);
  const r4 = await call('GET', '/api/usernames', 'hash=' + 'a'.repeat(64));
  check('некорректный payload → 401', r4.status === 401, `got ${r4.status}`);
}

console.log('\n— CRUD (пользователь A) —');
{
  const r0 = await call('GET', '/api/usernames', initA);
  check('GET список → 200, массив', r0.status === 200 && Array.isArray(r0.data?.usernames));

  const r1 = await call('POST', '/api/usernames', initA, { username: '@nebula' });
  check('POST @nebula → [@nebula]', r1.status === 200 && r1.data?.usernames?.[0] === '@nebula', JSON.stringify(r1));

  const r2 = await call('POST', '/api/usernames', initA, { username: '@rocket' });
  check('POST @rocket → [@rocket, @nebula]', r2.status === 200 && r2.data?.usernames?.join() === '@rocket,@nebula');

  const r3 = await call('POST', '/api/usernames', initA, { username: '@rocket' });
  check('дубликат подряд игнорируется', r3.data?.usernames?.join() === '@rocket,@nebula');

  const r4 = await call('POST', '/api/usernames', initA, { username: '@ab' });
  check('короткий юзернейм → 400', r4.status === 400, `got ${r4.status}`);
  const r5 = await call('POST', '/api/usernames', initA, { username: 'nebula' });
  check('без @ → 400', r5.status === 400, `got ${r5.status}`);

  const r6 = await call('POST', '/api/usernames/reject', initA, { username: '@rocket' });
  check('reject @rocket → [@nebula]', r6.data?.usernames?.join() === '@nebula', JSON.stringify(r6.data));

  const r7 = await call('POST', '/api/usernames/reject', initA, { username: '@other' });
  check('reject несовпадающего → без изменений', r7.data?.usernames?.join() === '@nebula');

  await call('POST', '/api/usernames', initA, { username: '@frost' });
  const r8 = await call('DELETE', '/api/usernames/0', initA);
  check('DELETE index 0 → [@nebula]', r8.data?.usernames?.join() === '@nebula', JSON.stringify(r8.data));
  const r9 = await call('DELETE', '/api/usernames/50', initA);
  check(
    'DELETE вне диапазона → 200, без изменений (no-op)',
    r9.status === 200 && r9.data?.usernames?.join() === '@nebula',
    `got ${r9.status}`,
  );
}

console.log('\n— Изоляция пользователей —');
{
  const rb = await call('GET', '/api/usernames', initB);
  check('пользователь B не видит историю A', rb.data?.usernames?.length === 0, JSON.stringify(rb.data));
  await call('POST', '/api/usernames', initB, { username: '@solox' });
  const ra = await call('GET', '/api/usernames', initA);
  check('история A не содержит @solox', !ra.data?.usernames?.includes('@solox'));
}

console.log('\n— Merge (миграция локальной истории) —');
{
  const r = await call('POST', '/api/usernames/merge', initB, {
    usernames: ['@legacy1', '@legacy2', '@ab'],
  });
  const list = r.data?.usernames ?? [];
  check('merge добавляет валидные имена', list.includes('@legacy1') && list.includes('@legacy2'));
  check('merge отбрасывает невалидные', !list.includes('@ab'));
  check('merge не дублирует существующие', list.filter((n) => n === '@solox').length === 1, JSON.stringify(list));
}

console.log('\n— Лимит истории (50) —');
{
  for (let i = 0; i < 60; i += 1) {
    await call('POST', '/api/usernames', initB, { username: `@user${i}x` });
  }
  const r = await call('GET', '/api/usernames', initB);
  check('не больше 50 записей', r.data?.usernames?.length === 50, `got ${r.data?.usernames?.length}`);
}

console.log(`\nИтог: ${passed} ok, ${failed} ошибок\n`);
process.exit(failed === 0 ? 0 : 1);
