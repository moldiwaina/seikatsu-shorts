// 4コマ漫画 1080x1920（縦に4コマ）
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, Emph, fontFamily } from './theme';
import { Mascot } from './Mascot';
import { Footer, Marks } from './Footer';
import type { MangaLine, MangaProps } from './types';

const PANEL_BG = ['#fff1f2', '#fefce8', '#f0f9ff', '#f0fdf4'];

const Bubble: React.FC<{ line: MangaLine; size: number; tail: 'left' | 'right' }> = ({ line, size, tail }) => (
  <div style={{ position: 'relative', background: 'white', border: '5px solid #111', borderRadius: 40, padding: '16px 26px', fontSize: size, fontWeight: 900, lineHeight: 1.4, color: C.ink }}>
    <Emph text={line.text} size={size} dark />
    <div
      style={{
        position: 'absolute',
        bottom: -26,
        [tail]: 60,
        width: 0,
        height: 0,
        borderLeft: '16px solid transparent',
        borderRight: '16px solid transparent',
        borderTop: '28px solid #111',
      }}
    />
  </div>
);

const Column: React.FC<{ who: 'guest' | 'host'; lines: MangaLine[]; face: MangaLine['face']; side: 'left' | 'right'; width: string; size: number; charSize: number }> = ({ who, lines, face, side, width, size, charSize }) => (
  <div style={{ width, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: side === 'left' ? 'flex-start' : 'flex-end', padding: side === 'left' ? '24px 14px 8px 30px' : '24px 30px 8px 14px' }}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 34, alignSelf: 'stretch' }}>
      {lines.map((l, i) => <Bubble key={i} line={l} size={size} tail={side} />)}
    </div>
    <Mascot who={who} face={face} size={charSize} flip={side === 'right'} />
  </div>
);

const Panel: React.FC<{ lines: MangaLine[]; idx: number }> = ({ lines, idx }) => {
  const g = lines.filter((l) => l.speaker === 'guest');
  const h = lines.filter((l) => l.speaker === 'host');
  const faceOf = (ls: MangaLine[], d: MangaLine['face']) => ls.at(-1)?.face ?? d;
  // 最初に話すキャラを左に置く（左→右の順に読めるように）
  const first = lines[0].speaker;
  const second = first === 'guest' ? 'host' : 'guest';
  const by = { guest: g, host: h };
  const solo = by[second].length === 0;
  const long = lines.some((l) => l.text.replace(/[【】]/g, '').length > 24);
  const size = (solo && lines.length === 2) || long ? 33 : 36;
  const charSize = long ? 118 : 150;
  return (
    <div style={{ flex: 1, border: '6px solid #111', background: PANEL_BG[idx], position: 'relative', display: 'flex', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 8, left: 14, fontSize: 28, fontWeight: 900, color: '#94a3b8' }}>{idx + 1}</div>
      {solo ? (
        <>
          {/* 1人だけ話すコマ: 吹き出しを広く、キャラを右下に大きく */}
          <div style={{ width: '68%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 30, padding: '20px 10px 20px 30px' }}>
            {by[first].map((l, i) => <Bubble key={i} line={l} size={size} tail="right" />)}
          </div>
          <div style={{ width: '32%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 8 }}>
            <Mascot who={first} face={faceOf(by[first], 'normal')} size={230} flip />
          </div>
        </>
      ) : (
        <>
          <Column who={first} lines={by[first]} face={faceOf(by[first], 'normal')} side="left" width="50%" size={size} charSize={charSize} />
          <Column who={second} lines={by[second]} face={faceOf(by[second], 'normal')} side="right" width="50%" size={size} charSize={charSize} />
        </>
      )}
    </div>
  );
};

export const Manga: React.FC<MangaProps> = (p) => (
  <AbsoluteFill style={{ fontFamily, background: 'white', padding: '40px 40px 30px' }}>
    <div style={{ textAlign: 'center', marginBottom: 20 }}>
      <div style={{ fontSize: 34, fontWeight: 700, color: '#475569' }}>4コマでわかる！{p.series}</div>
      <div style={{ fontSize: 62, fontWeight: 900, color: C.ink }}>
        {p.topic}
        <span style={{ fontSize: 32, marginLeft: 14, background: C.accent, borderRadius: 10, padding: '2px 14px', verticalAlign: 'middle' }}>{p.category}</span>
      </div>
      <Marks marks={p.marks} size={28} center />
    </div>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 22 }}>
      {p.panels.map((pn, i) => <Panel key={i} lines={pn.lines} idx={i} />)}
    </div>
    <div style={{ marginTop: 16 }}>
      <Footer disclaimer={p.disclaimer} sourceName={p.sourceName} color="#475569" size={24} />
    </div>
  </AbsoluteFill>
);
