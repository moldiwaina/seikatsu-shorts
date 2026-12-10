import { Composition } from 'remotion';
import { Short } from './Short';
import type { ShortProps } from './types';

export const FPS = 30;
const TAIL_SEC = 0.6;

const sample: ShortProps = {
  series: '知らなきゃ損する公的制度',
  topic: '高額療養費制度',
  category: '医療',
  sourceName: '厚生労働省',
  disclaimer: '最新の申請要件は各自治体・省庁の公式HPをご確認ください',
  credit: 'VOICEVOX:ずんだもん',
  segments: [
    { kind: 'hook', text: '入院で医療費100万円…でも払うのは【一部だけ】', speech: '', audio: null, durationSec: 3 },
    { kind: 'point', text: '1か月の医療費の自己負担に【上限額】がある', speech: '', audio: null, durationSec: 3.5 },
    { kind: 'point', text: '上限は【年齢と所得】で決まる', speech: '', audio: null, durationSec: 3 },
    { kind: 'point', text: '超えた分は【あとから払い戻し】される', speech: '', audio: null, durationSec: 3 },
    { kind: 'condition', text: '事前に【限度額適用認定証】かマイナ保険証で窓口負担を抑えられる', speech: '', audio: null, durationSec: 5 },
    { kind: 'cta', text: '保存して見返してね', speech: '', audio: null, durationSec: 2.5 },
  ],
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Short"
    component={Short}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={600}
    defaultProps={sample}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.ceil((props.segments.reduce((a, s) => a + s.durationSec, 0) + TAIL_SEC) * FPS),
    })}
  />
);
