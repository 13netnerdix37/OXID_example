import { ROULETTE } from '../config/appConfig';

/**
 * Генератор юзернеймов для рулетки.
 * Чистые функции: словарь слов + @ в начале.
 * Все слова длиной от ROULETTE.minUsernameLength символов.
 */

const WORDS: readonly string[] = [
  'rocket', 'pixel', 'nebula', 'frost', 'comet', 'cosmos', 'dragon', 'phoenix',
  'storm', 'thunder', 'breeze', 'ocean', 'river', 'galaxy', 'aurora', 'eclipse',
  'shadow', 'phantom', 'legend', 'valor', 'swift', 'crisp', 'glossy', 'velvet',
  'cobalt', 'azure', 'coral', 'amber', 'topaz', 'quartz', 'obsidian', 'crystal',
  'glacier', 'volcano', 'island', 'meadow', 'canyon', 'prism', 'vector', 'chroma',
  'synapse', 'quantum', 'binary', 'cipher', 'glitch', 'circuit', 'matrix', 'nexus',
  'quasar', 'pulsar', 'meteor', 'asteroid', 'lumen', 'vertex', 'zenith', 'flare',
  'blaze', 'ember', 'vapor', 'cloud', 'rain', 'snow', 'wind', 'stone',
  'pebble', 'granite', 'marble', 'copper', 'silver', 'golden', 'steel', 'spark',
  'flash', 'shine', 'glow', 'beam', 'halo', 'orbit', 'spiral', 'vortex',
  'wave', 'tide', 'delta', 'lake', 'cliff', 'ridge', 'slope', 'trail',
  'portal', 'gateway', 'mirror', 'echo', 'harmony', 'rhythm', 'melody', 'sonnet',
  'fable', 'myth', 'saga', 'quest', 'guild', 'realm', 'kingdom', 'crown',
  'knight', 'raven', 'lynx', 'viper', 'cobra', 'falcon', 'otter', 'heron',
  'panda', 'leopard', 'jaguar', 'cheetah', 'mustang', 'griffin', 'wyvern', 'kraken',
  'oracle', 'mystic', 'arcane', 'sacred', 'ethereal', 'radiant', 'vibrant', 'tranquil',
  'noble', 'honor', 'brave', 'might', 'force', 'power', 'energy', 'plasma',
  'cosmic', 'stellar', 'lunar', 'solar', 'terra', 'atlas', 'horizon', 'summit',
  'avalanche', 'tsunami', 'tempest', 'zephyr', 'cyclone', 'tornado', 'monsoon', 'drizzle',
  'glacial', 'polar', 'tundra', 'desert', 'oasis', 'jungle', 'prairie', 'basin',
  'grove', 'orchard', 'blossom', 'petal', 'thorn', 'willow', 'cedar', 'birch',
  'aspen', 'sequoia', 'cactus', 'lotus', 'orchid', 'tulip', 'daisy', 'violet',
  'indigo', 'ruby', 'pearl', 'sapphire', 'emerald', 'diamond', 'garnet', 'opal',
  'jasper', 'onyx', 'agate', 'spinel', 'blizzard', 'typhoon', 'magnet', 'pillar',
  'harbor', 'meadow', 'forest', 'bloom', 'sparky', 'falcon', 'tiger', 'eagle',
  'whale', 'shark', 'robin', 'moose', 'bison', 'stork', 'crane', 'wombat',
];

/** Словарь после фильтрации: уникальные слова от минимальной длины */
const VALID_WORDS: readonly string[] = Array.from(
  new Set(WORDS.filter((word) => word.length >= ROULETTE.minUsernameLength)),
);

/** Случайное слово из словаря */
function randomWord(): string {
  return VALID_WORDS[Math.floor(Math.random() * VALID_WORDS.length)];
}

/**
 * Генерирует один юзернейм вида @слово.
 * Длина слова — от ROULETTE.minUsernameLength символов (без @).
 */
export function generateUsername(): string {
  return `@${randomWord()}`;
}

/**
 * Генерирует массив из count юзернеймов.
 * Не допускает подряд идущих одинаковых значений
 * (в том числе совпадения с avoidPrev, если передан).
 */
export function generateUsernames(count: number, avoidPrev?: string): string[] {
  const result: string[] = [];
  let previous = avoidPrev;
  let attempts = 0;
  const maxAttempts = count * 10 + 20;

  while (result.length < count && attempts < maxAttempts) {
    attempts += 1;
    const name = generateUsername();
    if (name === previous) continue;
    result.push(name);
    previous = name;
  }

  // Защита от зацикливания (практически невозможна при словаре 150+ слов)
  while (result.length < count) {
    result.push(generateUsername());
  }

  return result;
}
