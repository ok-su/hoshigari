import { describe, expect, it } from 'vitest';
import { ACCEL_MIN_MS, riseIntervalFor } from './speed';

describe('riseIntervalFor', () => {
  it('普通モード・上下モードは何段せり上がっても速さの設定どおり', () => {
    expect(riseIntervalFor('normal', 'normal', 0)).toBe(3900);
    expect(riseIntervalFor('normal', 'fast', 50)).toBe(2500);
    expect(riseIntervalFor('updown', 'oni', 100)).toBe(1500);
  });

  it('加速モードの最初の間隔は速さの設定どおり', () => {
    expect(riseIntervalFor('accel', 'normal', 0)).toBe(3900);
    expect(riseIntervalFor('accel', 'fast', 0)).toBe(2500);
    expect(riseIntervalFor('accel', 'oni', 0)).toBe(1500);
  });

  it('加速モードは 1 段ごとに ×0.97', () => {
    expect(riseIntervalFor('accel', 'normal', 1)).toBeCloseTo(3783);
    expect(riseIntervalFor('accel', 'normal', 2)).toBeCloseTo(3669.51);
  });

  it('加速モードはだんだん短くなる', () => {
    for (let n = 0; n < 30; n++) {
      expect(riseIntervalFor('accel', 'normal', n + 1)).toBeLessThan(riseIntervalFor('accel', 'normal', n));
    }
  });

  it('加速モードでも 0.6 秒より短くはならない', () => {
    expect(riseIntervalFor('accel', 'normal', 1000)).toBe(ACCEL_MIN_MS);
    expect(riseIntervalFor('accel', 'oni', 1000)).toBe(ACCEL_MIN_MS);
  });
});
