'use client';

import dynamic from 'next/dynamic';

import type { GameFrameProps } from './GameFrame';

const LazyGameFrame = dynamic<GameFrameProps>(
  () => import('./GameFrame').then((module) => module.GameFrame),
  {
    ssr: false,
    loading: () => (
      <div className="game-frame">
        <div className="game-frame__viewport game-frame__viewport--placeholder">
          <div className="game-frame__poster">
            <span className="game-frame__tag">Loading play shell</span>
            <p>Preparing the Play button. No game code loads until you press it.</p>
          </div>
        </div>
      </div>
    ),
  },
);

export function GamePanel(props: GameFrameProps) {
  return <LazyGameFrame {...props} />;
}
