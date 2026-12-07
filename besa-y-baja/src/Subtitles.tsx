import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {buildChunks} from './captions';

/** Subtítulos dibujados en un canvas propio (render determinista, igual que el resto del vídeo). */
export const Subtitles: React.FC<{vertical: boolean}> = ({vertical}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const chunks = useMemo(() => buildChunks(vertical ? 30 : 56), [vertical]);

  useLayoutEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, width, height);
    const t = frame / fps;
    const chunk = chunks.find((c) => t >= c.from - 0.05 && t < c.to);
    if (!chunk) return;
    const k = Math.min(1, (t - (chunk.from - 0.05)) / 0.12);
    const size = vertical ? 50 : 40;
    const cx = vertical ? 540 : 700, cy = (vertical ? 1765 : 1014) + (1 - k) * 10;
    ctx.font = `700 ${size}px Poppins, sans-serif`;
    ctx.textBaseline = 'alphabetic';
    const space = ctx.measureText(' ').width;
    const ws = chunk.words.map((w) => ctx.measureText(w.text).width);
    const tw = ws.reduce((a, b) => a + b, 0) + space * (ws.length - 1);
    const padX = vertical ? 30 : 28, h = size * 1.22 + (vertical ? 32 : 24);
    const w = tw + padX * 2;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(20,24,38,0.84)';
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, vertical ? 30 : 24); ctx.fill();
    ctx.shadowColor = 'transparent';
    let x = cx - tw / 2;
    chunk.words.forEach((wd, i) => {
      const active = t >= wd.from && t < wd.to, done = t >= wd.to;
      ctx.fillStyle = active ? '#ff8a3d' : done ? '#ffffff' : 'rgba(255,255,255,0.72)';
      ctx.fillText(wd.text, x, cy + size * 0.35);
      x += ws[i] + space;
    });
    ctx.restore();
  }, [frame, fps, chunks, vertical, width, height]);

  return <canvas ref={ref} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;
};
