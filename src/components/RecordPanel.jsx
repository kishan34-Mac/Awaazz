import { STRINGS } from '../data/strings.js';
import { PosterCanvas } from './PosterCanvas.jsx';

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function RecordPanel({
  elapsed,
  liveRms,
  framesRef,
  frameCount,
  analysisPreview,
  style,
  seed,
  shortHint,
  onStop,
  onCancel,
}) {
  const maxSec = STRINGS.recording.maxDurationSec;
  const progress = Math.min(1, Math.max(0, elapsed / maxSec));
  const remaining = Math.max(0, Math.ceil(maxSec - elapsed));
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const levelPct = Math.min(100, Math.round(liveRms * 450));
  const pulseScale = 1 + Math.min(0.45, liveRms * 2.4);

  return (
    <section className="record-layout" aria-live="polite">
      <div className="card record-card">
        <div className="record-header">
          <span className="live-pill">
            <span className="live-dot" aria-hidden="true" />
            {STRINGS.recording.badge}
          </span>
          <span className="mono-countdown" aria-label={`${remaining} seconds remaining`}>
            {remaining}s
          </span>
        </div>

        <h2 className="panel-title">{STRINGS.recording.title}</h2>
        <p className="panel-sub">{STRINGS.recording.subtitle}</p>

        <div className="record-orb-wrap">
          <div
            className="record-pulse-ring"
            style={{ '--pulse-scale': pulseScale }}
            aria-hidden="true"
          />
          <svg className="progress-ring" width="128" height="128" viewBox="0 0 128 128" aria-hidden="true">
            <circle className="progress-ring-track" cx="64" cy="64" r={RING_RADIUS} strokeWidth="5" />
            <circle
              className="progress-ring-fill"
              cx="64"
              cy="64"
              r={RING_RADIUS}
              strokeWidth="5"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <button
            type="button"
            className="record-circle-btn"
            onClick={onStop}
            aria-label={STRINGS.recording.stopBtn}
          >
            <span className="record-stop-square" aria-hidden="true" />
          </button>
        </div>

        <div className="meter-block">
          <div className="meter-row">
            <span className="mono-label">{STRINGS.recording.levelLabel}</span>
            <span className="mono-value">{levelPct}%</span>
          </div>
          <div className="meter-track" role="progressbar" aria-valuenow={levelPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="meter-fill" style={{ width: `${levelPct}%` }} />
          </div>
        </div>

        {shortHint && (
          <p className="inline-hint" role="status">
            {STRINGS.recording.tooShortHint}
          </p>
        )}

        <div className="record-actions">
          <button type="button" className="btn btn-primary" onClick={onStop}>
            {STRINGS.recording.stopBtn}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {STRINGS.recording.cancelBtn}
          </button>
        </div>
      </div>

      <div className="record-canvas-col">
        <PosterCanvas
          framesRef={framesRef}
          analysis={analysisPreview}
          style={style}
          seed={seed}
          growing
          progress={progress}
          liveTotalSlots={600}
          frameCount={frameCount}
          ariaLabel="Live growing voice poster"
        />
      </div>
    </section>
  );
}
