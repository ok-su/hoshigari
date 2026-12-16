/**
 * 星の「見た目の位置」を管理する。
 * 論理位置はロジック側で即座に確定し、ここでは「前の表示位置 → 新しい論理位置」を補間するだけ。
 * DOM にも Canvas にも依存しないので、テストできる。
 *
 * 座標は盤面のマス単位（x: 列、y: 下から何段目。小数もとる）。
 */
import type { Column, Position, Star } from '../logic/types';
import { MOVE_DELAY_MS, MOVE_MS, POP_MS, RISE_MS, SHAKE_MS } from './timing';

interface Track {
  from: Position;
  to: Position;
  start: number;
  delay: number;
  duration: number;
  ease: (t: number) => number;
}

export interface Pop {
  readonly star: Star;
  readonly pos: Position;
  readonly start: number;
}

/** どんな変化のあとに sync したか */
export type ChangeKind = 'init' | 'rise' | 'move';

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeOutQuad = (t: number) => 1 - (1 - t) ** 2;
const still = (to: Position, now: number): Track => ({ from: to, to, start: now, delay: 0, duration: 0, ease: easeOutQuad });

export class Animator {
  private readonly tracks = new Map<number, Track>();
  private readonly shakes = new Map<number, number>();
  private pops: Pop[] = [];

  /** id の星を今どこに表示するか（知らない id なら undefined） */
  displayPos(id: number, now: number): Position | undefined {
    const tr = this.tracks.get(id);
    if (!tr) return undefined;
    const elapsed = now - tr.start - tr.delay;
    if (elapsed <= 0) return tr.from;
    if (elapsed >= tr.duration) return tr.to;
    const t = tr.ease(elapsed / tr.duration);
    return {
      x: tr.from.x + (tr.to.x - tr.from.x) * t,
      y: tr.from.y + (tr.to.y - tr.from.y) * t,
    };
  }

  /** 揺れの横ずれ（マス単位） */
  shakeOffset(id: number, now: number): number {
    const start = this.shakes.get(id);
    if (start === undefined) return 0;
    const t = (now - start) / SHAKE_MS;
    if (t >= 1) {
      this.shakes.delete(id);
      return 0;
    }
    return Math.sin(t * Math.PI * 6) * 0.08 * (1 - t);
  }

  /**
   * 盤面が変わったら呼ぶ。各星について、今の表示位置から新しい論理位置への移動を始める。
   * - rise：せり上がり。新しい星は盤面の下（y = -1）から押し出される
   * - move：消去のあとの落下・スライド（短い「ため」のあと移動）
   * - init：アニメーションなしでその場に置く
   */
  sync(columns: readonly Column[], kind: ChangeKind, now: number): void {
    const alive = new Set<number>();
    columns.forEach((col, x) => {
      col.forEach((star, y) => {
        alive.add(star.id);
        const to = { x, y };
        const current = this.displayPos(star.id, now);
        if (kind === 'init') {
          this.tracks.set(star.id, still(to, now));
          return;
        }
        const from = current ?? { x, y: y - 1 };
        if (from.x === to.x && from.y === to.y) {
          this.tracks.set(star.id, still(to, now));
          return;
        }
        this.tracks.set(
          star.id,
          kind === 'rise'
            ? { from, to, start: now, delay: 0, duration: RISE_MS, ease: easeOutCubic }
            : { from, to, start: now, delay: MOVE_DELAY_MS, duration: MOVE_MS, ease: easeOutQuad },
        );
      });
    });
    for (const id of this.tracks.keys()) {
      if (!alive.has(id)) this.tracks.delete(id);
    }
  }

  /** 消えた星のはじける演出を始める（sync より前に呼ぶと、今見えている位置ではじける） */
  pop(stars: readonly Star[], now: number): void {
    for (const star of stars) {
      const pos = this.displayPos(star.id, now);
      if (pos) this.pops.push({ star, pos, start: now });
    }
  }

  shake(ids: readonly number[], now: number): void {
    for (const id of ids) this.shakes.set(id, now);
  }

  /** 表示中のはじける演出（終わったものは捨てる） */
  activePops(now: number): readonly Pop[] {
    this.pops = this.pops.filter((p) => now - p.start < POP_MS);
    return this.pops;
  }

  /** 何か動いているか（動いていなければ描画を省ける） */
  isAnimating(now: number): boolean {
    if (this.pops.some((p) => now - p.start < POP_MS)) return true;
    for (const start of this.shakes.values()) if (now - start < SHAKE_MS) return true;
    for (const tr of this.tracks.values()) {
      if (tr.duration > 0 && now < tr.start + tr.delay + tr.duration) return true;
    }
    return false;
  }

  clear(): void {
    this.tracks.clear();
    this.shakes.clear();
    this.pops = [];
  }
}
