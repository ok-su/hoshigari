/**
 * ゲームロジックで使う型。描画（DOM / Canvas）には一切依存しない。
 *
 * 座標の決まり：
 *   x = 列（0 = いちばん左 … 7 = いちばん右）
 *   y = 段（0 = いちばん下 … 9 = いちばん上）
 */

/** 星の色の番号。0:水色 1:赤 2:黄 3:ピンク 4:黄緑 */
export type ColorIndex = number;

/** 使う色の数（設定の「星の種類」） */
export type ColorCount = 3 | 4 | 5;

/** 星 1 個。id はゲーム中ずっと変わらない（アニメーションの追跡に使う） */
export interface Star {
  readonly id: number;
  readonly color: ColorIndex;
}

/**
 * 1 列分の星。下側の列は index 0 がいちばん下、上側の列は index 0 がいちばん上。
 * 星は必ず端に詰まっているので、配列で表すと隙間が生まれない。
 */
export type Column = readonly Star[];

export interface Position {
  readonly x: number;
  readonly y: number;
}

/** 盤面に置かれた星と、その論理位置 */
export interface PlacedStar {
  readonly star: Star;
  readonly x: number;
  readonly y: number;
  /** 上側の星か */
  readonly top: boolean;
}

/** 0 以上 1 未満の数を返す乱数関数（Math.random と同じ形） */
export type Rng = () => number;

export interface GameState {
  /** 下側の星。左から順に BOARD_WIDTH 本の列（各列は index 0 がいちばん下） */
  readonly columns: readonly Column[];
  /**
   * 上側の星（上下モードだけで使う）。左から順に BOARD_WIDTH 本の列。
   * 各列は index 0 がいちばん上（上から下へ伸びる）。普通・加速モードでは全部空
   */
  readonly tops: readonly Column[];
  /** 上下モードか（上側からもせり出してくる） */
  readonly twoSided: boolean;
  /** 上下モードで、次のせり上がりが上側か（下 → 上 → 下 … と交互）。普通・加速モードではいつも false */
  readonly nextRiseTop: boolean;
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
  /**
   * ゲームオーバーになったときだけ：もしせり上がっていたらどうなったか（見せるためだけの盤面）。
   * 入りきらない列では星がはみ出したり、上下の星が重なったりする
   */
  readonly overflow?: OverflowPreview;
}

export interface OverflowPreview {
  readonly columns: readonly Column[];
  readonly tops: readonly Column[];
  /** 入りきらなかった列の番号 */
  readonly overflowColumns: readonly number[];
}

/** モード：普通／上下／加速 */
export type GameMode = 'normal' | 'updown' | 'accel';
