/**
 * 過去の記録（CLAUDE.md 10 章）。「モード × 星の種類 × 速さ」ごとに上位 10 件。
 * ここは純粋な関数だけ。保存（localStorage）は src/storage.ts が受け持つ。
 */
import type { Speed } from './speed';
import type { ColorCount, GameMode } from './types';

export const MAX_RECORDS = 10;

export interface RecordEntry {
  readonly score: number;
  /** 遊んだ日時（ISO 形式の文字列） */
  readonly date: string;
}

export interface AddRecordResult {
  readonly list: readonly RecordEntry[];
  /** 何位に入ったか（0 = 1 位）。圏外なら -1 */
  readonly rank: number;
  /** 自己ベストを更新したか（それまでの 1 位より高い得点） */
  readonly isBest: boolean;
  /** 更新前の自己ベスト（記録が無ければ 0） */
  readonly previousBest: number;
}

export function recordKey(mode: GameMode, colorCount: ColorCount, speed: Speed): string {
  return `${mode}-${colorCount}-${speed}`;
}

/** 得点の高い順に並んだ list に entry を入れる。同点なら先に取った記録が上 */
export function addRecord(list: readonly RecordEntry[], entry: RecordEntry): AddRecordResult {
  const previousBest = list[0]?.score ?? 0;
  let index = list.findIndex((e) => e.score < entry.score);
  if (index < 0) index = list.length;
  const next = [...list.slice(0, index), entry, ...list.slice(index)].slice(0, MAX_RECORDS);
  const rank = index < MAX_RECORDS ? index : -1;
  return { list: next, rank, isBest: entry.score > previousBest, previousBest };
}
