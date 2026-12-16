/**
 * テスト専用の道具。盤面を文字の絵で書けるようにする。
 *
 *   C:水色 R:赤 Y:黄 P:ピンク G:黄緑 V:紫 .:空
 *
 * 配列の先頭が「上の段」、最後が「いちばん下の段」。
 * 例：
 *   ['R.......',
 *    'RCC.....']   ← いちばん下
 */
import { BOARD_WIDTH } from './constants';
import type { Column, ColorCount, GameState, Rng, Star } from './types';

const LETTERS = 'CRYPGV';

export function columnsFromRows(rows: readonly string[]): Star[][] {
  const columns: Star[][] = Array.from({ length: BOARD_WIDTH }, () => []);
  let id = 1;
  for (let x = 0; x < BOARD_WIDTH; x++) {
    let sawEmpty = false;
    for (let r = rows.length - 1; r >= 0; r--) {
      const ch = rows[r][x] ?? '.';
      if (ch === '.') {
        sawEmpty = true;
        continue;
      }
      const color = LETTERS.indexOf(ch);
      if (color < 0) throw new Error(`知らない文字: ${ch}`);
      if (sawEmpty) throw new Error(`列 ${x} の星が宙に浮いています`);
      columns[x].push({ id: id++, color });
    }
  }
  return columns;
}

/** 盤面を文字の絵に戻す（星のある最上段から下まで） */
export function rowsFromColumns(columns: readonly Column[]): string[] {
  const height = Math.max(0, ...columns.map((c) => c.length));
  const rows: string[] = [];
  for (let y = height - 1; y >= 0; y--) {
    let line = '';
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const star = columns[x]?.[y];
      line += star ? LETTERS[star.color] : '.';
    }
    rows.push(line);
  }
  return rows;
}

export function gameFromRows(
  rows: readonly string[],
  options: { colorCount?: ColorCount; score?: number } = {},
): GameState {
  const columns = columnsFromRows(rows);
  const count = columns.reduce((n, c) => n + c.length, 0);
  return {
    columns,
    colorCount: options.colorCount ?? 4,
    score: options.score ?? 0,
    nextId: count + 1,
    gameOver: false,
  };
}

/** 決まった値を順番に返す乱数（最後まで行ったら先頭に戻る） */
export function sequenceRng(values: readonly number[]): Rng {
  let i = 0;
  return () => values[i++ % values.length];
}
