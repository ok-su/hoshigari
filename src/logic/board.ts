/**
 * 盤面を扱う純粋な関数。
 * どの関数も引数を書き換えず、必要なら新しい配列を返す。
 *
 * 盤面は「下側の列（columns）」と「上側の列（tops）」の 2 つで表す。
 *   下側の列 x の i 番目の星 → 位置 (x, i)
 *   上側の列 x の j 番目の星 → 位置 (x, BOARD_HEIGHT - 1 - j)
 * 普通・加速モードでは上側はすべて空。
 */
import { BOARD_HEIGHT, BOARD_WIDTH } from './constants';
import type { Column, PlacedStar, Position } from './types';
import type { Star } from './types';

/** 上側がすべて空の盤面用 */
export const EMPTY_COLUMNS: readonly Column[] = Array.from({ length: BOARD_WIDTH }, () => []);

/** その座標にある星。無ければ undefined */
export function starAt(
  columns: readonly Column[],
  { x, y }: Position,
  tops: readonly Column[] = EMPTY_COLUMNS,
): Star | undefined {
  if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) return undefined;
  const bottom = columns[x]?.[y];
  if (bottom) return bottom;
  return tops[x]?.[BOARD_HEIGHT - 1 - y];
}

/** 盤面のすべての星と、その位置 */
export function placedStars(
  columns: readonly Column[],
  tops: readonly Column[] = EMPTY_COLUMNS,
): PlacedStar[] {
  const result: PlacedStar[] = [];
  columns.forEach((col, x) => col.forEach((star, y) => result.push({ star, x, y, top: false })));
  tops.forEach((col, x) =>
    col.forEach((star, j) => result.push({ star, x, y: BOARD_HEIGHT - 1 - j, top: true })),
  );
  return result;
}

/** id の星が今どこにあるか。無ければ undefined */
export function positionOf(
  columns: readonly Column[],
  id: number,
  tops: readonly Column[] = EMPTY_COLUMNS,
): Position | undefined {
  const found = placedStars(columns, tops).find((p) => p.star.id === id);
  return found && { x: found.x, y: found.y };
}

const NEIGHBORS: readonly Position[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/**
 * start の星と同じ色で、上下左右につながっている星の位置をすべて返す（start 自身も含む）。
 * 上側の星と下側の星も、盤面上で隣り合っていればつながっているとみなす。
 * start が空のマスなら空の配列。
 */
export function findGroup(
  columns: readonly Column[],
  start: Position,
  tops: readonly Column[] = EMPTY_COLUMNS,
): Position[] {
  const first = starAt(columns, start, tops);
  if (!first) return [];

  const key = (p: Position) => p.x * BOARD_HEIGHT + p.y;
  const visited = new Set<number>([key(start)]);
  const group: Position[] = [];
  const queue: Position[] = [start];

  while (queue.length > 0) {
    const p = queue.pop()!;
    group.push(p);
    for (const d of NEIGHBORS) {
      const q = { x: p.x + d.x, y: p.y + d.y };
      if (visited.has(key(q))) continue;
      if (starAt(columns, q, tops)?.color !== first.color) continue;
      visited.add(key(q));
      queue.push(q);
    }
  }
  return group;
}

/** 空の列を取り除いて左へ詰め、右端に空の列を足して 8 本にする */
function compactLeft(columns: readonly Column[]): Column[] {
  const remaining = columns.filter((col) => col.length > 0);
  while (remaining.length < BOARD_WIDTH) remaining.push([]);
  return remaining;
}

/** 空の列を取り除いて右へ詰め、左端に空の列を足して 8 本にする */
function compactRight(columns: readonly Column[]): Column[] {
  const remaining = columns.filter((col) => col.length > 0);
  while (remaining.length < BOARD_WIDTH) remaining.unshift([]);
  return remaining;
}

/** どの列も上下合わせて BOARD_HEIGHT 段に収まっているか */
function fits(columns: readonly Column[], tops: readonly Column[]): boolean {
  return columns.every((col, x) => col.length + (tops[x]?.length ?? 0) <= BOARD_HEIGHT);
}

/**
 * ids に含まれる星を取り除く（下側だけの盤面用）。
 * - 各列では残った星が下へ詰まる（＝上の星が落ちる）
 * - 空になった列は取り除かれ、右の列が左へ詰める。右端には空の列を足して 8 本に保つ
 */
export function removeStars(columns: readonly Column[], ids: ReadonlySet<number>): Column[] {
  return compactLeft(columns.map((col) => col.filter((s) => !ids.has(s.id))));
}

/**
 * ids に含まれる星を、上側・下側の両方から取り除く。
 * - 下側の星は下へ、上側の星は上へ落ちる（各列で端に詰まる）
 * - 下側で空になった列は左へ、上側で空になった列は右へスライドして詰める（側ごとに別々に判定）
 * - ただしスライドした先で反対側の星とぶつかる（合計が BOARD_HEIGHT を超える）なら、
 *   その側のスライドは取りやめる。先に下側を決め、次に上側を決める
 */
export function removeFromBoard(
  columns: readonly Column[],
  tops: readonly Column[],
  ids: ReadonlySet<number>,
): { columns: Column[]; tops: Column[] } {
  const bottomsLeft = columns.map((col) => col.filter((s) => !ids.has(s.id)));
  const topsLeft = tops.map((col) => col.filter((s) => !ids.has(s.id)));

  const slidBottoms = compactLeft(bottomsLeft);
  const newColumns = fits(slidBottoms, topsLeft) ? slidBottoms : bottomsLeft;

  const slidTops = compactRight(topsLeft);
  const newTops = fits(newColumns, slidTops) ? slidTops : topsLeft;

  return { columns: newColumns, tops: newTops };
}
