// 紙芝居（1場面1枚・下にナレーション）1080x1350
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, Emph, fontFamily } from './theme';
import { Mascot, type Face } from './Mascot';
import { Footer, Marks } from './Footer';
import type { SlideProps } from './types';

const SCENE: Record<SlideProps['scene'], { bg: string; label: (n: number) => string; host: Face | null; guest: Face | null }> = {
  hook: { bg: '#fee2e2', label: () => 'はじまり', host: null, guest: 'worried' },
  point: { bg: '#fef9c3', label: (n) => `その${n}`, host: 'normal', guest: 'surprised' },
  condition: { bg: '#e0f2fe', label: () => '気をつけること', host: 'thinking', guest: 'thinking' },
  cta: { bg: '#dcfce7', label: () => 'おしまい', host: 'happy', guest: 'happy' },
};

export const Slide: React.FC<SlideProps> = (p) => {
  const s = SCENE[p.scene];
  return (
    <AbsoluteFill style={{ fontFamily, background: '#7c4a1e', padding: 36 }}>
      {/* 木枠の中の紙 */}
      <div style={{ flex: 1, background: C.paper, borderRadius: 18, boxShadow: 'inset 0 0 0 6px #a16207', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 36px', fontSize: 34, fontWeight: 900, color: '#78350f' }}>
          <div>{p.category === '豆知識' ? '豆知識の' : ''}紙芝居「{p.topic}」</div>
          <div>{p.page}/{p.total}</div>
        </div>
        {/* 絵の部分 */}
        <div style={{ margin: '0 36px', height: 700, borderRadius: 24, background: s.bg, border: '5px solid #78350f', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 30, left: 36, fontSize: 40, fontWeight: 900, background: '#78350f', color: C.paper, borderRadius: 999, padding: '6px 28px' }}>
            {s.label(p.pointNo)}
          </div>
          <div style={{ position: 'absolute', top: 38, right: 30 }}><Marks marks={p.marks} size={28} /></div>
          <div style={{ position: 'absolute', top: 120, left: 50, right: 50, textAlign: 'center', fontSize: 66, fontWeight: 900, color: C.ink, lineHeight: 1.45 }}>
            <Emph text={p.text} size={66} dark />
          </div>
          <div style={{ position: 'absolute', bottom: 10, left: 0, right: 0, display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end' }}>
            {s.guest && <Mascot who="guest" face={s.guest} size={240} />}
            {s.host && <Mascot who="host" face={s.host} size={260} flip />}
          </div>
        </div>
        {/* ナレーション */}
        <div style={{ flex: 1, margin: '28px 36px 0', fontSize: 40, fontWeight: 700, color: '#451a03', lineHeight: 1.6 }}>{p.narration}</div>
        <div style={{ padding: '0 36px 22px' }}>
          <Footer disclaimer={p.disclaimer} sourceName={p.sourceName} color="#92400e" size={22} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
