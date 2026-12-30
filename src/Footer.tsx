import React from 'react';

export const Footer: React.FC<{ disclaimer: string; sourceName: string; color: string; size?: number }> = ({ disclaimer, sourceName, color, size = 24 }) => (
  <div style={{ textAlign: 'center', color, fontSize: size, fontWeight: 700, lineHeight: 1.5 }}>
    <div>※{disclaimer}</div>
    {sourceName && <div>出典: {sourceName}</div>}
  </div>
);

// 新着の印（新着・◯月◯日時点・予定／正式決定前）。すべての画面に出す
export const Marks: React.FC<{ marks?: string[]; size?: number; center?: boolean }> = ({ marks, size = 32, center }) =>
  marks?.length ? (
    <div style={{ display: 'flex', gap: 14, justifyContent: center ? 'center' : 'flex-start', fontSize: size, fontWeight: 900, lineHeight: 1.4 }}>
      {marks.map((m) => (
        <span key={m} style={{ background: m === '新着' ? '#dc2626' : /予定|決定前/.test(m) ? '#facc15' : '#e2e8f0', color: m === '新着' ? 'white' : '#111827', borderRadius: 10, padding: '2px 18px' }}>{m}</span>
      ))}
    </div>
  ) : null;
