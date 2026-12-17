/**
 * アニメーションの時間（ミリ秒）。CLAUDE.md 7 章の（仮）の値。
 *
 * 星を消したあとの流れ（タップした瞬間を 0 とする）：
 *   0 〜 POP_DELAY_MS            消える星がその場で少しとどまる（ため）
 *   POP_DELAY_MS 〜 +POP_MS      スッと消える（薄くなる）
 *   FALL_DELAY_MS 〜 +MOVE_MS    上の星が落ちる
 *   SLIDE_DELAY_MS 〜 +MOVE_MS   空いた列へ横にスライドする
 */
export const RISE_MS = 150;
export const POP_DELAY_MS = 45;
export const POP_MS = 120;
export const FALL_DELAY_MS = 125;
export const MOVE_MS = 120;
export const SLIDE_DELAY_MS = FALL_DELAY_MS + MOVE_MS + 45;
