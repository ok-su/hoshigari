/**
 * 上下モード（CLAUDE.md 4.2）のテスト。
 * 盤面の絵は 10 段全部を書く。大文字＝下側の星、小文字＝上側の星。
 */
import { describe, expect, it } from 'vitest';
import { findGroup, placedStars, positionOf, starAt } from './board';
import { BOARD_HEIGHT, BOARD_WIDTH } from './constants';
import { createGame, rise, tapAt, tapStar } from './game';
import { seededRng } from './random';
import { boardFromRows, gameFromRows, rowsOf } from './test-helpers';

const sortPos = (ps: { x: number; y: number }[]) => [...ps].sort((a, b) => a.x - b.x || a.y - b.y);

describe('createGame（上下モードの開始）', () => {
  const game = createGame(4, seededRng(7), 'updown');

  it('上 3 段・下 3 段に星が並ぶ', () => {
    expect(game.twoSided).toBe(true);
    for (let x = 0; x < BOARD_WIDTH; x++) {
      expect(game.columns[x]).toHaveLength(3);
      expect(game.tops[x]).toHaveLength(3);
    }
    const rows = rowsOf(game);
    expect(rows.slice(0, 3).every((r) => /^[a-z]{8}$/.test(r))).toBe(true);
    expect(rows.slice(3, 7).every((r) => r === '........')).toBe(true);
    expect(rows.slice(7).every((r) => /^[A-Z]{8}$/.test(r))).toBe(true);
  });

  it('id はすべて別々', () => {
    const ids = placedStars(game.columns, game.tops).map((p) => p.star.id);
    expect(ids).toHaveLength(48);
    expect(new Set(ids).size).toBe(48);
    expect(ids).not.toContain(game.nextId);
  });

  it('普通・加速モードでは上側は空', () => {
    for (const mode of ['normal', 'accel'] as const) {
      const g = createGame(4, seededRng(1), mode);
      expect(g.twoSided).toBe(false);
      expect(g.tops.every((c) => c.length === 0)).toBe(true);
      expect(g.columns.every((c) => c.length === 5)).toBe(true);
    }
  });
});

describe('上側の星の位置', () => {
  const { columns, tops } = boardFromRows([
    'rc......', // y9
    'y.......', // y8
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    'P.......', // y0
  ]);

  it('上側の列の 0 番目はいちばん上の段', () => {
    expect(starAt(columns, { x: 0, y: 9 }, tops)?.color).toBe(1);
    expect(starAt(columns, { x: 0, y: 8 }, tops)?.color).toBe(2);
    expect(starAt(columns, { x: 1, y: 9 }, tops)?.color).toBe(0);
    expect(starAt(columns, { x: 0, y: 7 }, tops)).toBeUndefined();
    expect(starAt(columns, { x: 0, y: 0 }, tops)?.color).toBe(3);
  });

  it('id から上側の星の位置も分かる', () => {
    expect(positionOf(columns, tops[0][1].id, tops)).toEqual({ x: 0, y: 8 });
  });

  it('placedStars は上側の星に top: true を付ける', () => {
    const placed = placedStars(columns, tops);
    expect(placed.filter((p) => p.top)).toHaveLength(3);
    expect(placed.find((p) => p.star.id === tops[0][0].id)).toMatchObject({ x: 0, y: 9, top: true });
  });
});

describe('findGroup（上下モード）', () => {
  it('上側だけのグループ', () => {
    const { columns, tops } = boardFromRows([
      'rrc.....',
      'r.......',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'RRR.....',
    ]);
    expect(sortPos(findGroup(columns, { x: 0, y: 9 }, tops))).toEqual([
      { x: 0, y: 8 },
      { x: 0, y: 9 },
      { x: 1, y: 9 },
    ]);
  });

  it('中央でぶつかった上側と下側の星も、同じ色ならつながる（縦）', () => {
    const { columns, tops } = boardFromRows([
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'r.......',
      'r.......',
      'R.......',
      'Y.......',
      'Y.......',
    ]);
    expect(sortPos(findGroup(columns, { x: 0, y: 2 }, tops))).toEqual([
      { x: 0, y: 2 },
      { x: 0, y: 3 },
      { x: 0, y: 4 },
    ]);
  });

  it('隣の列の上側の星と下側の星も、左右に隣り合えばつながる（横）', () => {
    const { columns, tops } = boardFromRows([
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'pPP.....',
      '.YY.....',
      '.YY.....',
      '.YY.....',
      '.YY.....',
      'CYY.....',
    ]);
    expect(sortPos(findGroup(columns, { x: 1, y: 5 }, tops))).toEqual([
      { x: 0, y: 5 },
      { x: 1, y: 5 },
      { x: 2, y: 5 },
    ]);
  });

  it('色が違えばぶつかっていてもつながらない', () => {
    const { columns, tops } = boardFromRows([
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'R.......',
      'R.......',
      'R.......',
    ]);
    expect(findGroup(columns, { x: 0, y: 0 }, tops)).toHaveLength(3);
    expect(findGroup(columns, { x: 0, y: 9 }, tops)).toHaveLength(7);
  });
});

describe('tapAt（上下モードの消去と落下）', () => {
  it('上側の星を消すと、残った上側の星は上へ落ちる', () => {
    const game = gameFromRows([
      'rrrccccc',
      'yyyyyyyy',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'CCCCCCCC',
    ]);
    const r = tapAt(game, { x: 0, y: 9 });
    expect(r.removed).toHaveLength(3);
    expect(rowsOf(r.state)).toEqual([
      'yyyccccc',
      '...yyyyy',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'CCCCCCCC',
    ]);
  });

  it('上下が混ざったグループを消すと、上側は上へ・下側は下へ落ちる（縦）', () => {
    const game = gameFromRows([
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'r.......',
      'r.......',
      'R.......',
      'Y.......',
      'YPPPPPPP',
    ]);
    const r = tapAt(game, { x: 0, y: 3 });
    expect(r.removed).toHaveLength(3);
    expect(r.gained).toBe(9);
    expect(rowsOf(r.state)).toEqual([
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      '........',
      '........',
      '........',
      'Y.......',
      'YPPPPPPP',
    ]);
  });

  it('上下が混ざったグループを消すと、上側は上へ・下側は下へ落ちる（横）', () => {
    const game = gameFromRows([
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      'pPP.....',
      '.YY.....',
      '.YY.....',
      '.YY.....',
      '.YY.....',
      'CYYCCCCC',
    ]);
    const r = tapAt(game, { x: 1, y: 5 });
    expect(r.removed).toHaveLength(3);
    expect(rowsOf(r.state)).toEqual([
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      '........',
      '.YY.....',
      '.YY.....',
      '.YY.....',
      '.YY.....',
      'CYYCCCCC',
    ]);
  });

  it('上側で空になった列には、左の上側の列が右へスライドしてくる（下側はそのまま）', () => {
    const game = gameFromRows([
      'ycrpyyyy',
      '..r.....',
      '..r.....',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'CPYCPYCP',
    ]);
    const r = tapAt(game, { x: 2, y: 9 });
    expect(rowsOf(r.state)).toEqual([
      '.ycpyyyy',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'CPYCPYCP',
    ]);
  });

  it('下側で空になった列には、右の下側の列が左へスライドしてくる（上側はそのまま）', () => {
    const game = gameFromRows([
      'ycpyycpy',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '.....R..',
      '.....R..',
      'CPYCPRYC',
    ]);
    const r = tapAt(game, { x: 5, y: 0 });
    expect(rowsOf(r.state)).toEqual([
      'ycpyycpy',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'CPYCPYC.',
    ]);
  });

  it('上側と下側で空になった列が別々でも、それぞれの側でスライドする', () => {
    // 赤 3 個（下側）と赤 1 個（上側）がつながっている。消すと下側の列 0 と上側の列 0 が空になる
    const game = gameFromRows([
      'rcpyycpy',
      'r.......',
      'r.......',
      'r.......',
      'r.......',
      'r.......',
      'r.......',
      'R.......',
      'R.......',
      'RPYCPYCP',
    ]);
    const r = tapAt(game, { x: 0, y: 0 });
    expect(r.removed).toHaveLength(10);
    expect(rowsOf(r.state)).toEqual([
      '.cpyycpy',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'PYCPYCP.',
    ]);
  });

  it('下側のスライド先で上側の星とぶつかるなら、下側はスライドしない', () => {
    const game = gameFromRows([
      'yyyyyyyy',
      '.c......',
      '.c......',
      '.c......',
      '.cP.....',
      '.cP.....',
      '..P.....',
      '.RP.....',
      '.RP.....',
      'CRPCCCCC',
    ]);
    const r = tapAt(game, { x: 1, y: 0 });
    expect(r.removed).toHaveLength(3);
    expect(rowsOf(r.state)).toEqual([
      'yyyyyyyy',
      '.c......',
      '.c......',
      '.c......',
      '.cP.....',
      '.cP.....',
      '..P.....',
      '..P.....',
      '..P.....',
      'C.PCCCCC',
    ]);
  });

  it('上側のスライド先で下側の星とぶつかるなら、上側はスライドしない', () => {
    const game = gameFromRows([
      'cccccprc',
      '.....pr.',
      '.....pr.',
      '.....p..',
      '.....pC.',
      '.....pC.',
      '......C.',
      '......C.',
      '......C.',
      'YYYYYYYY',
    ]);
    const r = tapAt(game, { x: 6, y: 9 });
    expect(r.removed).toHaveLength(3);
    expect(rowsOf(r.state)).toEqual([
      'cccccp.c',
      '.....p..',
      '.....p..',
      '.....p..',
      '.....pC.',
      '.....pC.',
      '......C.',
      '......C.',
      '......C.',
      'YYYYYYYY',
    ]);
  });

  it('下側はぶつかってスライドしなくても、上側はぶつからなければスライドする', () => {
    // まず赤（下側の列 1）を消す → 下側の列 1 が空くが、ぶつかるので下側はスライドしない
    // 次に黄緑（上側の列 4・5）を消す → 上側は右へスライドする（下側の列 1 は空いたまま）
    const game = gameFromRows([
      'yyyyggyy',
      '.c..g...',
      '.c......',
      '.c......',
      '.cP.....',
      '.cP.....',
      '..P.....',
      '.RP.....',
      '.RP.....',
      'CRPCCCCC',
    ]);
    const afterRed = tapAt(game, { x: 1, y: 0 }).state;
    const r = tapAt(afterRed, { x: 4, y: 9 });
    expect(r.removed).toHaveLength(3);
    expect(rowsOf(r.state)).toEqual([
      '..yyyyyy',
      '...c....',
      '...c....',
      '...c....',
      '..Pc....',
      '..Pc....',
      '..P.....',
      '..P.....',
      '..P.....',
      'C.PCCCCC',
    ]);
  });

  it('タップした星の id で消せる（上側の星でも）', () => {
    const game = gameFromRows([
      'rrrccccc',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'CCCCCCCC',
    ]);
    expect(tapStar(game, game.tops[1][0].id).removed).toHaveLength(3);
  });
});

describe('rise（上下モードのせり上がり）', () => {
  const base = [
    'r.......',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    '........',
    'Y.......',
  ];

  it('下 → 上 → 下 … と、1 回ずつ交互に増える（空の列にも）', () => {
    const game = gameFromRows(base);
    const first = rise(game, () => 0);
    expect(first.added).toHaveLength(8);
    expect(rowsOf(first.state)).toEqual([
      'r.......',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'Y.......',
      'CCCCCCCC',
    ]);

    const second = rise(first.state, () => 0);
    expect(second.added).toHaveLength(8);
    expect(second.state.nextId).toBe(game.nextId + 16);
    expect(rowsOf(second.state)).toEqual([
      'cccccccc',
      'r.......',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      'Y.......',
      'CCCCCCCC',
    ]);

    const third = rise(second.state, () => 0);
    expect(third.state.columns[1]).toHaveLength(2);
    expect(third.state.tops[1]).toHaveLength(1);
  });

  it('次に増えるのが上側なら、上側だけが増える', () => {
    const game = gameFromRows(base, { nextRiseTop: true });
    const r = rise(game, () => 0);
    expect(r.state.columns.map((c) => c.length)).toEqual(game.columns.map((c) => c.length));
    expect(r.state.tops.every((c) => c.length >= 1)).toBe(true);
    expect(r.state.nextRiseTop).toBe(false);
  });

  it('合計 9 段の列があってもせり上がれる（10 段になって中央でぶつかる）', () => {
    const game = gameFromRows([
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      '........',
      'R.......',
      'R.......',
      'R.......',
      'RPPPPPPP',
    ]);
    const r = rise(game, () => 0);
    expect(r.state.gameOver).toBe(false);
    expect(r.state.columns[0].length + r.state.tops[0].length).toBe(BOARD_HEIGHT);
  });

  it('中央でぶつかっている（合計 10 段の）列があるときに、どちらかが増えようとしたらゲームオーバー', () => {
    const rows = [
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'R.......',
      'R.......',
      'R.......',
      'R.......',
      'RPPPPPPP',
    ];
    expect(rise(gameFromRows(rows), () => 0).state.gameOver).toBe(true);
    expect(rise(gameFromRows(rows, { nextRiseTop: true }), () => 0).state.gameOver).toBe(true);
  });

  it('ゲームオーバーのときは、せり上がっていたらどうなったか（ぶつかった様子）を返す', () => {
    const game = gameFromRows([
      'cyyyyyyy',
      'c.......',
      'c.......',
      'c.......',
      'c.......',
      'R.......',
      'R.......',
      'R.......',
      'R.......',
      'RPPPPPPP',
    ]);
    const r = rise(game, () => 0);
    expect(r.state.columns).toBe(game.columns);
    expect(r.overflow?.overflowColumns).toEqual([0]);
    // 列 0 は下 6 段＋上 5 段で 11 個になり、1 マス重なる
    expect(r.overflow!.columns[0]).toHaveLength(6);
    expect(r.overflow!.tops[0]).toHaveLength(5);
    expect(r.overflow!.columns[1]).toHaveLength(2);
    expect(r.overflow!.tops[1]).toHaveLength(1);
  });

  it('普通モードでは上側は増えない', () => {
    const game = createGame(4, seededRng(3), 'normal');
    let s = game;
    for (let i = 0; i < 3; i++) {
      const r = rise(s, () => 0);
      expect(r.added).toHaveLength(8);
      s = r.state;
    }
    expect(s.tops.every((c) => c.length === 0)).toBe(true);
    expect(s.columns.every((c) => c.length === 8)).toBe(true);
  });
});
