import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { Segment, ShortProps } from './types';
import { Marks } from './Footer';
import { C, Emph, fontFamily } from './theme';

const Pop: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 160 } });
  return (
    <div style={{ transform: `scale(${interpolate(s, [0, 1], [0.6, 1])})`, opacity: Math.min(1, s * 1.5) }}>{children}</div>
  );
};

const HookScene: React.FC<{ seg: Segment; topic: string; badge: string }> = ({ seg, topic, badge }) => {
  const frame = useCurrentFrame();
  const shake = frame < 10 ? Math.sin(frame * 2.5) * (10 - frame) : 0;
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 70 }}>
      <Pop>
        <div style={{ background: C.danger, color: 'white', fontSize: 58, fontWeight: 900, padding: '10px 36px', borderRadius: 16, marginBottom: 50, transform: `rotate(-3deg) translateX(${shake}px)`, display: 'inline-block' }}>
          {badge}
        </div>
      </Pop>
      <Pop delay={4}>
        <div style={{ fontSize: 88, fontWeight: 900, color: C.text, lineHeight: 1.4, textAlign: 'center', textShadow: '0 6px 0 rgba(0,0,0,0.35)' }}>
          <Emph text={seg.text} size={88} />
        </div>
      </Pop>
      <Pop delay={10}>
        <div style={{ marginTop: 60, fontSize: 52, fontWeight: 700, color: C.accent }}>▶ {topic}</div>
      </Pop>
    </AbsoluteFill>
  );
};

const PointsScene: React.FC<{ points: Segment[]; active: number }> = ({ points, active }) => (
  <AbsoluteFill style={{ justifyContent: 'center', padding: '0 60px', gap: 40 }}>
    {points.slice(0, active + 1).map((p, i) => (
      <Pop key={i} delay={0}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 30,
            background: i === active ? 'rgba(250,204,21,0.14)' : C.card,
            border: `4px solid ${i === active ? C.accent : 'transparent'}`,
            borderRadius: 32,
            padding: '36px 36px',
            opacity: i === active ? 1 : 0.55,
          }}
        >
          <div style={{ flexShrink: 0, width: 110, height: 110, borderRadius: 55, background: C.accent, color: '#111827', fontSize: 70, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {i + 1}
          </div>
          <div style={{ fontSize: 64, fontWeight: 900, color: C.text, lineHeight: 1.45 }}>
            <Emph text={p.text} size={64} />
          </div>
        </div>
      </Pop>
    ))}
  </AbsoluteFill>
);

const TextScene: React.FC<{ seg: Segment; label: string; color: string }> = ({ seg, label, color }) => (
  <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 70 }}>
    <Pop>
      <div style={{ background: color, color: '#111827', fontSize: 56, fontWeight: 900, padding: '8px 36px', borderRadius: 999, marginBottom: 50, display: 'inline-block' }}>{label}</div>
    </Pop>
    <Pop delay={4}>
      <div style={{ fontSize: 76, fontWeight: 900, color: C.text, lineHeight: 1.5, textAlign: 'center' }}>
        <Emph text={seg.text} size={76} />
      </div>
    </Pop>
  </AbsoluteFill>
);

export const Short: React.FC<ShortProps> = (props) => {
  const { fps, durationInFrames } = useVideoConfig();
  const frame = useCurrentFrame();
  let cursor = 0;
  const timeline = props.segments.map((seg) => {
    const from = Math.round(cursor * fps);
    cursor += seg.durationSec;
    return { seg, from, dur: Math.round(cursor * fps) - from };
  });
  const points = props.segments.filter((s) => s.kind === 'point');
  const pointIdx = (seg: Segment) => points.indexOf(seg);
  const bgShift = interpolate(frame, [0, durationInFrames], [0, 40]);
  // BGM: 頭0.3秒でフェードイン、最後1秒でフェードアウト
  const bgmVolume = (f: number) =>
    0.8 * Math.min(1, interpolate(f, [0, fps * 0.3], [0, 1], { extrapolateRight: 'clamp' }), interpolate(f, [durationInFrames - fps, durationInFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));

  return (
    <AbsoluteFill style={{ fontFamily, background: `linear-gradient(${160 + bgShift}deg, ${C.bg1} 0%, ${C.bg2} 100%)` }}>
      {props.bgm ? <Audio src={staticFile(props.bgm)} loop volume={bgmVolume} /> : null}

      {/* 進行バー */}
      <div style={{ position: 'absolute', top: 0, left: 0, height: 14, width: `${(frame / durationInFrames) * 100}%`, background: C.accent }} />

      {/* ヘッダー */}
      <div style={{ position: 'absolute', top: 150, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: C.sub }}>{props.series}</div>
        <div style={{ fontSize: 60, fontWeight: 900, color: C.text, marginTop: 8 }}>
          {props.topic}
          <span style={{ fontSize: 36, marginLeft: 16, color: C.accent, border: `3px solid ${C.accent}`, borderRadius: 12, padding: '2px 14px', verticalAlign: 'middle' }}>{props.category}</span>
        </div>
        {props.marks && <div style={{ marginTop: 16 }}><Marks marks={props.marks} size={34} center /></div>}
      </div>

      {/* 本編（上下はSNSのUIで隠れるので中央寄せ） */}
      <div style={{ position: 'absolute', top: 330, left: 0, right: 0, height: 1150 }}>
        {timeline.map(({ seg, from, dur }, i) => (
          <Sequence key={i} from={from} durationInFrames={dur} layout="none">
            {seg.audio ? <Audio src={staticFile(seg.audio)} /> : null}
            <AbsoluteFill>
              {seg.kind === 'hook' && <HookScene seg={seg} topic={props.topic} badge={props.badge ?? '知らなきゃ損！'} />}
              {seg.kind === 'point' && <PointsScene points={points} active={pointIdx(seg)} />}
              {seg.kind === 'condition' && <TextScene seg={seg} label={props.noteLabel ?? '条件・手続き'} color="#38bdf8" />}
              {seg.kind === 'cta' && <TextScene seg={seg} label="あとで見返す用に保存" color={C.accent} />}
            </AbsoluteFill>
          </Sequence>
        ))}
      </div>

      {/* フッター: 免責・出典・クレジット（常時表示） */}
      <div style={{ position: 'absolute', bottom: 260, left: 60, right: 60, textAlign: 'center', color: C.sub, fontSize: 30, fontWeight: 700, lineHeight: 1.6 }}>
        <div>※{props.disclaimer}</div>
        <div>{[props.sourceName && `出典: ${props.sourceName}`, props.credit].filter(Boolean).join('　|　')}</div>
      </div>
    </AbsoluteFill>
  );
};
