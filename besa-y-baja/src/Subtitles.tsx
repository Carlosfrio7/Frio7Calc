import React, {useMemo} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {buildChunks} from './captions';

export const Subtitles: React.FC<{vertical: boolean}> = ({vertical}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const chunks = useMemo(() => buildChunks(vertical ? 30 : 56), [vertical]);
  const t = frame / fps;
  const idx = chunks.findIndex((c) => t >= c.from - 0.05 && t < c.to);
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const fadeIn = Math.min(1, (t - (chunk.from - 0.05)) / 0.12);
  const box: React.CSSProperties = vertical
    ? {left: 40, right: 40, top: 1700, height: 130}
    : {left: 60, width: 1280, bottom: 18, height: 96};
  return (
    <div style={{position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center', ...box}}>
      <div
        style={{
          background: 'rgba(20,24,38,0.84)',
          borderRadius: vertical ? 30 : 24,
          padding: vertical ? '16px 30px' : '12px 28px',
          fontFamily: 'Poppins, sans-serif',
          fontWeight: 700,
          fontSize: vertical ? 50 : 40,
          lineHeight: 1.22,
          textAlign: 'center',
          color: '#fff',
          opacity: fadeIn,
          transform: `translateY(${(1 - fadeIn) * 10}px)`,
          boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
        }}
      >
        {chunk.words.map((w, i) => {
          const active = t >= w.from && t < w.to;
          const done = t >= w.to;
          return (
            <span key={i} style={{color: active ? '#ff8a3d' : done ? '#fff' : 'rgba(255,255,255,0.72)'}}>
              {w.text}
              {i < chunk.words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};
