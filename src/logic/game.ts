/**
 * ゲーム進行（純粋な関数）。普通・加速モードと上下モードの両方を扱う。
 * 状態はすべて引数と戻り値でやりとりし、元の状態は書き換えない。
 */
import { EMPTY_COLUMNS, findGroup, positionOf, removeFromBoard, starAt } from './board';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  MIN_GROUP_SIZE,
  NORMAL_INITIAL_ROWS,
  UPDOWN_INITIAL_ROWS,
} from './constants';
import { randomInt } from './random';
import { scoreFor } from './score';
import type {
  ColorCount,
  Column,
  GameMode,
  GameState,
  Position,
  RiseResult,
  Rng,
  Star,
  TapResult,
} from './types';

/**
 * ゲーム開始時の状態。
 * - 普通・加速モード：下 NORMAL_INITIAL_ROWS 段に星が並ぶ
 * - 上下モード：上・下それぞれ UPDOWN_INITIAL_ROWS 段に星が並ぶ
 */
export function createGame(colorCount: ColorCount, rng: Rng, mode: GameMode = 'normal'): GameState {
  const twoSided = mode === 'updown';
  let nextId = 1;
  const fill = (rows: number): Column[] =>
    Array.from({ length: BOARD_WIDTH }, () =>
      Array.from({ length: rows }, () => ({ id: nextId++, color: randomInt(rng, colorCount) })),
    );
  const columns = fill(twoSided ? UPDOWN_INITIAL_ROWS : NORMAL_INITIAL_ROWS);
  const tops = twoSided ? fill(UPDOWN_INITIAL_ROWS) : EMPTY_COLUMNS;
  return { columns, tops, twoSided, nextRiseTop: false, colorCount, score: 0, nextId, gameOver: false };
}

const nothing = (state: GameState): TapResult => ({ state, removed: [], gained: 0 });

/** pos の星をタップする。同じ色が MIN_GROUP_SIZE 個以上つながっていればまとめて消える */
export function tapAt(state: GameState, pos: Position): TapResult {
  if (state.gameOver) return nothing(state);

  const group = findGroup(state.columns, pos, state.tops);
  if (group.length < MIN_GROUP_SIZE) return nothing(state);

  const removed = group.map((p) => starAt(state.columns, p, state.tops)!);
  const gained = scoreFor(removed.length);
  const board = removeFromBoard(state.columns, state.tops, new Set(removed.map((s) => s.id)));
  return {
    state: { ...state, ...board, score: state.score + gained },
    removed,
    gained,
  };
}

/** id の星をタップする（画面に見えている星の id から、その星の今の位置で消去する） */
export function tapStar(state: GameState, id: number): TapResult {
  const pos = positionOf(state.columns, id, state.tops);
  return pos ? tapAt(state, pos) : nothing(state);
}

/**
 * せり上がり：全列のいちばん下に新しい星を 1 個ずつ入れる。
 * 上下モードでは、下側 → 上側 → 下側 … と 1 回ずつ交互に増える（上側は上から 1 個ずつ）。
 * 入りきらない列がある（上下合わせて BOARD_HEIGHT 段の列がある）ときは、
 * せり上がらずにゲームオーバーになる。
 */
export function rise(state: GameState, rng: Rng): RiseResult {
  if (state.gameOver) return { state, added: [] };

  const topSide = state.twoSided && state.nextRiseTop;
  const overflowColumns = state.columns
    .map((col, x) => (col.length + (state.tops[x]?.length ?? 0) + 1 > BOARD_HEIGHT ? x : -1))
    .filter((x) => x >= 0);

  let nextId = state.nextId;
  const added: Star[] = [];
  const push = (cols: readonly Column[]): Column[] =>
    cols.map((col) => {
      const star: Star = { id: nextId++, color: randomInt(rng, state.colorCount) };
      added.push(star);
      return [star, ...col];
    });
  const columns = topSide ? state.columns : push(state.columns);
  const tops = topSide ? push(state.tops) : state.tops;

  if (overflowColumns.length > 0) {
    // 盤面は変えずにゲームオーバー。せり上がった場合の盤面は「見せるため」だけに返す
    return { state: { ...state, gameOver: true }, added: [], overflow: { columns, tops, overflowColumns } };
  }
  const nextRiseTop = state.twoSided && !state.nextRiseTop;
  return { state: { ...state, columns, tops, nextId, nextRiseTop }, added };
}
