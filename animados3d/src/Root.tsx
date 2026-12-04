import React from 'react';
import {Composition} from 'remotion';
import {Auto} from './Auto';

export const Root: React.FC = () => (
  <Composition
    id="Auto"
    component={Auto as any}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={{spec: null, dpr: 0.6, slug: ''}}
    calculateMetadata={({props}: any) => ({durationInFrames: props.spec?.total ?? 300})}
  />
);
