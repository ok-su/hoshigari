/**
 * 普通モードのゲーム進行（純粋な関数）。
 * 状態はすべて引数と戻り値でやりとりし、元の状態は書き換えない。
 */
import { findGroup, positionOf, removeStars, starAt } from './board';
import { BOARD_HEIGHT, BOARD_WIDTH, MIN_GROUP_SIZE, NORMAL_INITIAL_ROWS } from './constants';
import { randomInt } from './random';
import { scoreFor } from './score';
import type {
  ColorCount,
  Column,
  GameState,
  Position,
  RiseResult,
  Rng,
  Star,
  TapResult,
} from './types';

/** ゲーム開始時の状態（下 NORMAL_INITIAL_ROWS 段に星が並ぶ） */
export function createGame(colorCount: ColorCount, rng: Rng): GameState {
  let nextId = 1;
  const columns: Column[] = [];
  for (let x = 0; x < BOARD_WIDTH; x++) {
    const col: Star[] = [];
    for (let y = 0; y < NORMAL_INITIAL_ROWS; y++) {
      col.push({ id: nextId++, color: randomInt(rng, colorCount) });
    }
    columns.push(col);
  }
  return { columns, colorCount, score: 0, nextId, gameOver: false };
}

const nothing = (state: GameState): TapResult => ({ state, removed: [], gained: 0 });

/** pos の星をタップする。同じ色が MIN_GROUP_SIZE 個以上つながっていればまとめて消える */
export function tapAt(state: GameState, pos: Position): TapResult {
  if (state.gameOver) return nothing(state);

  const group = findGroup(state.columns, pos);
  if (group.length < MIN_GROUP_SIZE) return nothing(state);

  const removed = group.map((p) => starAt(state.columns, p)!);
  const gained = scoreFor(removed.length);
  return {
    state: {
      ...state,
      columns: removeStars(state.columns, new Set(removed.map((s) => s.id))),
      score: state.score + gained,
    },
    removed,
    gained,
  };
}

/** id の星をタップする（画面に見えている星の id から、その星の今の位置で消去する） */
export function tapStar(state: GameState, id: number): TapResult {
  const pos = positionOf(state.columns, id);
  return pos ? tapAt(state, pos) : nothing(state);
}

/**
 * せり上がり：全列のいちばん下に新しい星を 1 個ずつ入れる。
 * すでに満杯（BOARD_HEIGHT 段）の列があるときは、せり上がらずにゲームオーバーになる。
 */
export function rise(state: GameState, rng: Rng): RiseResult {
  if (state.gameOver) return { state, added: [] };

  if (state.columns.some((col) => col.length >= BOARD_HEIGHT)) {
    return { state: { ...state, gameOver: true }, added: [] };
  }

  let nextId = state.nextId;
  const added: Star[] = [];
  const columns = state.columns.map((col) => {
    const star: Star = { id: nextId++, color: randomInt(rng, state.colorCount) };
    added.push(star);
    return [star, ...col];
  });
  return { state: { ...state, columns, nextId }, added };
}
