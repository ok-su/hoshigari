/**
 * 星の「見た目の位置」を管理する。
 * 論理位置はロジック側で即座に確定し、ここでは「前の表示位置 → 新しい論理位置」を補間するだけ。
 * DOM にも Canvas にも依存しないので、テストできる。
 *
 * 座標は盤面のマス単位（x: 列、y: 下から何段目。小数もとる）。
 */
import type { PlacedStar, Position, Star } from '../logic/types';
import { FALL_DELAY_MS, MOVE_MS, POP_DELAY_MS, POP_MS, RISE_MS, SLIDE_DELAY_MS } from './timing';

/** 1 本の直線の動き */
interface Segment {
  from: Position;
  to: Position;
  /** 動き始める時刻 */
  start: number;
  duration: number;
  ease: (t: number) => number;
}

/** 星 1 個の動き。いくつかの直線を順番にたどる（縦に落ちてから横にスライド、など） */
interface Track {
  rest: Position;
  segments: Segment[];
}

export interface Pop {
  readonly star: Star;
  readonly pos: Position;
  /** 消え始める時刻 */
  readonly start: number;
}

/** どんな変化のあとに sync したか */
export type ChangeKind = 'init' | 'rise' | 'move';

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeOutQuad = (t: number) => 1 - (1 - t) ** 2;

const same = (a: Position, b: Position) => a.x === b.x && a.y === b.y;

export class Animator {
  private readonly tracks = new Map<number, Track>();
  private pops: Pop[] = [];

  /** id の星を今どこに表示するか（知らない id なら undefined） */
  displayPos(id: number, now: number): Position | undefined {
    const tr = this.tracks.get(id);
    if (!tr) return undefined;
    if (tr.segments.length === 0) return tr.rest;
    for (const seg of tr.segments) {
      if (now < seg.start) return seg.from;
      const t = (now - seg.start) / seg.duration;
      if (t < 1) {
        const k = seg.ease(t);
        return { x: seg.from.x + (seg.to.x - seg.from.x) * k, y: seg.from.y + (seg.to.y - seg.from.y) * k };
      }
    }
    return tr.rest;
  }

  /**
   * 盤面が変わったら呼ぶ。各星について、今の表示位置から新しい論理位置への移動を始める。
   * - rise：せり上がり。新しい星は盤面の外（下側の星は下、上側の星は上）から押し出される
   * - move：消去のあと。「ため」のあとに縦に落ち、さらに「ため」のあとに横へスライドする
   * - init：アニメーションなしでその場に置く
   */
  sync(placed: readonly PlacedStar[], kind: ChangeKind, now: number): void {
    const alive = new Set<number>();
    for (const { star, x, y, top } of placed) {
      alive.add(star.id);
      const to = { x, y };
      const current = this.displayPos(star.id, now);
      if (kind === 'init') {
        this.tracks.set(star.id, { rest: to, segments: [] });
        continue;
      }
      const from = current ?? { x, y: top ? y + 1 : y - 1 };
      if (same(from, to)) {
        this.tracks.set(star.id, { rest: to, segments: [] });
        continue;
      }
      const segments: Segment[] = [];
      if (kind === 'rise') {
        segments.push({ from, to, start: now, duration: RISE_MS, ease: easeOutCubic });
      } else {
        const corner = { x: from.x, y: to.y };
        if (from.y !== to.y) {
          segments.push({ from, to: corner, start: now + FALL_DELAY_MS, duration: MOVE_MS, ease: easeOutQuad });
        }
        if (from.x !== to.x) {
          segments.push({ from: corner, to, start: now + SLIDE_DELAY_MS, duration: MOVE_MS, ease: easeOutQuad });
        }
      }
      this.tracks.set(star.id, { rest: to, segments });
    }
    for (const id of this.tracks.keys()) {
      if (!alive.has(id)) this.tracks.delete(id);
    }
  }

  /** 消えた星の演出を始める（sync より前に呼ぶと、今見えている位置で消える） */
  pop(stars: readonly Star[], now: number): void {
    for (const star of stars) {
      const pos = this.displayPos(star.id, now);
      if (pos) this.pops.push({ star, pos, start: now + POP_DELAY_MS });
    }
  }

  /** 表示中の消える星（終わったものは捨てる） */
  activePops(now: number): readonly Pop[] {
    this.pops = this.pops.filter((p) => now - p.start < POP_MS);
    return this.pops;
  }

  /** 何か動いているか（動いていなければ描画を省ける） */
  isAnimating(now: number): boolean {
    if (this.pops.some((p) => now - p.start < POP_MS)) return true;
    for (const tr of this.tracks.values()) {
      const last = tr.segments[tr.segments.length - 1];
      if (last && now < last.start + last.duration) return true;
    }
    return false;
  }

  clear(): void {
    this.tracks.clear();
    this.pops = [];
  }
}
