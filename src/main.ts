/**
 * 画面とゲームロジックをつなぐ。
 * - ロジックの状態（state）は操作・せり上がりの瞬間に確定させる
 * - 見た目の動きは Animator に任せる（動いている最中でもタップできる）
 */
import { createGame, rise, tapStar } from './logic/game';
import { findGroup, positionOf } from './logic/board';
import { RISE_INTERVAL_MS } from './logic/speed';
import type { GameState } from './logic/types';
import { Animator } from './render/animator';
import { BoardView } from './render/boardView';
import './style.css';

const canvas = document.querySelector<HTMLCanvasElement>('#board')!;
const scoreEl = document.querySelector<HTMLElement>('#score')!;
const overlay = document.querySelector<HTMLElement>('#overlay')!;
const overlayTitle = document.querySelector<HTMLElement>('#overlay-title')!;
const overlaySub = document.querySelector<HTMLElement>('#overlay-sub')!;

const view = new BoardView(canvas);
const animator = new Animator();
const riseInterval = RISE_INTERVAL_MS.normal;

type Phase = 'ready' | 'playing' | 'over';
let phase: Phase = 'ready';
let state: GameState = createGame(4, Math.random);
let nextRiseAt = 0;
/** タブが隠れたときの、次のせり上がりまでの残り時間 */
let pausedRemaining: number | null = null;
let needsDraw = true;

function setScore(score: number): void {
  scoreEl.textContent = String(score);
}

function showOverlay(title: string, sub = ''): void {
  overlayTitle.textContent = title;
  overlaySub.textContent = sub;
  overlay.hidden = false;
}

function newGame(): void {
  state = createGame(4, Math.random);
  animator.clear();
  animator.sync(state.columns, 'init', performance.now());
  setScore(0);
  needsDraw = true;
}

function start(): void {
  if (phase === 'over') newGame();
  phase = 'playing';
  overlay.hidden = true;
  nextRiseAt = performance.now() + riseInterval;
}

function doRise(now: number): void {
  const result = rise(state, Math.random);
  state = result.state;
  if (state.gameOver) {
    phase = 'over';
    showOverlay('ゲームオーバー', `得点 ${state.score}\nタップでもう一度`);
    return;
  }
  animator.sync(state.columns, 'rise', now);
  nextRiseAt += riseInterval;
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (phase !== 'playing') return;
  const now = performance.now();
  const id = view.hitTest(e.clientX, e.clientY, state.columns, animator, now);
  if (id === undefined) return;

  const result = tapStar(state, id);
  if (result.removed.length === 0) {
    // 2 個以下：そのグループを軽く揺らす
    const pos = positionOf(state.columns, id);
    if (pos) {
      const ids = findGroup(state.columns, pos).map((p) => state.columns[p.x][p.y].id);
      animator.shake(ids, now);
    }
  } else {
    animator.pop(result.removed, now);
    state = result.state;
    animator.sync(state.columns, 'move', now);
    setScore(state.score);
  }
  needsDraw = true;
});

overlay.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  start();
});

document.addEventListener('contextmenu', (e) => e.preventDefault());

// タブを切り替えたら一時停止し、戻ったら残り時間から再開する
document.addEventListener('visibilitychange', () => {
  const now = performance.now();
  if (document.hidden) {
    if (phase === 'playing') pausedRemaining = nextRiseAt - now;
  } else if (pausedRemaining !== null) {
    nextRiseAt = now + pausedRemaining;
    pausedRemaining = null;
  }
});

new ResizeObserver(() => {
  view.resize();
  needsDraw = true;
}).observe(canvas);

function frame(now: number): void {
  if (phase === 'playing' && pausedRemaining === null) {
    // 長く止まっていても一度に何段もせり上がらないよう、1 フレーム 1 回まで
    if (now >= nextRiseAt) {
      doRise(now);
      needsDraw = true;
    }
  }
  if (needsDraw || animator.isAnimating(now)) {
    view.draw(state.columns, animator, now);
    needsDraw = animator.isAnimating(now);
  }
  requestAnimationFrame(frame);
}

animator.sync(state.columns, 'init', performance.now());
requestAnimationFrame(frame);
