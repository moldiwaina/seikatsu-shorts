// 画像投稿（Instagram/Threads/Xのカルーセル）1080x1350
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, CheckIcon, CrossIcon, Emph, NoteIcon, fontFamily } from './theme';
import { Mascot } from './Mascot';
import { Footer, Marks } from './Footer';
import type { CardProps } from './types';

const Bg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ fontFamily, background: `linear-gradient(165deg, ${C.bg1} 0%, ${C.bg2} 100%)`, padding: 70, color: C.text }}>
    {children}
  </AbsoluteFill>
);

const Header: React.FC<CardProps> = (p) => (
  <>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 34, fontWeight: 700, color: C.sub }}>
    <div>
      {p.series}
      <span style={{ marginLeft: 14, color: C.accent, border: `3px solid ${C.accent}`, borderRadius: 10, padding: '0 12px' }}>{p.category}</span>
    </div>
    {p.total > 1 && <div>{p.page}/{p.total}</div>}
  </div>
  {p.marks && <div style={{ marginTop: 18 }}><Marks marks={p.marks} /></div>}
  </>
);

// 「対象外」にチェック印が付くと誤解しやすいので印を分ける。対象と対象外が混ざる文は「!」
const markOf = (t: string) => {
  const s = t.replace(/[【】]/g, '').replace(/。$/, '');
  if (!/対象外|対象にならない|(経費|所得)に(は|も)?ならない|含まない[：:]|認められない/.test(s)) return CheckIcon;
  const rest = s.replace(/対象外|対象にならない/g, '');
  return s.includes('。') || /場合|こと(も|が)|おそれ|対象|できる|経費になる/.test(rest) ? NoteIcon : CrossIcon;
};

const Items: React.FC<{ items: string[]; size: number; splitMarks?: boolean }> = ({ items, size, splitMarks }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: size * 0.7 }}>
    {items.map((t, i) => {
      const Mark = splitMarks ? markOf(t) : CheckIcon;
      return (
      <div key={i} style={{ display: 'flex', gap: 24, alignItems: 'flex-start', background: C.card, borderRadius: 24, padding: '28px 30px' }}>
        <Mark size={size * 1.1} />
        <div style={{ fontSize: size, fontWeight: 900, lineHeight: 1.45 }}>
          <Emph text={t} size={size} />
        </div>
      </div>
      );
    })}
  </div>
);

export const Card: React.FC<CardProps> = (p) => {
  if (p.mode === 'cover') {
    return (
      <Bg>
        <Header {...p} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ background: C.danger, fontSize: 52, fontWeight: 900, padding: '8px 34px', borderRadius: 14, transform: 'rotate(-3deg)', marginBottom: 44 }}>{p.badge ?? '知らなきゃ損！'}</div>
          <div style={{ fontSize: 88, fontWeight: 900, lineHeight: 1.4 }}>
            <Emph text={p.hook} size={88} />
          </div>
          <div style={{ marginTop: 40, fontSize: 56, fontWeight: 900, color: C.accent }}>{p.topic}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Mascot who="host" face="happy" size={210} />
          <div style={{ fontSize: 40, fontWeight: 900, background: C.accent, color: C.ink, borderRadius: 999, padding: '14px 36px', marginBottom: 30 }}>保存して見返してね →</div>
        </div>
      </Bg>
    );
  }
  const size = p.items.length >= 4 ? 46 : 52;
  return (
    <Bg>
      <Header {...p} />
      <div style={{ marginTop: 50, fontSize: p.mode === 'single' ? 64 : 72, fontWeight: 900, lineHeight: 1.35, borderLeft: `14px solid ${C.accent}`, paddingLeft: 28 }}>
        <Emph text={p.mode === 'single' ? p.hook : p.title} size={72} />
      </div>
      {p.mode === 'single' && <div style={{ marginTop: 16, fontSize: 44, fontWeight: 900, color: C.accent }}>{p.topic}</div>}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <Items items={p.items} size={size} splitMarks={p.splitMarks} />
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20 }}>
        <Mascot who="host" face={p.page === p.total ? 'happy' : 'normal'} size={150} />
        <div style={{ flex: 1 }}>
          <Footer disclaimer={p.disclaimer} sourceName={p.sourceName} color={C.sub} />
        </div>
      </div>
    </Bg>
  );
};
