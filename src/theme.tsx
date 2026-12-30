import React from 'react';
import { loadFont } from '@remotion/google-fonts/NotoSansJP';

export const { fontFamily } = loadFont('normal', { weights: ['700', '900'], ignoreTooManyRequestsWarning: true });

export const C = {
  bg1: '#0f172a',
  bg2: '#1e3a8a',
  accent: '#facc15',
  danger: '#f43f5e',
  sky: '#38bdf8',
  card: 'rgba(255,255,255,0.08)',
  text: '#f8fafc',
  sub: '#cbd5e1',
  ink: '#111827',
  paper: '#fffbeb',
};

// 【】で囲まれた部分をマーカー強調
export const Emph: React.FC<{ text: string; size: number; dark?: boolean }> = ({ text, size, dark }) => {
  const parts = text.split(/(【[^】]*】)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('【') ? (
          <span
            key={i}
            style={{
              color: C.ink,
              background: dark ? 'linear-gradient(transparent 55%, #fde047 55%)' : C.accent,
              padding: dark ? 0 : `0 ${size * 0.15}px`,
              borderRadius: dark ? 0 : size * 0.15,
              boxDecorationBreak: 'clone',
              WebkitBoxDecorationBreak: 'clone',
            }}
          >
            {p.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
};

export const CheckIcon: React.FC<{ size: number; color?: string }> = ({ size, color = C.accent }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="12" fill={color} />
    <path d="M6.5 12.5l3.5 3.5 7.5-8" stroke={C.ink} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CrossIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="12" fill={C.danger} />
    <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
  </svg>
);

export const NoteIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="12" fill={C.sky} />
    <path d="M12 6v7.5M12 17.6v.1" stroke={C.ink} strokeWidth="3" fill="none" strokeLinecap="round" />
  </svg>
);
