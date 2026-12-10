export type SegmentKind = 'hook' | 'point' | 'condition' | 'cta';

export type Segment = {
  kind: SegmentKind;
  text: string; // 表示用（【】で強調）
  speech: string; // 読み上げ用
  audio: string | null; // public/ からの相対パス
  durationSec: number;
};

export type ShortProps = {
  series: string;
  topic: string;
  category: string;
  sourceName: string;
  disclaimer: string;
  credit: string; // 例: VOICEVOX:ずんだもん
  segments: Segment[];
};
