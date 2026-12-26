import { useRef, useState } from 'react';
import { STRINGS } from '../data/strings.js';
import { PosterCanvas } from './PosterCanvas.jsx';
import { StylePicker } from './StylePicker.jsx';

export function Hero({
  style,
  onStyleChange,
  micSupported,
  onStartRecord,
  onSelectFile,
  onRunDemo,
  sampleFrames,
  sampleAnalysis,
  sampleSeed,
}) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      onSelectFile(file);
    }
  };

  return (
    <section
      className={`hero-grid ${dragging ? 'hero-grid--dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <div className="hero-copy">
        <span className="mono-label eyebrow">{STRINGS.hero.eyebrow}</span>
        <h1 className="hero-title">
          {STRINGS.hero.titleBefore}
          <span className="text-gradient">{STRINGS.hero.titleGradient}</span>
          {STRINGS.hero.titleAfter}
        </h1>
        <p className="hero-sub">{STRINGS.hero.subtitle}</p>

        <StylePicker value={style} onChange={onStyleChange} />

        {!micSupported && (
          <p className="inline-notice" role="status">
            {STRINGS.hero.noMicNote}
          </p>
        )}

        <div className="hero-actions">
          {micSupported && (
            <button type="button" className="btn btn-primary" onClick={onStartRecord}>
              {STRINGS.hero.recordBtn}
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            {STRINGS.hero.uploadBtn}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="sr-only"
            aria-label={STRINGS.hero.uploadBtn}
            onChange={handleFileChange}
          />
        </div>

        <div className="hero-secondary-row">
          <button type="button" className="btn-link" onClick={onRunDemo}>
            {STRINGS.hero.demoBtn}
          </button>
          <span className="drop-hint">{STRINGS.hero.dropHint}</span>
        </div>

        <p className="privacy-line">
          <span className="privacy-dot" aria-hidden="true" />
          {STRINGS.hero.privacy}
        </p>
      </div>

      <div className="hero-preview">
        <div className="hero-poster-wrap">
          <PosterCanvas
            frames={sampleFrames}
            analysis={sampleAnalysis}
            style={style}
            seed={sampleSeed}
            ariaLabel="Sample AWAAZ poster generated from demo voice"
          />
        </div>
        <span className="mono-label sample-caption">{STRINGS.hero.sampleCaption}</span>
      </div>
    </section>
  );
}
