const BAND_COUNT = 24;
const MIN_BAND_HZ = 60;
const MAX_BAND_HZ = 8000;
const CENTROID_MAX_HZ = 6000;

/**
 * Creates a Hann window of length N.
 */
export function createHannWindow(size) {
  const win = new Float32Array(size);
  const denom = size - 1 || 1;
  for (let i = 0; i < size; i++) {
    win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / denom));
  }
  return win;
}

/**
 * In-place radix-2 Cooley-Tukey FFT.
 * Length of re and im must be a power of 2.
 */
export function fft(re, im) {
  const n = re.length;
  if (n <= 1) return;

  // Bit-reversal permutation
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      const tr = re[i];
      const ti = im[i];
      re[i] = re[j];
      im[i] = im[j];
      re[j] = tr;
      im[j] = ti;
    }
    let bit = n >> 1;
    while (bit > 0 && (j & bit) !== 0) {
      j ^= bit;
      bit >>= 1;
    }
    j |= bit;
  }

  // Butterfly passes
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wStepRe = Math.cos(angle);
    const wStepIm = Math.sin(angle);

    for (let start = 0; start < n; start += len) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < half; k++) {
        const evenIdx = start + k;
        const oddIdx = evenIdx + half;
        const tRe = wRe * re[oddIdx] - wIm * im[oddIdx];
        const tIm = wRe * im[oddIdx] + wIm * re[oddIdx];

        re[oddIdx] = re[evenIdx] - tRe;
        im[oddIdx] = im[evenIdx] - tIm;
        re[evenIdx] += tRe;
        im[evenIdx] += tIm;

        const nextWRe = wRe * wStepRe - wIm * wStepIm;
        wIm = wRe * wStepIm + wIm * wStepRe;
        wRe = nextWRe;
      }
    }
  }
}

/**
 * Precomputes log-spaced bin boundaries for 24 frequency bands.
 */
function getBandRanges(fftSize, sampleRate) {
  const halfBins = fftSize >> 1;
  const binHz = sampleRate / fftSize;
  const nyquist = sampleRate / 2;
  const highHz = Math.min(MAX_BAND_HZ, nyquist);
  const ratio = highHz / MIN_BAND_HZ;
  const ranges = [];

  for (let b = 0; b < BAND_COUNT; b++) {
    const f0 = MIN_BAND_HZ * Math.pow(ratio, b / BAND_COUNT);
    const f1 = MIN_BAND_HZ * Math.pow(ratio, (b + 1) / BAND_COUNT);
    const k0 = Math.max(1, Math.floor(f0 / binHz));
    const k1 = Math.min(halfBins - 1, Math.max(k0, Math.ceil(f1 / binHz)));
    ranges.push([k0, k1]);
  }
  return ranges;
}

/**
 * Computes normalized spectral centroid (0..1 over 0-6000Hz) and 24 log-spaced band energies
 * from a windowed time-domain buffer using the hand-written radix-2 FFT.
 */
export function computeSpectrumFromTimeDomain(samples, sampleRate, scratch) {
  const n = samples.length;
  const re = scratch?.re || new Float32Array(n);
  const im = scratch?.im || new Float32Array(n);
  const win = scratch?.win || createHannWindow(n);
  const bandRanges = scratch?.bandRanges || getBandRanges(n, sampleRate);

  for (let i = 0; i < n; i++) {
    re[i] = samples[i] * win[i];
    im[i] = 0;
  }

  fft(re, im);

  const half = n >> 1;
  const binHz = sampleRate / n;
  const mags = scratch?.mags || new Float32Array(half);
  const scale = 2 / n;

  let weightedFreqSum = 0;
  let magSum = 0;

  for (let k = 1; k < half; k++) {
    const mag = Math.hypot(re[k], im[k]) * scale;
    mags[k] = mag;
    const freq = k * binHz;
    if (freq <= CENTROID_MAX_HZ) {
      weightedFreqSum += freq * mag;
      magSum += mag;
    }
  }

  const centroid = magSum > 1e-7 ? Math.min(1, Math.max(0, weightedFreqSum / magSum / CENTROID_MAX_HZ)) : 0;

  const bands = new Float32Array(BAND_COUNT);
  for (let b = 0; b < BAND_COUNT; b++) {
    const [k0, k1] = bandRanges[b];
    let sum = 0;
    let count = 0;
    for (let k = k0; k <= k1; k++) {
      sum += mags[k];
      count++;
    }
    const avgMag = count > 0 ? sum / count : 0;
    // Perceptual log compression maps typical speech harmonic magnitudes into 0..1
    bands[b] = Math.min(1, Math.max(0, Math.log1p(avgMag * 45) / Math.log1p(45)));
  }

  return { centroid, bands };
}

/**
 * Computes normalized spectral centroid (0..1 over 0-6000Hz) and 24 log-spaced band energies
 * from an AnalyserNode's getByteFrequencyData() output.
 */
export function computeSpectrumFromByteFreq(byteFreqData, sampleRate, fftSize, bandRanges) {
  const half = byteFreqData.length;
  const binHz = sampleRate / fftSize;
  const ranges = bandRanges || getBandRanges(fftSize, sampleRate);

  let weightedFreqSum = 0;
  let magSum = 0;

  for (let k = 1; k < half; k++) {
    const mag = byteFreqData[k] / 255;
    const freq = k * binHz;
    if (freq <= CENTROID_MAX_HZ) {
      weightedFreqSum += freq * mag;
      magSum += mag;
    }
  }

  const centroid = magSum > 1e-5 ? Math.min(1, Math.max(0, weightedFreqSum / magSum / CENTROID_MAX_HZ)) : 0;

  const bands = new Float32Array(BAND_COUNT);
  for (let b = 0; b < BAND_COUNT; b++) {
    const [k0, k1] = ranges[b];
    let sum = 0;
    let count = 0;
    for (let k = k0; k <= k1; k++) {
      sum += byteFreqData[k] / 255;
      count++;
    }
    bands[b] = count > 0 ? Math.min(1, Math.max(0, sum / count)) : 0;
  }

  return { centroid, bands };
}

export { BAND_COUNT, getBandRanges };
