/**
 * 軽さの確認用。URL の末尾に ?debug を付けたときだけ、画面の左下に数字を出す。
 *   fps   ：1 秒あたりの描画回数（60 近ければなめらか）
 *   描画   ：1 回の盤面描画にかかった時間（平均／最大、ミリ秒）
 *   反応   ：タップしてから、消えた盤面が描かれるまでの時間（最後の 1 回、ミリ秒）
 *   長いﾌﾚｰﾑ：1 フレームが 33ms（30fps 相当）を超えた回数（カクつきの回数）
 */
export interface DebugStats {
  frame(now: number): void;
  drawDone(ms: number): void;
  tapped(eventTime: number): void;
}

const noop: DebugStats = { frame() {}, drawDone() {}, tapped() {} };

export function createDebugStats(): DebugStats {
  if (!new URLSearchParams(location.search).has('debug')) return noop;

  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:6px;bottom:6px;z-index:9;padding:4px 8px;border-radius:8px;' +
    'background:rgba(0,0,0,.65);color:#fff;font:11px/1.4 ui-monospace,monospace;pointer-events:none;white-space:pre';
  document.body.append(el);

  let frames = 0;
  let windowStart = performance.now();
  let lastFrame = 0;
  let longFrames = 0;
  let drawSum = 0;
  let drawCount = 0;
  let drawMax = 0;
  let pendingTap: number | null = null;
  let tapLatency = 0;

  return {
    frame(now) {
      frames++;
      if (lastFrame && now - lastFrame > 33) longFrames++;
      lastFrame = now;
      if (now - windowStart >= 1000) {
        const fps = Math.round((frames * 1000) / (now - windowStart));
        const avg = drawCount ? drawSum / drawCount : 0;
        el.textContent =
          `fps ${fps}  長いﾌﾚｰﾑ ${longFrames}\n` +
          `描画 ${avg.toFixed(2)} / 最大 ${drawMax.toFixed(2)} ms\n` +
          `反応 ${tapLatency.toFixed(0)} ms  dpr ${devicePixelRatio.toFixed(2)}`;
        frames = 0;
        windowStart = now;
        drawSum = drawCount = drawMax = 0;
      }
    },
    drawDone(ms) {
      drawSum += ms;
      drawCount++;
      drawMax = Math.max(drawMax, ms);
      if (pendingTap !== null) {
        tapLatency = performance.now() - pendingTap;
        pendingTap = null;
      }
    },
    tapped(eventTime) {
      pendingTap = eventTime;
    },
  };
}
