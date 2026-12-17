/**
 * 画面とゲームロジックをつなぐ。
 * - ロジックの状態（state）は操作・せり上がりの瞬間に確定させる
 * - 見た目の動きは Animator に任せる（動いている最中でもタップできる）
 */
import './fonts.css';
import './style.css';
import { placedStars } from './logic/board';
import { createGame, rise, tapStar } from './logic/game';
import { addRecord, recordKey } from './logic/records';
import {
  currentModeSettings,
  selectMode,
  updateModeSettings,
  type ModeSettings,
  type Settings,
} from './logic/settings';
import { riseIntervalFor, type Speed } from './logic/speed';
import type { ColorCount, GameMode, GameState, PlacedStar } from './logic/types';
import { Animator } from './render/animator';
import { STAR_PALETTE } from './render/palette';
import { BoardView } from './render/boardView';
import { createDebugStats } from './debug';
import { loadSave, writeSave } from './storage';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const canvas = $<HTMLCanvasElement>('#board');
const scoreEl = $('#score');
const bestEl = $('#best');
const controls = $('#controls');
const gameoverPanel = $('#gameover');
const goScore = $('#go-score');
const goBest = $('#go-best');
const menuPanel = $('#menu');
const pausePanel = $('#pause');
const recordsCaption = $('#records-caption');
const recordsList = $('#records-list');
const colorPreview = $('#color-preview');
const modeChip = $('#mode-chip');

const MODE_LABEL: Record<GameMode, string> = { normal: '普通モード', updown: '上下モード', accel: '加速モード' };
const SPEED_LABEL: Record<Speed, string> = { normal: '通常', fast: '高速', oni: '鬼速' };

/** 今の設定を短く表した文字（例：普通モード ★4 速さ：通常） */
function settingsParts(mode: GameMode, colors: number, speed: Speed): string[] {
  return [MODE_LABEL[mode], `★${colors}`, `速さ：${SPEED_LABEL[speed]}`];
}

function fillParts(el: HTMLElement, parts: readonly string[]): void {
  el.replaceChildren(
    ...parts.map((text) => {
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    }),
  );
}

const view = new BoardView(canvas);
const debug = createDebugStats();
const animator = new Animator();
const save = loadSave();
/** まだ遊べないモード（できあがったら外す） */
const PLAYABLE_MODES: readonly GameMode[] = ['normal', 'updown', 'accel'];
if (!PLAYABLE_MODES.includes(save.settings.mode)) save.settings = selectMode(save.settings, 'normal');

const settings = (): Settings => save.settings;
const modeSettings = (): ModeSettings => currentModeSettings(save.settings);
const colorCount = (): ColorCount => modeSettings().colorCount;
/** 次のせり上がりまでの間隔（加速モードでは、せり上がった回数に応じて短くなる） */
const riseInterval = (): number => riseIntervalFor(settings().mode, modeSettings().speed, riseCount);

/**
 * ready：スタート前／playing：プレイ中／paused：一時停止中／
 * ending：入りきらなかった様子を見せている（操作不可）／over：ゲームオーバー
 */
type Phase = 'ready' | 'playing' | 'paused' | 'ending' | 'over';
let phase: Phase = 'ready';
/** 入りきらなかった様子を見せてから、ゲームオーバー画面を出すまでの時間 */
const ENDING_MS = 500;
let endingAt = 0;
let state: GameState = createGame(colorCount(), Math.random, settings().mode);
/** 今の盤面の星と位置（state が変わるたびに作り直す） */
let placed: PlacedStar[] = [];

function setState(next: GameState): void {
  state = next;
  placed = placedStars(state.columns, state.tops);
}
let nextRiseAt = 0;
/** このゲームでせり上がった回数 */
let riseCount = 0;
/** 一時停止したときの、次のせり上がりまでの残り時間 */
let pausedRemaining = 0;
let needsDraw = true;

const currentKey = () => recordKey(settings().mode, colorCount(), modeSettings().speed);
const currentRecords = () => save.records[currentKey()] ?? [];

function updateScore(): void {
  fillParts(modeChip, settingsParts(settings().mode, colorCount(), modeSettings().speed));
  scoreEl.textContent = String(state.score);
  bestEl.textContent = String(currentRecords()[0]?.score ?? 0);
}

/** スタート前の画面：初期配置を表示し、メダルボタンを出す */
function toTitle(): void {
  phase = 'ready';
  setState(createGame(colorCount(), Math.random, settings().mode));
  animator.clear();
  animator.sync(placed, 'init', performance.now());
  gameoverPanel.hidden = true;
  menuPanel.hidden = true;
  pausePanel.hidden = true;
  setControls('title');
  updateScore();
  needsDraw = true;
}

function startGame(): void {
  if (phase === 'over') toTitle();
  phase = 'playing';
  riseCount = 0;
  menuPanel.hidden = true;
  setControls('playing');
  nextRiseAt = performance.now() + riseInterval();
}

/** 下のボタンの出し分け：スタート前はスタートと記録・設定、プレイ中は一時停止だけ */
function setControls(mode: 'title' | 'playing' | 'none'): void {
  controls.dataset.mode = mode;
}

function pauseGame(): void {
  if (phase !== 'playing') return;
  phase = 'paused';
  pausedRemaining = Math.max(0, nextRiseAt - performance.now());
  pausePanel.hidden = false;
  setControls('none');
}

function resumeGame(): void {
  if (phase !== 'paused') return;
  phase = 'playing';
  nextRiseAt = performance.now() + pausedRemaining;
  pausePanel.hidden = true;
  setControls('playing');
  needsDraw = true;
}

function endGame(): void {
  phase = 'over';
  setControls('none');
  const result = addRecord(currentRecords(), { score: state.score, date: new Date().toISOString() });
  // 0 点のゲームは記録に残さない
  if (state.score > 0) {
    save.records[currentKey()] = [...result.list];
    writeSave(save);
  }

  goScore.textContent = String(state.score);
  goBest.classList.toggle('is-new', result.isBest);
  goBest.textContent = result.isBest ? '★ NEW BEST! ★' : `BEST ${result.previousBest}`;
  gameoverPanel.hidden = false;
  updateScore();
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function renderRecords(): void {
  const { mode } = settings();
  const { colorCount: colors, speed } = modeSettings();
  fillParts(recordsCaption, settingsParts(mode, colors, speed));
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
}

/** 記録・設定画面の表示を今の設定に合わせる */
function renderMenu(): void {
  const current: Record<string, string> = {
    mode: settings().mode,
    colorCount: String(colorCount()),
    speed: modeSettings().speed,
  };
  for (const seg of document.querySelectorAll<HTMLElement>('.seg')) {
    for (const btn of seg.querySelectorAll<HTMLButtonElement>('button')) {
      btn.classList.toggle('is-selected', btn.dataset.value === current[seg.dataset.setting!]);
    }
  }
  colorPreview.replaceChildren(
    ...STAR_PALETTE.slice(0, colorCount()).map((p) => {
      const star = document.createElement('span');
      star.textContent = '★';
      star.style.color = p.fill;
      return star;
    }),
  );
  renderRecords();
}

// 記録・設定を開いている間は、下のボタンを隠す（1 画面 1 目的）
function openMenu(): void {
  renderMenu();
  menuPanel.hidden = false;
  setControls('none');
}

function closeMenu(): void {
  menuPanel.hidden = true;
  setControls('title');
}

/** 設定を 1 つ変える。スタート前の盤面と BEST 表示も作り直す */
function changeSetting(key: string, value: string): void {
  if (key === 'mode') save.settings = selectMode(settings(), value as GameMode);
  if (key === 'colorCount') save.settings = updateModeSettings(settings(), { colorCount: Number(value) as ColorCount });
  if (key === 'speed') save.settings = updateModeSettings(settings(), { speed: value as Speed });
  writeSave(save);
  const wasOpen = !menuPanel.hidden;
  toTitle();
  if (wasOpen) openMenu();
}

function doRise(now: number): void {
  const result = rise(state, Math.random);
  if (result.state.gameOver) {
    // 盤面（論理）はそのまま。「もしせり上がっていたら」の盤面（はみ出す・重なる）を一瞬見せる
    state = result.state;
    phase = 'ending';
    endingAt = now + ENDING_MS;
    setControls('none');
    if (result.overflow) {
      placed = placedStars(result.overflow.columns, result.overflow.tops);
      animator.sync(placed, 'rise', now);
    }
    return;
  }
  setState(result.state);
  animator.sync(placed, 'rise', now);
  riseCount++;
  nextRiseAt += riseInterval();
}

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (phase !== 'playing') return;
  const now = performance.now();
  const id = view.hitTest(e.clientX, e.clientY, placed, animator, now);
  if (id === undefined) return;

  const result = tapStar(state, id);
  // 2 個以下のときは何もしない
  if (result.removed.length > 0) {
    debug.tapped(e.timeStamp);
    animator.pop(result.removed, now);
    setState(result.state);
    animator.sync(placed, 'move', now);
    updateScore();
  }
  needsDraw = true;
});

$('#start-btn').addEventListener('click', startGame);
$('#menu-btn').addEventListener('click', openMenu);
$('#menu-x').addEventListener('click', closeMenu);
// パネルの外側（暗いところ）をタップしても閉じる
menuPanel.addEventListener('click', (e) => {
  if (e.target === menuPanel) closeMenu();
});
for (const seg of document.querySelectorAll<HTMLElement>('.seg')) {
  seg.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('button');
    if (!btn || btn.disabled || phase === 'playing') return;
    changeSetting(seg.dataset.setting!, btn.dataset.value!);
  });
}
$('#pause-btn').addEventListener('click', pauseGame);
$('#resume').addEventListener('click', resumeGame);
$('#quit').addEventListener('click', toTitle);
$('#retry').addEventListener('click', startGame);
$('#to-title').addEventListener('click', toTitle);

document.addEventListener('contextmenu', (e) => e.preventDefault());

// タブを切り替えたり画面を閉じたりしたら、自動で一時停止する（戻ったら「再開する」で続きから）
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});

// ---- 拡大の防止 ----
// ダブルタップでの拡大を防ぐ（CSS の touch-action に加えて、効かないブラウザ向けに JS でも止める）。
// 2 本指で広げる・縮める操作は、盤面の外ではあえて止めない（万一拡大されても元に戻せるように）。
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
let lastTouchEnd = 0;
document.addEventListener(
  'touchend',
  (e) => {
    if (e.timeStamp - lastTouchEnd < 350) e.preventDefault();
    lastTouchEnd = e.timeStamp;
  },
  { passive: false },
);

new ResizeObserver(() => {
  view.resize();
  needsDraw = true;
}).observe(canvas);

function frame(now: number): void {
  debug.frame(now);
  if (phase === 'playing' && now >= nextRiseAt) {
    // 長く止まっていても一度に何段もせり上がらないよう、1 フレーム 1 回まで
    doRise(now);
    needsDraw = true;
  }
  if (phase === 'ending' && now >= endingAt) endGame();
  if (needsDraw || animator.isAnimating(now)) {
    const t0 = performance.now();
    view.draw(placed, animator, now);
    debug.drawDone(performance.now() - t0);
    needsDraw = animator.isAnimating(now);
  }
  requestAnimationFrame(frame);
}

toTitle();
requestAnimationFrame(frame);
