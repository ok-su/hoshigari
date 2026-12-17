import { describe, expect, it } from 'vitest';
import { BOARD_HEIGHT, BOARD_WIDTH } from './constants';
import { createGame, rise, tapAt, tapStar } from './game';
import { seededRng } from './random';
import { gameFromRows, rowsFromColumns, sequenceRng } from './test-helpers';

describe('createGame（普通モードの開始）', () => {
  const game = createGame(4, seededRng(1));

  it('全 8 列に下 5 段の星が並んでいる', () => {
    expect(game.columns).toHaveLength(BOARD_WIDTH);
    for (const col of game.columns) expect(col).toHaveLength(5);
  });

  it('得点 0・ゲームオーバーでない', () => {
    expect(game.score).toBe(0);
    expect(game.gameOver).toBe(false);
  });

  it('id はすべて別々で、nextId はまだ使われていない', () => {
    const ids = game.columns.flat().map((s) => s.id);
    expect(new Set(ids).size).toBe(40);
    expect(ids).not.toContain(game.nextId);
  });

  it('色は選んだ色数の範囲だけを使う', () => {
    for (const count of [3, 4, 5] as const) {
      const g = createGame(count, seededRng(count));
      for (const s of g.columns.flat()) {
        expect(s.color).toBeGreaterThanOrEqual(0);
        expect(s.color).toBeLessThan(count);
      }
    }
  });

  it('乱数が 1 に極めて近くても範囲を超えない', () => {
    const g = createGame(4, () => 0.9999999999);
    expect(g.columns.flat().every((s) => s.color === 3)).toBe(true);
  });
});

describe('tapAt（星を消す）', () => {
  it('同じ色が 3 個つながっていれば消えて、3² = 9 点', () => {
    const game = gameFromRows([
      'R.......',
      'RR......',
    ]);
    const r = tapAt(game, { x: 0, y: 0 });
    expect(r.removed).toHaveLength(3);
    expect(r.gained).toBe(9);
    expect(r.state.score).toBe(9);
    expect(r.state.columns.flat()).toHaveLength(0);
  });

  it('2 個以下なら何も起きない（同じ state が返る）', () => {
    const game = gameFromRows(['RRC.....']);
    const r = tapAt(game, { x: 0, y: 0 });
    expect(r.state).toBe(game);
    expect(r.removed).toEqual([]);
    expect(r.gained).toBe(0);
  });

  it('空のマスや盤面の外をタップしても何も起きない', () => {
    const game = gameFromRows(['RRR.....']);
    expect(tapAt(game, { x: 5, y: 0 }).state).toBe(game);
    expect(tapAt(game, { x: 0, y: 9 }).state).toBe(game);
    expect(tapAt(game, { x: -1, y: 0 }).state).toBe(game);
  });

  it('得点は操作ごとに n² を足していく（3 個 → 4 個で 25 点）', () => {
    const game = gameFromRows([
      'CCC.....',
      'RRRC....',
    ]);
    const first = tapAt(game, { x: 0, y: 0 }); // 赤 3 個
    expect(first.state.score).toBe(9);
    expect(rowsFromColumns(first.state.columns)).toEqual(['CCCC....']);
    const second = tapAt(first.state, { x: 0, y: 0 }); // 水色 4 個
    expect(second.gained).toBe(16);
    expect(second.state.score).toBe(25);
  });

  it('消えた星の上の星が落ち、空いた列は左へ詰める', () => {
    const game = gameFromRows([
      'Y.......',
      'C.C.....',
      'RRRP....',
    ]);
    const r = tapAt(game, { x: 1, y: 0 });
    expect(rowsFromColumns(r.state.columns)).toEqual([
      'Y.......',
      'CCP.....',
    ]);
  });

  it('星そのものの id は消去のあとも変わらない', () => {
    const game = gameFromRows([
      'Y.......',
      'RRR.....',
    ]);
    const yellowId = game.columns[0][1].id;
    const r = tapAt(game, { x: 2, y: 0 });
    expect(r.state.columns[0][0].id).toBe(yellowId);
  });

  it('ゲームオーバー後はタップしても何も起きない', () => {
    const game = { ...gameFromRows(['RRR.....']), gameOver: true };
    expect(tapAt(game, { x: 0, y: 0 }).state).toBe(game);
  });

  it('元の state は書き換えない', () => {
    const game = gameFromRows(['RRR.....']);
    const before = rowsFromColumns(game.columns);
    tapAt(game, { x: 0, y: 0 });
    expect(rowsFromColumns(game.columns)).toEqual(before);
    expect(game.score).toBe(0);
  });
});

describe('tapStar（id で消す）', () => {
  it('星の今の位置を探して消す', () => {
    const game = gameFromRows([
      'R.......',
      'RR......',
    ]);
    const id = game.columns[0][1].id;
    expect(tapStar(game, id).removed).toHaveLength(3);
  });

  it('もう無い id なら何も起きない', () => {
    const game = gameFromRows(['RRR.....']);
    expect(tapStar(game, 9999).state).toBe(game);
  });
});

describe('rise（せり上がり）', () => {
  it('全 8 列のいちばん下に新しい星が 1 個ずつ入り、元の星は 1 段上がる', () => {
    const game = gameFromRows([
      'R.......',
      'CY......',
    ]);
    // 色は 0,1,2,3,0,1,2,3 の順に出る
    const rng = sequenceRng([0, 0.25, 0.5, 0.75]);
    const r = rise(game, rng);
    expect(rowsFromColumns(r.state.columns)).toEqual([
      'R.......',
      'CY......',
      'CRYPCRYP',
    ]);
  });

  it('空の列（スライドで空いた右側の列）にも星が出てくる', () => {
    const game = gameFromRows(['R.......']);
    const r = rise(game, () => 0);
    expect(r.state.columns.every((c) => c.length >= 1)).toBe(true);
  });

  it('新しい星には新しい id が付き、added で分かる', () => {
    const game = gameFromRows(['R.......']);
    const r = rise(game, () => 0);
    expect(r.added).toHaveLength(8);
    const ids = r.added.map((s) => s.id);
    expect(new Set(ids).size).toBe(8);
    expect(ids).not.toContain(game.columns[0][0].id);
    expect(r.state.nextId).toBe(game.nextId + 8);
    for (let x = 0; x < BOARD_WIDTH; x++) {
      expect(r.state.columns[x][0]).toBe(r.added[x]);
    }
  });

  it('得点は変わらない', () => {
    const game = gameFromRows(['R.......'], { score: 42 });
    expect(rise(game, () => 0).state.score).toBe(42);
  });
});

describe('ゲームオーバー', () => {
  const rowsWithHeight = (h: number) =>
    Array.from({ length: h }, (_, i) => (i % 2 === 0 ? 'R' : 'C') + '.......');

  it('9 段の列があってもせり上がれる（10 段で満杯になるだけ）', () => {
    const game = gameFromRows(rowsWithHeight(BOARD_HEIGHT - 1));
    const r = rise(game, () => 0);
    expect(r.state.gameOver).toBe(false);
    expect(r.state.columns[0]).toHaveLength(BOARD_HEIGHT);
  });

  it('10 段満杯の列があるのに、さらにせり上がろうとしたらゲームオーバー', () => {
    const game = gameFromRows(rowsWithHeight(BOARD_HEIGHT));
    const r = rise(game, () => 0);
    expect(r.state.gameOver).toBe(true);
    expect(r.added).toEqual([]);
    expect(r.state.columns).toBe(game.columns);
  });

  it('ゲームオーバーのときは、入りきらなかった列と、せり上がっていたらどうなったかを返す', () => {
    const game = gameFromRows(rowsWithHeight(BOARD_HEIGHT));
    const r = rise(game, () => 0);
    expect(r.overflow?.overflowColumns).toEqual([0]);
    expect(r.overflow!.columns[0]).toHaveLength(BOARD_HEIGHT + 1);
    expect(r.overflow!.columns[1]).toHaveLength(1);
  });

  it('ゲームオーバーでなければ overflow は無い', () => {
    expect(rise(gameFromRows(['R.......']), () => 0).overflow).toBeUndefined();
  });

  it('ゲームオーバー後はせり上がらない', () => {
    const game = { ...gameFromRows(['R.......']), gameOver: true };
    expect(rise(game, () => 0).state).toBe(game);
  });

  it('満杯でも、消して 10 段未満にすればせり上がれる', () => {
    const game = gameFromRows([
      ...rowsWithHeight(BOARD_HEIGHT - 3),
      'RY......',
      'RY......',
      'RY......',
    ]);
    expect(game.columns[0]).toHaveLength(BOARD_HEIGHT);
    const after = tapAt(game, { x: 0, y: 0 }).state;
    expect(rise(after, () => 0).state.gameOver).toBe(false);
  });
});
