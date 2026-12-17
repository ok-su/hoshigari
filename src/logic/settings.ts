/**
 * 設定（CLAUDE.md 9 章）。モードを 1 つ選び、星の種類と速さはモードごとに覚える。
 * 保存データが壊れていても安全に読めるよう、normalizeSettings で形をととのえる。
 */
import type { Speed } from './speed';
import type { ColorCount, GameMode } from './types';

export const GAME_MODES: readonly GameMode[] = ['normal', 'updown', 'accel'];
export const COLOR_COUNTS: readonly ColorCount[] = [3, 4, 5];
export const SPEEDS: readonly Speed[] = ['normal', 'fast', 'oni'];

export interface ModeSettings {
  readonly colorCount: ColorCount;
  readonly speed: Speed;
}

export interface Settings {
  readonly mode: GameMode;
  readonly perMode: Readonly<Record<GameMode, ModeSettings>>;
}

const DEFAULT_MODE_SETTINGS: ModeSettings = { colorCount: 4, speed: 'normal' };

export const DEFAULT_SETTINGS: Settings = {
  mode: 'normal',
  perMode: {
    normal: DEFAULT_MODE_SETTINGS,
    updown: DEFAULT_MODE_SETTINGS,
    accel: DEFAULT_MODE_SETTINGS,
  },
};

const pick = <T>(choices: readonly T[], value: unknown, fallback: T): T =>
  choices.includes(value as T) ? (value as T) : fallback;

/** 保存されていた値（中身がおかしいかもしれない）から、正しい形の設定を作る */
export function normalizeSettings(raw: unknown): Settings {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const rawPer = (typeof obj.perMode === 'object' && obj.perMode !== null ? obj.perMode : {}) as Record<
    string,
    unknown
  >;
  const perMode = {} as Record<GameMode, ModeSettings>;
  for (const mode of GAME_MODES) {
    const m = (typeof rawPer[mode] === 'object' && rawPer[mode] !== null ? rawPer[mode] : {}) as Record<
      string,
      unknown
    >;
    perMode[mode] = {
      colorCount: pick(COLOR_COUNTS, m.colorCount, DEFAULT_MODE_SETTINGS.colorCount),
      speed: pick(SPEEDS, m.speed, DEFAULT_MODE_SETTINGS.speed),
    };
  }
  return { mode: pick(GAME_MODES, obj.mode, DEFAULT_SETTINGS.mode), perMode };
}

/** 今選んでいるモードの星の種類と速さ */
export function currentModeSettings(settings: Settings): ModeSettings {
  return settings.perMode[settings.mode];
}

/** モードを切り替える（星の種類・速さはそのモードで前に選んだものに戻る） */
export function selectMode(settings: Settings, mode: GameMode): Settings {
  return { ...settings, mode };
}

/** 今のモードの星の種類・速さを変える（ほかのモードには影響しない） */
export function updateModeSettings(settings: Settings, change: Partial<ModeSettings>): Settings {
  return {
    ...settings,
    perMode: { ...settings.perMode, [settings.mode]: { ...currentModeSettings(settings), ...change } },
  };
}
