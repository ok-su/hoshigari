import { describe, expect, it } from 'vitest';
import { addRecord, MAX_RECORDS, recordKey, type RecordEntry } from './records';

const e = (score: number, date = 'd'): RecordEntry => ({ score, date });

describe('recordKey', () => {
  it('モード・色数・速さの組み合わせごとに別のキー', () => {
    expect(recordKey('normal', 4, 'normal')).toBe('normal-4-normal');
    expect(recordKey('normal', 4, 'fast')).not.toBe(recordKey('normal', 5, 'fast'));
  });
});

describe('addRecord', () => {
  it('はじめての記録は 1 位で自己ベスト', () => {
    const r = addRecord([], e(30));
    expect(r.list).toEqual([e(30)]);
    expect(r.rank).toBe(0);
    expect(r.isBest).toBe(true);
    expect(r.previousBest).toBe(0);
  });

  it('得点の高い順に並ぶ', () => {
    const r = addRecord([e(100), e(50), e(10)], e(60));
    expect(r.list.map((x) => x.score)).toEqual([100, 60, 50, 10]);
    expect(r.rank).toBe(1);
    expect(r.isBest).toBe(false);
    expect(r.previousBest).toBe(100);
  });

  it('1 位より高ければ自己ベスト更新', () => {
    const r = addRecord([e(100)], e(101));
    expect(r.isBest).toBe(true);
    expect(r.rank).toBe(0);
  });

  it('同点は先に取った記録が上で、自己ベスト更新ではない', () => {
    const r = addRecord([e(100, 'old')], e(100, 'new'));
    expect(r.list).toEqual([e(100, 'old'), e(100, 'new')]);
    expect(r.rank).toBe(1);
    expect(r.isBest).toBe(false);
  });

  it('0 点は自己ベストにならない', () => {
    expect(addRecord([], e(0)).isBest).toBe(false);
  });

  it('10 件を超えたら下から消える。圏外なら rank は -1', () => {
    const full = Array.from({ length: MAX_RECORDS }, (_, i) => e(100 - i));
    const low = addRecord(full, e(1));
    expect(low.list).toHaveLength(MAX_RECORDS);
    expect(low.rank).toBe(-1);
    expect(low.list.at(-1)!.score).toBe(91);

    const mid = addRecord(full, e(95));
    expect(mid.list).toHaveLength(MAX_RECORDS);
    expect(mid.rank).toBe(6); // 同点の 95 点より下
    expect(mid.list.at(-1)!.score).toBe(92);
  });

  it('元の配列は書き換えない', () => {
    const list = [e(10)];
    addRecord(list, e(20));
    expect(list).toEqual([e(10)]);
  });
});
