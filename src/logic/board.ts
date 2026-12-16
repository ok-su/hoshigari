/**
 * 盤面（列の配列）を扱う純粋な関数。
 * どの関数も引数を書き換えず、必要なら新しい配列を返す。
 */
import { BOARD_HEIGHT, BOARD_WIDTH } from './constants';
import type { Column, Position, Star } from './types';

/** その座標にある星。無ければ undefined */
export function starAt(columns: readonly Column[], { x, y }: Position): Star | undefined {
  if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) return undefined;
  return columns[x]?.[y];
}

/** id の星が今どこにあるか。無ければ undefined */
export function positionOf(columns: readonly Column[], id: number): Position | undefined {
  for (let x = 0; x < columns.length; x++) {
    const y = columns[x].findIndex((s) => s.id === id);
    if (y >= 0) return { x, y };
  }
  return undefined;
}

const NEIGHBORS: readonly Position[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/**
 * start の星と同じ色で、上下左右につながっている星の位置をすべて返す（start 自身も含む）。
 * start が空のマスなら空の配列。
 */
export function findGroup(columns: readonly Column[], start: Position): Position[] {
  const first = starAt(columns, start);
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
      if (starAt(columns, q)?.color !== first.color) continue;
      visited.add(key(q));
      queue.push(q);
    }
  }
  return group;
}

/**
 * ids に含まれる星を取り除く。
 * - 各列では残った星が下へ詰まる（＝上の星が落ちる）
 * - 空になった列は取り除かれ、右の列が左へ詰める。右端には空の列を足して 8 本に保つ
 */
export function removeStars(columns: readonly Column[], ids: ReadonlySet<number>): Column[] {
  const remaining = columns
    .map((col) => col.filter((s) => !ids.has(s.id)))
    .filter((col) => col.length > 0);
  while (remaining.length < BOARD_WIDTH) remaining.push([]);
  return remaining;
}
