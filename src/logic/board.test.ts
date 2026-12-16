import { describe, expect, it } from 'vitest';
import { findGroup, positionOf, removeStars, starAt } from './board';
import { columnsFromRows, rowsFromColumns } from './test-helpers';

const sortPos = (ps: { x: number; y: number }[]) =>
  [...ps].sort((a, b) => a.x - b.x || a.y - b.y);

describe('starAt / positionOf', () => {
  const cols = columnsFromRows([
    'R.......',
    'CY......',
  ]);

  it('座標から星を取り出せる（y=0 がいちばん下）', () => {
    expect(starAt(cols, { x: 0, y: 0 })?.color).toBe(0);
    expect(starAt(cols, { x: 0, y: 1 })?.color).toBe(1);
    expect(starAt(cols, { x: 1, y: 1 })).toBeUndefined();
    expect(starAt(cols, { x: -1, y: 0 })).toBeUndefined();
    expect(starAt(cols, { x: 8, y: 0 })).toBeUndefined();
  });

  it('id から今の位置が分かる', () => {
    const star = starAt(cols, { x: 0, y: 1 })!;
    expect(positionOf(cols, star.id)).toEqual({ x: 0, y: 1 });
    expect(positionOf(cols, 9999)).toBeUndefined();
  });
});

describe('findGroup', () => {
  it('上下左右でつながった同じ色をすべて集める', () => {
    const cols = columnsFromRows([
      'RR......',
      'CRR.....',
      'CCRC....',
    ]);
    expect(sortPos(findGroup(cols, { x: 1, y: 1 }))).toEqual([
      { x: 0, y: 2 },
      { x: 1, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
    ]);
  });

  it('斜めはつながっていない', () => {
    // 赤どうし・水色どうしは斜めにしか接していない
    const cols = columnsFromRows([
      'CR......',
      'RC......',
    ]);
    expect(findGroup(cols, { x: 0, y: 0 })).toEqual([{ x: 0, y: 0 }]);
    expect(findGroup(cols, { x: 1, y: 0 })).toEqual([{ x: 1, y: 0 }]);
  });

  it('空のマスを指したら空の配列', () => {
    const cols = columnsFromRows(['R.......']);
    expect(findGroup(cols, { x: 3, y: 0 })).toEqual([]);
  });
});

describe('removeStars', () => {
  it('消した星の上にある星が下へ落ちる', () => {
    const cols = columnsFromRows([
      'Y.......',
      'R.......',
      'R.......',
      'C.......',
    ]);
    const ids = new Set([cols[0][1].id, cols[0][2].id]);
    expect(rowsFromColumns(removeStars(cols, ids))).toEqual([
      'Y.......',
      'C.......',
    ]);
  });

  it('空になった列より右の列が左へ詰める', () => {
    const cols = columnsFromRows([
      '.C.Y.P..',
      'RCRYRP..',
    ]);
    const ids = new Set([cols[2][0].id]);
    expect(rowsFromColumns(removeStars(cols, ids))).toEqual([
      '.CY.P...',
      'RCYRP...',
    ]);
  });

  it('いくつも列が空になっても順番を保って詰める', () => {
    const cols = columnsFromRows(['RCRCRYYY']);
    const ids = new Set([cols[0][0].id, cols[2][0].id, cols[4][0].id]);
    expect(rowsFromColumns(removeStars(cols, ids))).toEqual(['CCYYY...']);
  });

  it('列の本数はいつも 8 本', () => {
    const cols = columnsFromRows(['RRR.....']);
    const ids = new Set(cols.flat().map((s) => s.id));
    expect(removeStars(cols, ids)).toHaveLength(8);
  });
});
