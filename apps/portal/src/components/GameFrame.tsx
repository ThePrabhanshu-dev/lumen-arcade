'use client';

import { useEffect, useRef, useState } from 'react';

import { parseGameMessage } from '../lib/messages';

export interface GameFrameProps {
  slug: string;
  title: string;
  playUrl: string;
  playOrigin: string;
}

type FrameStage = 'idle' | 'loading' | 'ready';

/**
 * Mounts exactly one game iframe, and only after the visitor taps Play. The game runs on a
 * separate origin, so its storage and cookies are isolated from the portal. The portal checks
 * both event.origin and event.source before accepting a message.
 */
export function GameFrame({ slug, title, playUrl, playOrigin }: GameFrameProps) {
  const [stage, setStage] = useState<FrameStage>('idle');
  const [status, setStatus] = useState(
    'Press Play to load the game. The catalog stays light until then.',
  );
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (stage !== 'ready') return;
    const onMessage = (event: MessageEvent) => {
      const frame = iframeRef.current;
      if (!frame || event.origin !== playOrigin || event.source !== frame.contentWindow) return;
      const message = parseGameMessage(event.data);
      if (!message) return;
      const payload = message.payload;
      if (message.type === 'ready')
        setStatus('Game is ready. Tap inside the frame if it needs focus.');
      if (message.type === 'score' && typeof payload.score === 'number') {
        setStatus(`Current score: ${Math.round(payload.score).toLocaleString('en-IN')}`);
      }
      if (message.type === 'gameOver' && typeof payload.score === 'number') {
        setStatus(`Game over. Final score: ${Math.round(payload.score).toLocaleString('en-IN')}`);
      }
      if (message.type === 'pause') setStatus('Game paused by the game.');
      if (message.type === 'resume') setStatus('Game resumed.');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [playOrigin, stage]);

  return (
    <div className="game-frame">
      <div className="game-frame__viewport" data-slug={slug}>
        {stage !== 'idle' ? (
          <iframe
            ref={iframeRef}
            className="game-frame__iframe"
            src={playUrl}
            title={`${title} game`}
            loading="lazy"
            allow="fullscreen; gamepad"
            sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups-to-escape-sandbox"
            onLoad={() => {
              setStage('ready');
              setStatus('Game loaded. Use the controls shown below the frame.');
            }}
          />
        ) : (
          <div className="game-frame__poster">
            <span className="game-frame__tag">Ready when you are</span>
            <p>
              {title} loads only after you press Play. The first frame includes the full game, so
              give it a moment on slower connections.
            </p>
            <button
              type="button"
              className="button button--primary button--large"
              onClick={() => {
                setStage('loading');
                setStatus('Loading the game bundle…');
              }}
            >
              <span aria-hidden="true">▶</span> Play {title}
            </button>
          </div>
        )}
        {stage === 'loading' ? (
          <div className="game-frame__loading" role="status">
            <span className="spinner" aria-hidden="true" />
            Loading the game…
          </div>
        ) : null}
        {stage === 'ready' ? (
          <button
            type="button"
            className="game-frame__fullscreen"
            onClick={() => {
              const frame = iframeRef.current;
              if (frame?.requestFullscreen) void frame.requestFullscreen().catch(() => undefined);
            }}
          >
            Fullscreen
          </button>
        ) : null}
      </div>
      <p className="game-frame__status" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
