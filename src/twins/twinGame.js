import { twinPairs } from '../data/twinFlags.js';

export const ROUNDS_PER_SESSION = 6;
export const ROUND_TYPES = ['which', 'spot'];
const PROGRESS_STORAGE_KEY = 'twinFlagsProgress';

const shuffle = (items) => {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

// Progress is a list like ["chad-romania:which", "chad-romania:spot"].
export const readTwinProgress = () => {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
    return Array.isArray(stored) ? stored.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

export const saveTwinProgress = (progress) => {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Progress still counts for this visit if localStorage is unavailable.
  }
};

// A pair is mastered once both kinds of round have been answered correctly.
export const getMasteredPairs = (progress) =>
  twinPairs.filter((pair) => ROUND_TYPES.every((type) => progress.includes(`${pair.id}:${type}`)));

export const hasMasteredAllTwins = (progress) =>
  getMasteredPairs(progress).length === twinPairs.length;

export const createTwinSession = (progress) => {
  const rounds = shuffle(twinPairs)
    .slice(0, ROUNDS_PER_SESSION)
    .map((pair) => {
      const missing = ROUND_TYPES.filter((type) => !progress.includes(`${pair.id}:${type}`));
      const flagIds = shuffle(pair.flagIds);

      return {
        pair,
        flagIds,
        targetId: shuffle(flagIds)[0],
        type: missing.length === 1 ? missing[0] : shuffle(ROUND_TYPES)[0]
      };
    });

  // Always mix the two kinds of round.
  if (rounds.every((round) => round.type === rounds[0].type)) {
    const last = rounds[rounds.length - 1];
    last.type = ROUND_TYPES.find((type) => type !== last.type);
  }

  return rounds;
};

// x and y are fractions of the flag; padX and padY make small targets easier.
export const isInsideAreas = (areas, x, y, padX = 0, padY = 0) =>
  (areas || []).some(
    ([left, top, right, bottom]) =>
      x >= left - padX && x <= right + padX && y >= top - padY && y <= bottom + padY
  );
