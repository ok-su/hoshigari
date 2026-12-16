/**
 * 星の画像を色ごとに 1 回だけオフスクリーン Canvas に描いてキャッシュする。
 * 毎フレームはこの画像を drawImage するだけなので軽い。
 */
import { STAR_PALETTE } from './palette';

/** 5 つの角を持つ星の形を path に描く（中心 cx,cy・外側の半径 r） */
function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  const inner = r * 0.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** 色 hex を白（amount>0）または黒（amount<0）に寄せる */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const t = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * t);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return [canvas, canvas.getContext('2d')!];
}

/** つやのある立体的な星を 1 枚描く。size は実ピクセル（devicePixelRatio 込み） */
function drawGlossyStar(size: number, fill: string, stroke: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size);
  const c = size / 2;
  const r = size * 0.44;
  const cy = c + size * 0.03; // 星は重心が上寄りなので少し下げる

  ctx.lineJoin = 'round';

  // 縁取り（太い線で角を丸く）
  starPath(ctx, c, cy, r);
  ctx.lineWidth = size * 0.1;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // 本体：上が明るく下が暗いグラデーション
  const body = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  body.addColorStop(0, shade(fill, 0.45));
  body.addColorStop(0.45, fill);
  body.addColorStop(1, shade(fill, -0.25));
  starPath(ctx, c, cy, r);
  ctx.fillStyle = body;
  ctx.fill();

  // ハイライト：星の中だけに、左上のつや
  ctx.save();
  starPath(ctx, c, cy, r);
  ctx.clip();
  const gloss = ctx.createRadialGradient(c - r * 0.3, cy - r * 0.45, 0, c - r * 0.3, cy - r * 0.45, r * 0.7);
  gloss.addColorStop(0, 'rgba(255,255,255,0.85)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  // 内側の細い明るい線で立体感
  starPath(ctx, c, cy, r * 0.97);
  ctx.lineWidth = size * 0.015;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();

  return canvas;
}

/** 星の入っていないマスに描く、灰色の半透明の星 */
function drawEmptyStar(size: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size);
  const c = size / 2;
  ctx.lineJoin = 'round';
  starPath(ctx, c, c + size * 0.03, size * 0.4);
  ctx.fillStyle = 'rgba(120,135,150,0.16)';
  ctx.fill();
  ctx.lineWidth = size * 0.03;
  ctx.strokeStyle = 'rgba(120,135,150,0.22)';
  ctx.stroke();
  return canvas;
}

export interface StarSprites {
  /** 実ピクセルでの 1 辺 */
  readonly size: number;
  readonly byColor: readonly HTMLCanvasElement[];
  readonly empty: HTMLCanvasElement;
}

export function createSprites(size: number): StarSprites {
  const px = Math.max(1, Math.round(size));
  return {
    size: px,
    byColor: STAR_PALETTE.map((p) => drawGlossyStar(px, p.fill, p.stroke)),
    empty: drawEmptyStar(px),
  };
}
