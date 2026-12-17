/** 速さの設定（CLAUDE.md 5 章）と、加速モードの間隔の縮み方（4.3 章）。数値はすべて仮 */
import type { GameMode } from './types';

export type Speed = 'normal' | 'fast' | 'oni';

/** せり上がり間隔（ミリ秒）。加速モードでは開始時の間隔 */
export const RISE_INTERVAL_MS: Readonly<Record<Speed, number>> = {
  normal: 3900,
  fast: 2500,
  oni: 1500,
};

/** 加速モード：1 段せり上がるごとに間隔にかける倍率 */
export const ACCEL_FACTOR = 0.97;
/** 加速モード：間隔の下限（ミリ秒） */
export const ACCEL_MIN_MS = 600;

/**
 * すでに rises 回せり上がったあとの、次のせり上がりまでの間隔（ミリ秒）。
 * 加速モード以外はずっと同じ。
 */
export function riseIntervalFor(mode: GameMode, speed: Speed, rises: number): number {
  const base = RISE_INTERVAL_MS[speed];
  if (mode !== 'accel') return base;
  return Math.max(ACCEL_MIN_MS, base * ACCEL_FACTOR ** rises);
}
