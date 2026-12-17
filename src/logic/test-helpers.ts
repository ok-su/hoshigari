/**
 * テスト専用の道具。盤面を文字の絵で書けるようにする。
 *
 *   大文字＝下側の星、小文字＝上側の星（上下モード用）、.＝空
 *   C/c:水色 R/r:赤 Y/y:黄 P/p:ピンク G/g:黄緑 V/v:紫
 *
 * 配列の先頭が「上の段」、最後が「いちばん下の段」。
 * 10 段より少なければ、足りない分は上に空の段があるとみなす。
 * 例：
 *   ['R.......',
 *    'RCC.....']   ← いちばん下
 */
import { BOARD_HEIGHT, BOARD_WIDTH } from './constants';
import type { Column, ColorCount, GameState, Rng, Star } from './types';

const LETTERS = 'CRYPGV';

function padRows(rows: readonly string[]): string[] {
  if (rows.length > BOARD_HEIGHT) throw new Error('段が多すぎます');
  return [...Array.from({ length: BOARD_HEIGHT - rows.length }, () => '.'.repeat(BOARD_WIDTH)), ...rows];
}

/** 盤面の絵から、下側の列と上側の列を作る（id は下側 → 上側の順に 1 から） */
export function boardFromRows(rows: readonly string[]): { columns: Star[][]; tops: Star[][] } {
  const grid = padRows(rows); // grid[0] がいちばん上の段
  const cell = (x: number, y: number) => grid[BOARD_HEIGHT - 1 - y][x] ?? '.';
  const columns: Star[][] = Array.from({ length: BOARD_WIDTH }, () => []);
  const tops: Star[][] = Array.from({ length: BOARD_WIDTH }, () => []);
  let id = 1;

  for (let x = 0; x < BOARD_WIDTH; x++) {
    // 下側：下から大文字が途切れずに続く
    let y = 0;
    while (y < BOARD_HEIGHT && /[A-Z]/.test(cell(x, y))) {
      columns[x].push({ id: id++, color: colorOf(cell(x, y)) });
      y++;
    }
    // 上側：上から小文字が途切れずに続く
    let t = BOARD_HEIGHT - 1;
    while (t >= y && /[a-z]/.test(cell(x, t))) t--;
    // 間は空でなければならない
    for (let m = y; m <= t; m++) {
      if (cell(x, m) !== '.') throw new Error(`列 ${x} の ${m} 段目の星が宙に浮いています`);
    }
  }
  for (let x = 0; x < BOARD_WIDTH; x++) {
    for (let j = 0; j < BOARD_HEIGHT; j++) {
      const ch = cell(x, BOARD_HEIGHT - 1 - j);
      if (!/[a-z]/.test(ch)) break;
      tops[x].push({ id: id++, color: colorOf(ch) });
    }
  }
  return { columns, tops };
}

function colorOf(ch: string): number {
  const color = LETTERS.indexOf(ch.toUpperCase());
  if (color < 0) throw new Error(`知らない文字: ${ch}`);
  return color;
}

/** 下側だけの盤面の絵から列を作る */
export function columnsFromRows(rows: readonly string[]): Star[][] {
  return boardFromRows(rows).columns;
}

/** 盤面を文字の絵に戻す（星のある最上段から下まで。上側の星があるときは 10 段全部） */
export function rowsFromColumns(columns: readonly Column[], tops: readonly Column[] = []): string[] {
  const hasTop = tops.some((c) => c.length > 0);
  const height = hasTop ? BOARD_HEIGHT : Math.max(0, ...columns.map((c) => c.length));
  const rows: string[] = [];
  for (let y = height - 1; y >= 0; y--) {
    let line = '';
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const bottom = columns[x]?.[y];
      const top = tops[x]?.[BOARD_HEIGHT - 1 - y];
      if (bottom && top) line += '!'; // 重なっている（あってはならない）
      else if (bottom) line += LETTERS[bottom.color];
      else if (top) line += LETTERS[top.color].toLowerCase();
      else line += '.';
    }
    rows.push(line);
  }
  return rows;
}

/** GameState の盤面を絵にする */
export function rowsOf(state: GameState): string[] {
  return state.twoSided ? rowsFromColumns(state.columns, state.tops) : rowsFromColumns(state.columns);
}

export function gameFromRows(
  rows: readonly string[],
  options: { colorCount?: ColorCount; score?: number; twoSided?: boolean; nextRiseTop?: boolean } = {},
): GameState {
  const { columns, tops } = boardFromRows(rows);
  const count = [...columns, ...tops].reduce((n, c) => n + c.length, 0);
  const twoSided = options.twoSided ?? tops.some((c) => c.length > 0);
  return {
    columns,
    tops,
    twoSided,
    nextRiseTop: options.nextRiseTop ?? false,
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
