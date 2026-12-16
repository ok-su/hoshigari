/**
 * 盤面を Canvas に描く。ロジックの状態と Animator の表示位置を見て描くだけ。
 */
import { BOARD_HEIGHT, BOARD_WIDTH } from '../logic/constants';
import type { PlacedStar } from '../logic/types';
import type { Animator } from './animator';
import { createSprites, type StarSprites } from './sprites';
import { POP_MS } from './timing';

export class BoardView {
  private readonly ctx: CanvasRenderingContext2D;
  /** 1 マスの大きさ（CSS ピクセル） */
  private cell = 0;
  private dpr = 1;
  private sprites: StarSprites | null = null;
  /** 空のマス（灰色の星）を全部描いておいた背景 */
  private background: HTMLCanvasElement | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  /** 表示サイズが変わったら呼ぶ。キャッシュを作り直す */
  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    this.cell = rect.width / BOARD_WIDTH;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.sprites = createSprites(this.cell * this.dpr);

    const bg = document.createElement('canvas');
    bg.width = this.canvas.width;
    bg.height = this.canvas.height;
    const bctx = bg.getContext('2d')!;
    const s = this.cell * this.dpr;
    for (let x = 0; x < BOARD_WIDTH; x++) {
      for (let y = 0; y < BOARD_HEIGHT; y++) {
        bctx.drawImage(this.sprites.empty, x * s, y * s, s, s);
      }
    }
    this.background = bg;
  }

  /**
   * @param danger 入りきらなかった列（ゲームオーバー直前の演出）。since から赤く光る
   */
  draw(
    placed: readonly PlacedStar[],
    animator: Animator,
    now: number,
    danger: { columns: readonly number[]; since: number } | null = null,
  ): void {
    const { ctx, sprites, background } = this;
    if (!sprites || !background) return;
    const s = this.cell * this.dpr;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(background, 0, 0);

    // 押し出されてくる星は、盤面の外にいる間は見えない
    for (const { star } of placed) {
      const pos = animator.displayPos(star.id, now);
      if (!pos) continue;
      const x = (pos.x + animator.shakeOffset(star.id, now)) * s;
      const y = (BOARD_HEIGHT - 1 - pos.y) * s;
      ctx.drawImage(sprites.byColor[star.color], x, y, s, s);
    }

    // ぶつかった列を赤く光らせる
    if (danger && now >= danger.since) {
      const pulse = 0.22 + 0.12 * Math.sin((now - danger.since) / 70);
      for (const x of danger.columns) {
        ctx.fillStyle = `rgba(255, 59, 48, ${pulse})`;
        ctx.fillRect(x * s, 0, s, this.canvas.height);
        ctx.strokeStyle = 'rgba(255, 59, 48, 0.9)';
        ctx.lineWidth = 2 * this.dpr;
        ctx.strokeRect(x * s + ctx.lineWidth / 2, ctx.lineWidth / 2, s - ctx.lineWidth, this.canvas.height - ctx.lineWidth);
      }
    }

    // はじける演出：ふくらみながら消える
    for (const pop of animator.activePops(now)) {
      const t = Math.min(1, (now - pop.start) / POP_MS);
      const scale = 1 + 0.6 * t;
      const size = s * scale;
      const cx = (pop.pos.x + 0.5) * s;
      const cy = (BOARD_HEIGHT - 0.5 - pop.pos.y) * s;
      ctx.globalAlpha = 1 - t;
      ctx.drawImage(sprites.byColor[pop.star.color], cx - size / 2, cy - size / 2, size, size);
      ctx.globalAlpha = 1;
    }
  }

  /** 画面上の点（clientX, clientY）に今表示されている星の id */
  hitTest(clientX: number, clientY: number, placed: readonly PlacedStar[], animator: Animator, now: number): number | undefined {
    const rect = this.canvas.getBoundingClientRect();
    const px = (clientX - rect.left) / this.cell;
    const py = BOARD_HEIGHT - (clientY - rect.top) / this.cell; // 下から何マス目か
    for (const { star } of placed) {
      const pos = animator.displayPos(star.id, now);
      if (!pos) continue;
      if (px >= pos.x && px < pos.x + 1 && py >= pos.y && py < pos.y + 1) return star.id;
    }
    return undefined;
  }
}
