import React from 'react';

export const Footer: React.FC<{ disclaimer: string; sourceName: string; color: string; size?: number }> = ({ disclaimer, sourceName, color, size = 24 }) => (
  <div style={{ textAlign: 'center', color, fontSize: size, fontWeight: 700, lineHeight: 1.5 }}>
    <div>※{disclaimer}</div>
    {sourceName && <div>出典: {sourceName}</div>}
  </div>
);
