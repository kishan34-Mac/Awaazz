import { useRef } from 'react';
import { STRINGS } from '../data/strings.js';

function getErrorCopy(kind) {
  switch (kind) {
    case 'mic_denied':
      return { title: STRINGS.errors.micDeniedTitle, body: STRINGS.errors.micDeniedBody };
    case 'no_mic':
      return { title: STRINGS.errors.noMicTitle, body: STRINGS.errors.noMicBody };
    case 'unsupported':
      return { title: STRINGS.errors.unsupportedTitle, body: STRINGS.errors.unsupportedBody };
    case 'file_too_short':
      return { title: STRINGS.errors.fileTooShortTitle, body: STRINGS.errors.fileTooShortBody };
    case 'render_error':
      return { title: STRINGS.errors.renderTitle, body: STRINGS.errors.renderBody };
    case 'file_decode':
    default:
      return { title: STRINGS.errors.fileDecodeTitle, body: STRINGS.errors.fileDecodeBody };
  }
}

export function ErrorCard({ errorKind, onSelectFile, onRunDemo, onBackHome }) {
  const fileInputRef = useRef(null);
  const { title, body } = getErrorCopy(errorKind);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  return (
    <section className="center-stage">
      <div className="card error-card" role="alert">
        <span className="mono-label eyebrow">AWAAZ</span>
        <h2 className="panel-title">{title}</h2>
        <p className="panel-sub">{body}</p>

        <div className="error-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            {STRINGS.errors.uploadOption}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="sr-only"
            aria-label={STRINGS.errors.uploadOption}
            onChange={handleFileChange}
          />
          <button type="button" className="btn btn-secondary" onClick={onRunDemo}>
            {STRINGS.errors.demoOption}
          </button>
          <button type="button" className="btn-link" onClick={onBackHome}>
            {STRINGS.errors.backHome}
          </button>
        </div>
      </div>
    </section>
  );
}
