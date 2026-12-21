import crypto from 'node:crypto';

/**
 * Валидация Telegram Mini App initData (HMAC-SHA256).
 * Алгоритм: https://core.telegram.org/bots/webapps#validating-data-received-from-the-mini-app
 *
 * secret_key = HMAC_SHA256(key="WebAppData", data=<bot_token>)
 * hash       = HMAC_SHA256(key=secret_key, data=<data_check_string>)
 *
 * Возвращает объект пользователя при успехе и null при любой ошибке.
 */

const DEFAULT_MAX_AGE_SECONDS = 86400; // 24 часа

export function validateInitData(initData, botToken) {
  if (!initData || typeof initData !== 'string') return null;
  if (!botToken || typeof botToken !== 'string') return null;

  try {
    const params = new URLSearchParams(initData);
    const receivedHash = (params.get('hash') ?? '').toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(receivedHash)) return null;

    params.delete('hash');

    // data_check_string: пары key=value (URL-декодированные), сортировка, склейка \n
    const dataCheckString = [...params.entries()]
      .map(([key, value]) => `${key}=${value}`)
      .sort()
      .join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const computedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    const a = Buffer.from(computedHash, 'hex');
    const b = Buffer.from(receivedHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    // Проверка свежести подписи
    const maxAge = Number(process.env.MAX_INITDATA_AGE ?? DEFAULT_MAX_AGE_SECONDS);
    if (maxAge > 0) {
      const authDate = Number(params.get('auth_date'));
      if (!Number.isFinite(authDate) || authDate <= 0) return null;
      if (Date.now() / 1000 - authDate > maxAge) return null;
    }

    const userRaw = params.get('user');
    if (!userRaw) return null;
    const user = JSON.parse(userRaw);
    if (!user || typeof user.id !== 'number' || !Number.isFinite(user.id)) return null;

    return {
      id: user.id,
      firstName: typeof user.first_name === 'string' ? user.first_name : '',
      lastName: typeof user.last_name === 'string' ? user.last_name : '',
      username: typeof user.username === 'string' ? user.username : '',
    };
  } catch {
    return null;
  }
}
