import { describe, expect, it } from 'vitest';
import {
  currentModeSettings,
  DEFAULT_SETTINGS,
  normalizeSettings,
  selectMode,
  updateModeSettings,
} from './settings';

describe('初期設定', () => {
  it('普通モード・4 色・普通の速さ', () => {
    expect(DEFAULT_SETTINGS.mode).toBe('normal');
    expect(currentModeSettings(DEFAULT_SETTINGS)).toEqual({ colorCount: 4, speed: 'normal' });
  });
});

describe('モードごとの設定', () => {
  it('星の種類・速さは今のモードだけが変わる', () => {
    const s = updateModeSettings(DEFAULT_SETTINGS, { colorCount: 3, speed: 'oni' });
    expect(currentModeSettings(s)).toEqual({ colorCount: 3, speed: 'oni' });
    expect(s.perMode.accel).toEqual({ colorCount: 4, speed: 'normal' });
  });

  it('モードを切り替えて戻ると、そのモードで選んだ設定に戻る', () => {
    let s = updateModeSettings(DEFAULT_SETTINGS, { colorCount: 5 });
    s = selectMode(s, 'accel');
    s = updateModeSettings(s, { speed: 'fast' });
    expect(currentModeSettings(s)).toEqual({ colorCount: 4, speed: 'fast' });
    s = selectMode(s, 'normal');
    expect(currentModeSettings(s)).toEqual({ colorCount: 5, speed: 'normal' });
  });

  it('元の設定は書き換えない', () => {
    updateModeSettings(DEFAULT_SETTINGS, { colorCount: 3 });
    expect(currentModeSettings(DEFAULT_SETTINGS).colorCount).toBe(4);
  });
});

describe('normalizeSettings（保存データの読み込み）', () => {
  it('正しいデータはそのまま', () => {
    const s = selectMode(updateModeSettings(DEFAULT_SETTINGS, { speed: 'fast' }), 'updown');
    expect(normalizeSettings(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('何も無い・壊れているときは初期設定', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings('abc')).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ mode: 'hard', perMode: 3 })).toEqual(DEFAULT_SETTINGS);
  });

  it('前のバージョンの 6 色は、選べなくなったので 4 色に戻す', () => {
    const s = normalizeSettings({ mode: 'normal', perMode: { normal: { colorCount: 6, speed: 'fast' } } });
    expect(s.perMode.normal).toEqual({ colorCount: 4, speed: 'fast' });
  });

  it('おかしな値だけを初期値に置き換える', () => {
    const s = normalizeSettings({
      mode: 'accel',
      perMode: { accel: { colorCount: 7, speed: 'oni' }, normal: { colorCount: 5 } },
    });
    expect(s.mode).toBe('accel');
    expect(s.perMode.accel).toEqual({ colorCount: 4, speed: 'oni' });
    expect(s.perMode.normal).toEqual({ colorCount: 5, speed: 'normal' });
    expect(s.perMode.updown).toEqual({ colorCount: 4, speed: 'normal' });
  });
});
