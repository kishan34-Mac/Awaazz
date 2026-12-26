export function Sparkline({ values = [], label, color = 'var(--violet)', ignoreZeros = false }) {
  const width = 240;
  const height = 46;
  const padY = 4;

  const valid = ignoreZeros ? values.filter((v) => v > 0) : values;
  const minVal = valid.length > 0 ? Math.min(...valid) : 0;
  const maxVal = valid.length > 0 ? Math.max(...valid) : 1;
  const span = Math.max(1e-3, maxVal - minVal);

  const segments = [];
  let current = [];

  for (let i = 0; i < values.length; i++) {
    const val = values[i];
    if (ignoreZeros && val <= 0) {
      if (current.length > 1) segments.push(current);
      current = [];
      continue;
    }
    const x = values.length > 1 ? (i / (values.length - 1)) * width : width / 2;
    const norm = (val - minVal) / span;
    const y = height - padY - norm * (height - padY * 2);
    current.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  if (current.length > 0) segments.push(current);

  return (
    <div className="sparkline-card">
      <span className="mono-label">{label}</span>
      <svg
        className="sparkline-svg"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={label}
      >
        {segments.length === 0 ? (
          <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="var(--line)" strokeWidth="2" />
        ) : (
          segments.map((pts, idx) => (
            <polyline
              key={idx}
              fill="none"
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pts.join(' ')}
            />
          ))
        )}
      </svg>
    </div>
  );
}
