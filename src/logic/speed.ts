/** 速さの設定（CLAUDE.md 5 章）。せり上がり間隔（ミリ秒、仮の値） */
export type Speed = 'normal' | 'fast' | 'oni';

export const RISE_INTERVAL_MS: Readonly<Record<Speed, number>> = {
  normal: 4000,
  fast: 2500,
  oni: 1500,
};
