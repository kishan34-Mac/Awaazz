const MIN_PITCH_HZ = 70;
const MAX_PITCH_HZ = 500;
const CORRELATION_THRESHOLD = 0.5;
const SILENCE_RMS_THRESHOLD = 0.01;

/**
 * Estimates fundamental frequency (Hz) and RMS energy for a single time-domain frame
 * using DC-removed normalized autocorrelation with parabolic interpolation.
 */
export function detectPitch(buffer, sampleRate, scratch) {
  const n = buffer.length;
  if (n === 0) return { rms: 0, pitch: 0 };

  let mean = 0;
  for (let i = 0; i < n; i++) {
    mean += buffer[i];
  }
  mean /= n;

  const centered = scratch && scratch.length === n ? scratch : new Float32Array(n);
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const v = buffer[i] - mean;
    centered[i] = v;
    sumSq += v * v;
  }

  const rms = Math.sqrt(sumSq / n);
  if (rms < SILENCE_RMS_THRESHOLD) {
    return { rms, pitch: 0 };
  }

  const minLag = Math.max(2, Math.floor(sampleRate / MAX_PITCH_HZ));
  const maxLag = Math.min(n - 2, Math.ceil(sampleRate / MIN_PITCH_HZ));
  if (maxLag <= minLag) {
    return { rms, pitch: 0 };
  }

  // Compute normalized autocorrelation across pitch lags
  const corr = new Float32Array(maxLag + 2);
  let globalMax = -1;

  for (let lag = minLag; lag <= maxLag; lag++) {
    const limit = n - lag;
    let cross = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < limit; i++) {
      const a = centered[i];
      const b = centered[i + lag];
      cross += a * b;
      normA += a * a;
      normB += b * b;
    }

    const denom = Math.sqrt(normA * normB);
    const r = denom > 1e-9 ? cross / denom : 0;
    corr[lag] = r;

    if (r > globalMax) {
      globalMax = r;
    }
  }

  if (globalMax <= CORRELATION_THRESHOLD) {
    return { rms, pitch: 0 };
  }

  // Pick the first local peak within 92% of globalMax so 2x/3x period multiples
  // do not cause octave-down errors on steady tones.
  const peakFloor = Math.max(CORRELATION_THRESHOLD, globalMax * 0.92);
  let bestLag = -1;
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (corr[lag] >= peakFloor && corr[lag] >= corr[lag - 1] && corr[lag] >= corr[lag + 1]) {
      bestLag = lag;
      break;
    }
  }

  if (bestLag === -1) {
    let bestCorr = -1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (corr[lag] > bestCorr) {
        bestCorr = corr[lag];
        bestLag = lag;
      }
    }
  }

  if (bestLag <= minLag || bestLag >= maxLag) {
    return bestLag > 0 ? { rms, pitch: sampleRate / bestLag } : { rms, pitch: 0 };
  }

  // Parabolic interpolation around bestLag for sub-sample accuracy
  const y0 = corr[bestLag - 1];
  const y1 = corr[bestLag];
  const y2 = corr[bestLag + 1];
  const denom = 2 * (2 * y1 - y0 - y2);
  let refinedLag = bestLag;
  if (Math.abs(denom) > 1e-9) {
    const shift = (y2 - y0) / denom;
    if (Math.abs(shift) < 1) {
      refinedLag = bestLag + shift;
    }
  }

  const pitch = sampleRate / refinedLag;
  if (!Number.isFinite(pitch) || pitch < MIN_PITCH_HZ || pitch > MAX_PITCH_HZ) {
    return { rms, pitch: 0 };
  }

  return { rms, pitch };
}

/**
 * Post-processes frame pitches:
 * 1) Drops isolated ±1 octave spikes relative to nearby voiced frames.
 * 2) Applies a 5-frame median filter over voiced values.
 */
export function smoothPitches(frames) {
  const len = frames.length;
  if (len === 0) return frames;

  const raw = frames.map((f) => f.pitch || 0);
  const cleaned = raw.slice();

  // Pass 1: drop isolated octave jumps compared to neighboring voiced frames
  for (let i = 1; i < len - 1; i++) {
    const curr = raw[i];
    if (curr <= 0) continue;

    let prev = 0;
    for (let p = i - 1; p >= Math.max(0, i - 3); p--) {
      if (raw[p] > 0) {
        prev = raw[p];
        break;
      }
    }
    let next = 0;
    for (let q = i + 1; q <= Math.min(len - 1, i + 3); q++) {
      if (raw[q] > 0) {
        next = raw[q];
        break;
      }
    }

    if (prev > 0 && next > 0) {
      const ref = (prev + next) * 0.5;
      const ratio = curr / ref;
      // Drop isolated spikes near +1 octave (~2x) or -1 octave (~0.5x)
      if (ratio > 1.75 || ratio < 0.58) {
        cleaned[i] = 0;
      }
    }
  }

  // Pass 2: 5-frame median filter on voiced frames
  for (let i = 0; i < len; i++) {
    if (cleaned[i] <= 0) {
      frames[i].pitch = 0;
      continue;
    }

    const windowVals = [];
    for (let k = Math.max(0, i - 2); k <= Math.min(len - 1, i + 2); k++) {
      if (cleaned[k] > 0) {
        windowVals.push(cleaned[k]);
      }
    }
    windowVals.sort((a, b) => a - b);
    frames[i].pitch = windowVals[Math.floor(windowVals.length / 2)] || 0;
  }

  return frames;
}
