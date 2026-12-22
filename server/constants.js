/**
 * Общие константы серверной части.
 * Держите в синхроне с src/config/appConfig.ts (ROULETTE).
 */

export const MIN_USERNAME_LENGTH = 5; // без символа @
export const MAX_USERNAME_LENGTH = 41; // @ + 40 символов
export const HISTORY_LIMIT = 50;

/** Валидация юзернейма (зеркало клиентской) */
export function isValidUsername(value) {
  return (
    typeof value === 'string' &&
    value.startsWith('@') &&
    value.length - 1 >= MIN_USERNAME_LENGTH &&
    value.length <= MAX_USERNAME_LENGTH
  );
}
