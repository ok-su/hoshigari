/** 星の色（CLAUDE.md 6 章）。番号は logic の ColorIndex と対応する */
export interface StarPalette {
  readonly name: string;
  readonly fill: string;
  readonly stroke: string;
}

export const STAR_PALETTE: readonly StarPalette[] = [
  { name: '水色', fill: '#3EC5FF', stroke: '#0A6FB8' },
  { name: '赤', fill: '#FF4040', stroke: '#A3121C' },
  { name: '黄', fill: '#FFD23F', stroke: '#B8860B' },
  { name: 'ピンク', fill: '#FF8AD0', stroke: '#C2368A' },
  { name: '黄緑', fill: '#8BE04E', stroke: '#3F8A1A' },
  { name: '紫', fill: '#8A5CFF', stroke: '#4A23B0' },
];
