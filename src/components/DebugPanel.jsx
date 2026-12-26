import { formatSeed } from '../lib/seed.js';

export function DebugPanel({
  visible,
  screen,
  style,
  seed,
  analysis,
  frameCount,
  fontsReady,
  audioContextState,
}) {
  if (!visible) return null;

  return (
    <aside className="debug-panel" aria-label="Debug diagnostics">
      <div className="debug-title">DEBUG OVERLAY</div>
      <dl className="debug-list">
        <div>
          <dt>screen</dt>
          <dd>{screen}</dd>
        </div>
        <div>
          <dt>style</dt>
          <dd>{style}</dd>
        </div>
        <div>
          <dt>seed</dt>
          <dd>{formatSeed(seed)}</dd>
        </div>
        <div>
          <dt>frames</dt>
          <dd>{analysis?.frameCount ?? frameCount}</dd>
        </div>
        <div>
          <dt>voiced</dt>
          <dd>{analysis?.voicedCount ?? 0}</dd>
        </div>
        <div>
          <dt>avgPitch</dt>
          <dd>{analysis ? `${analysis.avgPitch} Hz` : '—'}</dd>
        </div>
        <div>
          <dt>loudness</dt>
          <dd>{analysis?.loudness ?? '—'}</dd>
        </div>
        <div>
          <dt>tempo</dt>
          <dd>{analysis ? `${analysis.tempo}/s` : '—'}</dd>
        </div>
        <div>
          <dt>fontsReady</dt>
          <dd>{String(fontsReady)}</dd>
        </div>
        <div>
          <dt>audioCtx</dt>
          <dd>{audioContextState}</dd>
        </div>
      </dl>
    </aside>
  );
}
