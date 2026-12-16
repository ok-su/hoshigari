import { describe, expect, it } from 'vitest';
import { rise, tapAt } from '../logic/game';
import { gameFromRows } from '../logic/test-helpers';
import { Animator } from './animator';
import { MOVE_DELAY_MS, MOVE_MS, RISE_MS } from './timing';

describe('Animator', () => {
  it('init ではその場に置かれ、動いていない', () => {
    const game = gameFromRows(['R.......']);
    const a = new Animator();
    a.sync(game.columns, 'init', 0);
    expect(a.displayPos(game.columns[0][0].id, 0)).toEqual({ x: 0, y: 0 });
    expect(a.isAnimating(0)).toBe(false);
  });

  it('せり上がりでは、新しい星が盤面の下から押し出され、元の星は 1 段上がる', () => {
    const game = gameFromRows(['R.......']);
    const a = new Animator();
    a.sync(game.columns, 'init', 0);
    const { state, added } = rise(game, () => 0);
    a.sync(state.columns, 'rise', 1000);

    expect(a.displayPos(added[0].id, 1000)).toEqual({ x: 0, y: -1 });
    expect(a.displayPos(game.columns[0][0].id, 1000)).toEqual({ x: 0, y: 0 });
    const mid = a.displayPos(added[0].id, 1000 + RISE_MS / 2)!;
    expect(mid.y).toBeGreaterThan(-1);
    expect(mid.y).toBeLessThan(0);
    expect(a.displayPos(added[0].id, 1000 + RISE_MS)).toEqual({ x: 0, y: 0 });
    expect(a.isAnimating(1000 + RISE_MS)).toBe(false);
  });

  it('消去のあとは「ため」のあとに落ちる', () => {
    const game = gameFromRows([
      'Y.......',
      'RRR.....',
    ]);
    const a = new Animator();
    a.sync(game.columns, 'init', 0);
    const yellow = game.columns[0][1].id;
    const r = tapAt(game, { x: 0, y: 0 });
    a.pop(r.removed, 500);
    a.sync(r.state.columns, 'move', 500);

    expect(a.displayPos(yellow, 500 + MOVE_DELAY_MS)).toEqual({ x: 0, y: 1 });
    expect(a.displayPos(yellow, 500 + MOVE_DELAY_MS + MOVE_MS)).toEqual({ x: 0, y: 0 });
    expect(a.activePops(500)).toHaveLength(3);
    expect(a.isAnimating(500)).toBe(true);
  });

  it('動いている途中で盤面が変わったら、今見えている位置から次の位置へ動く', () => {
    const game = gameFromRows(['R.......']);
    const a = new Animator();
    a.sync(game.columns, 'init', 0);
    const first = rise(game, () => 0);
    a.sync(first.state.columns, 'rise', 0);
    const red = game.columns[0][0].id;
    const midway = a.displayPos(red, RISE_MS / 2)!;

    const second = rise(first.state, () => 0);
    a.sync(second.state.columns, 'rise', RISE_MS / 2);
    expect(a.displayPos(red, RISE_MS / 2)).toEqual(midway);
    expect(a.displayPos(red, RISE_MS / 2 + RISE_MS)).toEqual({ x: 0, y: 2 });
  });
});
