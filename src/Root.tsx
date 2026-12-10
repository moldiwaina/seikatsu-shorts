import { Composition } from 'remotion';
import { Short } from './Short';
import { Card } from './Cards';
import { Slide } from './Kamishibai';
import { Manga } from './Manga';
import type { CardProps, Common, MangaProps, ShortProps, SlideProps } from './types';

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

const common: Common = {
  series: sample.series,
  topic: sample.topic,
  category: sample.category,
  sourceName: sample.sourceName,
  disclaimer: sample.disclaimer,
};
const card: CardProps = { ...common, mode: 'card', hook: '入院で医療費100万円…でも払うのは【一部だけ】', title: '高額療養費制度のポイント', items: ['1か月の医療費の自己負担に【上限額】がある', '上限は【年齢と所得】で決まる', '2026年8月から【年間の上限】も新設'], page: 2, total: 3 };
const slide: SlideProps = { ...common, scene: 'point', text: '上限は【年齢と所得】で決まる', narration: '次に、上限は年齢と所得で決まります。', pointNo: 2, page: 3, total: 6 };
const manga: MangaProps = {
  ...common,
  panels: [
    { lines: [{ speaker: 'guest', face: 'worried', text: '入院することに…医療費が心配' }, { speaker: 'host', face: 'happy', text: '【高額療養費制度】があるよ！' }] },
    { lines: [{ speaker: 'host', face: 'normal', text: '1か月の自己負担に【上限額】があるんだ' }, { speaker: 'guest', face: 'surprised', text: 'えっ、そうなの！？' }] },
    { lines: [{ speaker: 'host', face: 'normal', text: '上限は【年齢と所得】で決まるよ' }, { speaker: 'host', face: 'happy', text: '2026年8月から【年間の上限】も新設' }] },
    { lines: [{ speaker: 'host', face: 'thinking', text: '【マイナ保険証】で窓口負担を抑えられる' }, { speaker: 'guest', face: 'happy', text: '公式HPで確認してみる！' }] },
  ],
};

export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Card" component={Card} width={1080} height={1350} fps={30} durationInFrames={1} defaultProps={card} />
  <Composition id="Slide" component={Slide} width={1080} height={1350} fps={30} durationInFrames={1} defaultProps={slide} />
  <Composition id="Manga" component={Manga} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={manga} />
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
  </>
);
