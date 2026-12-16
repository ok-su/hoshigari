/**
 * ゲームロジックで使う型。描画（DOM / Canvas）には一切依存しない。
 *
 * 座標の決まり：
 *   x = 列（0 = いちばん左 … 7 = いちばん右）
 *   y = 段（0 = いちばん下 … 9 = いちばん上）
 */

/** 星の色の番号。0:水色 1:赤 2:黄 3:ピンク 4:黄緑 5:紫 */
export type ColorIndex = number;

/** 使う色の数（設定の「星の種類」） */
export type ColorCount = 4 | 5 | 6;

/** 星 1 個。id はゲーム中ずっと変わらない（アニメーションの追跡に使う） */
export interface Star {
  readonly id: number;
  readonly color: ColorIndex;
}

/**
 * 1 列分の星。index 0 がいちばん下。
 * 普通モードでは星は必ず下に詰まっているので、配列で表すと隙間が生まれない。
 */
export type Column = readonly Star[];

export interface Position {
  readonly x: number;
  readonly y: number;
}

/** 0 以上 1 未満の数を返す乱数関数（Math.random と同じ形） */
export type Rng = () => number;

export interface GameState {
  /** 左から順に BOARD_WIDTH 本の列 */
  readonly columns: readonly Column[];
  readonly colorCount: ColorCount;
  readonly score: number;
  /** 次に作る星に付ける id */
  readonly nextId: number;
  readonly gameOver: boolean;
}

/** 星をタップしたときの結果 */
export interface TapResult {
  readonly state: GameState;
  /** 消えた星（消えなかったときは空） */
  readonly removed: readonly Star[];
  /** 今回の操作で増えた得点 */
  readonly gained: number;
}

/** せり上がりの結果 */
export interface RiseResult {
  readonly state: GameState;
  /** 新しく出てきた星（ゲームオーバーのときは空） */
  readonly added: readonly Star[];
}

/** モード：普通／上下／加速 */
export type GameMode = 'normal' | 'updown' | 'accel';
