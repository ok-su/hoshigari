import type { Rng } from './types';

/**
 * 種（seed）を決めると毎回同じ並びになる乱数。テストや再現用。
 * 本番では Math.random をそのまま使えばよい。
 */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 0 〜 count-1 のどれかを等しい確率で選ぶ */
export function randomInt(rng: Rng, count: number): number {
  return Math.min(count - 1, Math.floor(rng() * count));
}
