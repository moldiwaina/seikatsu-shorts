// オリジナルキャラクター（AI画像生成を使わず SVG で描画＝無料・絵柄が毎回そろう）
//  host  = 解説役「まもるん」（黄色・がま口の留め具つき）
//  guest = 相談役「ハテナちゃん」（水色・アホ毛）
import React from 'react';

export type Face = 'normal' | 'happy' | 'surprised' | 'worried' | 'thinking';
export type Who = 'host' | 'guest';

const BODY: Record<Who, { fill: string; stroke: string }> = {
  host: { fill: '#fcd34d', stroke: '#b45309' },
  guest: { fill: '#7dd3fc', stroke: '#0369a1' },
};

const Eyes: React.FC<{ face: Face }> = ({ face }) => {
  const ink = '#1f2937';
  switch (face) {
    case 'happy':
      return (
        <g stroke={ink} strokeWidth="7" fill="none" strokeLinecap="round">
          <path d="M62 98 q12 -16 24 0" />
          <path d="M114 98 q12 -16 24 0" />
        </g>
      );
    case 'surprised':
      return (
        <g>
          <circle cx="74" cy="96" r="14" fill="white" stroke={ink} strokeWidth="5" />
          <circle cx="126" cy="96" r="14" fill="white" stroke={ink} strokeWidth="5" />
          <circle cx="74" cy="96" r="6" fill={ink} />
          <circle cx="126" cy="96" r="6" fill={ink} />
        </g>
      );
    case 'thinking':
      return (
        <g fill={ink}>
          <circle cx="80" cy="96" r="8" />
          <circle cx="132" cy="96" r="8" />
          <path d="M66 76 l24 -4" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M118 70 l26 6" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'worried':
      return (
        <g fill={ink}>
          <circle cx="74" cy="100" r="8" />
          <circle cx="126" cy="100" r="8" />
          <path d="M60 80 l26 -8" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M140 80 l-26 -8" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g fill="#1f2937">
          <circle cx="74" cy="96" r="9" />
          <circle cx="126" cy="96" r="9" />
          <circle cx="77" cy="93" r="3" fill="white" />
          <circle cx="129" cy="93" r="3" fill="white" />
        </g>
      );
  }
};

const Mouth: React.FC<{ face: Face }> = ({ face }) => {
  const ink = '#1f2937';
  switch (face) {
    case 'happy':
      return <path d="M82 120 q18 26 36 0 z" fill="#ef4444" stroke={ink} strokeWidth="5" strokeLinejoin="round" />;
    case 'surprised':
      return <ellipse cx="100" cy="132" rx="11" ry="14" fill="#7f1d1d" stroke={ink} strokeWidth="5" />;
    case 'worried':
      return <path d="M84 134 q8 -8 16 0 q8 8 16 0" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round" />;
    case 'thinking':
      return <path d="M90 130 h22" stroke={ink} strokeWidth="5" strokeLinecap="round" />;
    default:
      return <path d="M86 122 q14 14 28 0" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round" />;
  }
};

export const Mascot: React.FC<{ who: Who; face: Face; size: number; flip?: boolean }> = ({ who, face, size, flip }) => {
  const b = BODY[who];
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ transform: flip ? 'scaleX(-1)' : undefined, overflow: 'visible' }}>
      {/* 影 */}
      <ellipse cx="100" cy="192" rx="62" ry="8" fill="rgba(0,0,0,0.18)" />
      {/* 頭の飾り */}
      {who === 'host' ? (
        <g stroke={b.stroke} strokeWidth="5" fill="#fbbf24">
          <path d="M84 30 v-12" />
          <path d="M116 30 v-12" />
          <circle cx="84" cy="14" r="9" />
          <circle cx="116" cy="14" r="9" />
        </g>
      ) : (
        <path d="M100 26 q-4 -22 18 -22 q16 2 8 18" stroke={b.stroke} strokeWidth="6" fill="none" strokeLinecap="round" />
      )}
      {/* 体 */}
      <path d="M100 26 C 160 26 184 80 182 128 C 180 176 150 188 100 188 C 50 188 20 176 18 128 C 16 80 40 26 100 26 Z" fill={b.fill} stroke={b.stroke} strokeWidth="6" />
      {/* ほっぺ */}
      <ellipse cx="52" cy="122" rx="13" ry="8" fill="#fb7185" opacity="0.55" />
      <ellipse cx="148" cy="122" rx="13" ry="8" fill="#fb7185" opacity="0.55" />
      {/* 手 */}
      <path d="M22 140 q-16 -4 -14 -22" stroke={b.stroke} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M178 140 q16 -4 14 -22" stroke={b.stroke} strokeWidth="6" fill="none" strokeLinecap="round" />
      <Eyes face={face} />
      <Mouth face={face} />
      {/* 演出 */}
      {face === 'worried' && <path d="M168 60 q10 16 0 24 q-10 -8 0 -24z" fill="#60a5fa" stroke="#1d4ed8" strokeWidth="3" />}
      {face === 'surprised' && (
        <g stroke="#ef4444" strokeWidth="6" strokeLinecap="round">
          <path d="M30 40 l-14 -14" />
          <path d="M100 8 v-0" />
          <path d="M170 40 l14 -14" />
        </g>
      )}
      {face === 'happy' && (
        <g fill="#f59e0b">
          <path d="M176 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" />
          <path d="M24 56 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
        </g>
      )}
      {face === 'thinking' && (
        <g fill="white" stroke="#64748b" strokeWidth="3">
          <circle cx="178" cy="44" r="6" />
          <circle cx="192" cy="24" r="9" />
        </g>
      )}
    </svg>
  );
};
