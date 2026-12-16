/**
 * localStorage への保存。使えない環境（プライベートモードなど）でも
 * ゲームが止まらないよう、読み書きはすべて try/catch で囲む。
 */
import type { RecordEntry } from './logic/records';

const STORAGE_KEY = 'hoshigari.v1';

export interface SaveData {
  records: Record<string, RecordEntry[]>;
}

function empty(): SaveData {
  return { records: {} };
}

function isEntry(v: unknown): v is RecordEntry {
  return (
    typeof v === 'object' && v !== null &&
    typeof (v as RecordEntry).score === 'number' &&
    typeof (v as RecordEntry).date === 'string'
  );
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty();
    const parsed: unknown = JSON.parse(raw);
    const data = empty();
    const records = (parsed as { records?: unknown })?.records;
    if (records && typeof records === 'object') {
      for (const [key, list] of Object.entries(records)) {
        if (Array.isArray(list)) data.records[key] = list.filter(isEntry);
      }
    }
    return data;
  } catch {
    return empty();
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 保存できなくてもゲームは続ける
  }
}
