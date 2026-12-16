/**
 * 画面とゲームロジックをつなぐ。
 * - ロジックの状態（state）は操作・せり上がりの瞬間に確定させる
 * - 見た目の動きは Animator に任せる（動いている最中でもタップできる）
 */
import './fonts.css';
import './style.css';
import { findGroup, positionOf } from './logic/board';
import { createGame, rise, tapStar } from './logic/game';
import { addRecord, recordKey } from './logic/records';
import { RISE_INTERVAL_MS, type Speed } from './logic/speed';
import type { ColorCount, GameMode, GameState } from './logic/types';
import { Animator } from './render/animator';
import { BoardView } from './render/boardView';
import { loadSave, writeSave } from './storage';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const canvas = $<HTMLCanvasElement>('#board');
const scoreEl = $('#score');
const bestEl = $('#best');
const controls = $('#controls');
const gameoverPanel = $('#gameover');
const goScore = $('#go-score');
const goBest = $('#go-best');
const recordsPanel = $('#records');
const recordsCaption = $('#records-caption');
const recordsList = $('#records-list');

// 設定画面は次のステップで作る。今は固定
const mode: GameMode = 'normal';
const colorCount: ColorCount = 4;
const speed: Speed = 'normal';
const MODE_LABEL: Record<GameMode, string> = { normal: '普通モード', updown: '上下モード', accel: '加速モード' };
const SPEED_LABEL: Record<Speed, string> = { normal: '普通', fast: '高速', oni: '鬼速' };

const view = new BoardView(canvas);
const animator = new Animator();
const save = loadSave();
const riseInterval = RISE_INTERVAL_MS[speed];

type Phase = 'ready' | 'playing' | 'over';
let phase: Phase = 'ready';
let state: GameState = createGame(colorCount, Math.random);
let nextRiseAt = 0;
/** タブが隠れたときの、次のせり上がりまでの残り時間 */
let pausedRemaining: number | null = null;
let needsDraw = true;

const currentKey = () => recordKey(mode, colorCount, speed);
const currentRecords = () => save.records[currentKey()] ?? [];

function updateScore(): void {
  scoreEl.textContent = String(state.score);
  bestEl.textContent = String(currentRecords()[0]?.score ?? 0);
}

/** スタート前の画面：初期配置を表示し、メダルボタンを出す */
function toTitle(): void {
  phase = 'ready';
  state = createGame(colorCount, Math.random);
  animator.clear();
  animator.sync(state.columns, 'init', performance.now());
  gameoverPanel.hidden = true;
  recordsPanel.hidden = true;
  controls.classList.remove('is-hidden');
  updateScore();
  needsDraw = true;
}

function startGame(): void {
  if (phase === 'over') toTitle();
  phase = 'playing';
  recordsPanel.hidden = true;
  controls.classList.add('is-hidden');
  nextRiseAt = performance.now() + riseInterval;
}

function endGame(): void {
  phase = 'over';
  const result = addRecord(currentRecords(), { score: state.score, date: new Date().toISOString() });
  // 0 点のゲームは記録に残さない
  if (state.score > 0) {
    save.records[currentKey()] = [...result.list];
    writeSave(save);
  }

  goScore.textContent = String(state.score);
  goBest.classList.toggle('is-new', result.isBest);
  goBest.textContent = result.isBest ? '★ 自己ベスト更新！ ★' : `自己ベスト ${result.previousBest}`;
  gameoverPanel.hidden = false;
  updateScore();
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function showRecords(): void {
  recordsCaption.textContent = `${MODE_LABEL[mode]}・${colorCount} 色・${SPEED_LABEL[speed]}`;
  recordsList.replaceChildren();
  const list = currentRecords();
  if (list.length === 0) {
    const li = document.createElement('li');
    li.className = 'is-empty';
    li.textContent = 'まだ記録がありません';
    recordsList.append(li);
  }
  for (const entry of list) {
    const li = document.createElement('li');
    const score = document.createElement('span');
    score.className = 'r-score';
    score.textContent = String(entry.score);
    const date = document.createElement('span');
    date.className = 'r-date';
    date.textContent = formatDate(entry.date);
    li.append(score, date);
    recordsList.append(li);
  }
  recordsPanel.hidden = false;
}

function doRise(now: number): void {
  const result = rise(state, Math.random);
  state = result.state;
  if (state.gameOver) {
    endGame();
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
    updateScore();
  }
  needsDraw = true;
});

$('#start-btn').addEventListener('click', startGame);
$('#menu-btn').addEventListener('click', showRecords);
$('#records-close').addEventListener('click', () => (recordsPanel.hidden = true));
$('#retry').addEventListener('click', startGame);
$('#to-title').addEventListener('click', toTitle);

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
  if (phase === 'playing' && pausedRemaining === null && now >= nextRiseAt) {
    // 長く止まっていても一度に何段もせり上がらないよう、1 フレーム 1 回まで
    doRise(now);
    needsDraw = true;
  }
  if (needsDraw || animator.isAnimating(now)) {
    view.draw(state.columns, animator, now);
    needsDraw = animator.isAnimating(now);
  }
  requestAnimationFrame(frame);
}

toTitle();
requestAnimationFrame(frame);
