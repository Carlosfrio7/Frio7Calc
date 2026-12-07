import React, {useLayoutEffect, useRef, useState} from 'react';
import {Sequence, delayRender, continueRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {Cr} from './cairo';
import {H, S, W, setLogo} from './draw';
import {PANEL, SCENES, SCENE_START, vpanel} from './scenes';
import {clamp, CREAM} from './draw';
import {Subtitles} from './Subtitles';

const VW = 1080, VH = 1920, MAPH = 911, MAPY = 520;

let assets: Promise<void> | null = null;
function loadAssets() {
  if (!assets) {
    assets = (async () => {
      const faces = [400, 600, 700].map((w) => new FontFace('Poppins', `url(${staticFile(`fonts/poppins-latin-${w}-normal.woff2`)})`, {weight: String(w)}));
      await Promise.all(faces.map((f) => f.load().then((l) => document.fonts.add(l))));
      await new Promise<void>((res, rej) => {
        const img = new Image();
        img.onload = () => { setLogo(img); res(); };
        img.onerror = () => rej(new Error('logo'));
        img.src = staticFile('logo.png');
      });
    })();
  }
  return assets;
}

let LAND: HTMLCanvasElement | null = null;

/** Dibuja la escena `idx` en el instante t (s). Vertical: escena apaisada recortada + panel. */
function drawScene(cv: HTMLCanvasElement, idx: number, t: number, vertical: boolean) {
  const {fn, dur, full} = SCENES[idx];
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  S.vert = vertical; S.bs = vertical ? 1.25 : 1;
  if (!vertical) {
    ctx.clearRect(0, 0, W, H);
    fn(new Cr(ctx, W, H), t, dur);
    return;
  }
  ctx.clearRect(0, 0, VW, VH);
  const c = new Cr(ctx, VW, VH);
  if (full) { fn(c, t, dur); return; }
  if (!LAND) { LAND = document.createElement('canvas'); LAND.width = W; LAND.height = H; }
  const lctx = LAND.getContext('2d')!;
  lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, W, H);
  PANEL.cur = null;
  fn(new Cr(lctx, W, H), t, dur);
  if (PANEL.cur) vpanel(c, PANEL.cur);
  ctx.save();
  ctx.translate(0, MAPY);
  const k = VW / 1280;
  ctx.scale(k, k);
  ctx.beginPath(); ctx.rect(0, 0, 1280, 1080); ctx.clip();
  ctx.drawImage(LAND, -120, 0);
  ctx.restore();
  const a = Math.max(clamp(1 - t / 0.3), clamp(1 - (dur - t) / 0.3));
  if (a > 0) c.paintColor(CREAM[0], CREAM[1], CREAM[2], a);
}

const SceneCanvas: React.FC<{idx: number; vertical: boolean}> = ({idx, vertical}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) drawScene(ref.current, idx, frame / fps, vertical);
  }, [frame, fps, idx, vertical]);
  return <canvas ref={ref} width={vertical ? VW : W} height={vertical ? VH : H} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;
};

export type VideoProps = {vertical: boolean; subtitles: boolean};

export const BesaYBaja: React.FC<VideoProps> = ({vertical, subtitles}) => {
  const [handle] = useState(() => delayRender('assets'));
  const [ready, setReady] = useState(false);
  const {fps} = useVideoConfig();
  React.useEffect(() => {
    loadAssets().then(() => { setReady(true); continueRender(handle); });
  }, [handle]);
  return (
    <div style={{position: 'absolute', inset: 0, background: '#fff8ec'}}>
      {ready && SCENES.map((s, i) => (
        <Sequence key={i} from={Math.round(SCENE_START[i] * fps)} durationInFrames={Math.round(s.dur * fps)} name={`${i}`}>
          <SceneCanvas idx={i} vertical={vertical} />
        </Sequence>
      ))}
      <Audio src={staticFile('audio/mix.mp3')} />
      {subtitles && ready ? <Subtitles vertical={vertical} /> : null}
    </div>
  );
};
