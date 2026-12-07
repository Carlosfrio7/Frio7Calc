import React from 'react';
import {Composition} from 'remotion';
import {BesaYBaja} from './Video';
import {TOTAL_SECONDS} from './scenes';

const FRAMES = Math.round(TOTAL_SECONDS * 30);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Horizontal" component={BesaYBaja} durationInFrames={FRAMES} fps={30} width={1920} height={1080}
      defaultProps={{vertical: false, subtitles: true}} />
    <Composition id="Vertical" component={BesaYBaja} durationInFrames={FRAMES} fps={30} width={1080} height={1920}
      defaultProps={{vertical: true, subtitles: true}} />
  </>
);
