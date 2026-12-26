import { useState } from 'react';
import { STRINGS } from '../data/strings.js';
import { formatSeed, parseSeed } from '../lib/seed.js';
import { PosterCanvas } from './PosterCanvas.jsx';
import { Sparkline } from './Sparkline.jsx';
import { StylePicker } from './StylePicker.jsx';

function SeedForm({ seedCode, onApplySeed }) {
  const [seedInput, setSeedInput] = useState(seedCode);
  const [seedError, setSeedError] = useState('');

  const handleSeedSubmit = (e) => {
    e.preventDefault();
    const parsed = parseSeed(seedInput);
    if (parsed === null) {
      setSeedError(STRINGS.result.seedInput.invalid);
      return;
    }
    setSeedError('');
    onApplySeed(parsed);
  };

  return (
    <form className="seed-form" onSubmit={handleSeedSubmit} noValidate>
      <label htmlFor="seed-code-input" className="mono-label">
        {STRINGS.result.seedInput.label}
      </label>
      <div className="seed-input-row">
        <input
          id="seed-code-input"
          type="text"
          className="seed-input"
          value={seedInput}
          onChange={(e) => {
            setSeedInput(e.target.value);
            if (seedError) setSeedError('');
          }}
          placeholder={STRINGS.result.seedInput.placeholder}
          spellCheck={false}
          autoComplete="off"
        />
        <button type="submit" className="btn btn-secondary btn-compact">
          {STRINGS.result.seedInput.apply}
        </button>
      </div>
      {seedError && (
        <p className="field-error" role="alert">
          {seedError}
        </p>
      )}
    </form>
  );
}

export function ResultPanel({
  frames,
  analysis,
  style,
  seed,
  canShare,
  exporting,
  onStyleChange,
  onDownload,
  onShare,
  onRecordAgain,
  onCopySeed,
  onApplySeed,
  onRenderError,
}) {
  const seedCode = formatSeed(seed);

  return (
    <section className="result-layout">
      <div className="result-poster-col">
        <PosterCanvas
          frames={frames}
          analysis={analysis}
          style={style}
          seed={seed}
          className="poster-frame--result"
          ariaLabel={`${analysis.voice.name} poster generated with ${style} style`}
          onRenderError={onRenderError}
        />
      </div>

      <div className="card result-panel">
        <div className="result-top">
          <span className="mono-label eyebrow">{STRINGS.result.eyebrow}</span>
          <StylePicker value={style} onChange={onStyleChange} compact />
        </div>

        {analysis.lowVoice && (
          <p className="inline-notice" role="status">
            {STRINGS.result.lowVoiceNote}
          </p>
        )}

        <div className="voice-header">
          <h2 className="voice-name">{analysis.voice.name}</h2>
          <p className="voice-desc">{analysis.voice.description}</p>
        </div>

        <div className="stats-grid">
          <div className="stat-tile">
            <span className="mono-label">{STRINGS.result.stats.pitch}</span>
            <strong className="stat-value">
              {analysis.avgPitch} Hz <span className="stat-badge">{analysis.note}</span>
            </strong>
          </div>
          <div className="stat-tile">
            <span className="mono-label">{STRINGS.result.stats.range}</span>
            <strong className="stat-value">
              {analysis.rangeSemitones} <span className="stat-unit">{STRINGS.result.units.semitones}</span>
            </strong>
          </div>
          <div className="stat-tile">
            <span className="mono-label">{STRINGS.result.stats.loudness}</span>
            <strong className="stat-value">
              {analysis.loudness} <span className="stat-unit">{STRINGS.result.units.outOf100}</span>
            </strong>
          </div>
          <div className="stat-tile">
            <span className="mono-label">{STRINGS.result.stats.tempo}</span>
            <strong className="stat-value">
              {analysis.tempo} <span className="stat-unit">{STRINGS.result.units.perSec}</span>
            </strong>
          </div>
        </div>

        <div className="sparklines-grid">
          <Sparkline
            label={STRINGS.result.sparklines.pitch}
            values={analysis.pitchSparkline}
            color="var(--pink)"
            ignoreZeros
          />
          <Sparkline
            label={STRINGS.result.sparklines.loudness}
            values={analysis.loudnessSparkline}
            color="var(--cyan)"
          />
        </div>

        <div className="result-actions">
          <button type="button" className="btn btn-primary" onClick={onDownload} disabled={exporting}>
            {exporting ? STRINGS.result.actions.exporting : STRINGS.result.actions.download}
          </button>
          {canShare && (
            <button type="button" className="btn btn-secondary" onClick={onShare} disabled={exporting}>
              {STRINGS.result.actions.share}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onRecordAgain}>
            {STRINGS.result.actions.recordAgain}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCopySeed}>
            {STRINGS.result.actions.copySeed}
          </button>
        </div>

        <SeedForm key={seedCode} seedCode={seedCode} onApplySeed={onApplySeed} />
      </div>
    </section>
  );
}
