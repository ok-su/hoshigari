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

  draw(placed: readonly PlacedStar[], animator: Animator, now: number): void {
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
      ctx.drawImage(sprites.byColor[star.color], pos.x * s, (BOARD_HEIGHT - 1 - pos.y) * s, s, s);
    }

    // 消える星：少しとどまってから、その場でスッと薄くなって消える
    for (const pop of animator.activePops(now)) {
      const t = Math.min(1, Math.max(0, (now - pop.start) / POP_MS));
      ctx.globalAlpha = 1 - t;
      ctx.drawImage(sprites.byColor[pop.star.color], pop.pos.x * s, (BOARD_HEIGHT - 1 - pop.pos.y) * s, s, s);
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
