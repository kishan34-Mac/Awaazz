import { STRINGS } from '../data/strings.js';

export function StylePicker({ value, onChange, compact = false }) {
  return (
    <div className={`style-picker ${compact ? 'style-picker--compact' : ''}`}>
      <span className="mono-label">{STRINGS.styles.label}</span>
      <div className="style-chips" role="radiogroup" aria-label={STRINGS.styles.label}>
        {STRINGS.styles.options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`chip ${active ? 'chip--active' : ''}`}
              onClick={() => onChange(opt.id)}
            >
              <span className={`chip-dot chip-dot--${opt.id}`} aria-hidden="true" />
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
