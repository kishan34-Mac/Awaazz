import { classifyVoice } from '../data/voices.js';
import { clamp, noteName } from '../lib/notes.js';

// Empirical Web Audio scaling: normal conversational speech produces ~0.05-0.20 RMS,
// so multiplying mean RMS by 400 maps typical speaking levels cleanly into 0..100.
const LOUDNESS_RMS_SCALE = 400;
const MIN_VOICED_FRAMES = 15;
const PEAK_REFRACTORY_SEC = 0.12;
const SPARKLINE_POINTS = 48;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = clamp((sorted.length - 1) * p, 0, sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function downsampleSeries(values, targetLen) {
  if (values.length === 0) return [];
  if (values.length <= targetLen) return values.slice();
  const out = [];
  const step = values.length / targetLen;
  for (let i = 0; i < targetLen; i++) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end && j < values.length; j++) {
      if (values[j] > 0) {
        sum += values[j];
        count++;
      }
    }
    out.push(count > 0 ? sum / count : 0);
  }
  return out;
}

/**
 * Computes voice characteristics, note metrics, classification, and sparklines
 * from an array of captured or decoded audio frames.
 */
export function analyzeFrames(frames) {
  if (!frames || frames.length === 0) {
    const voice = classifyVoice({ avgPitch: 165, rangeSemitones: 0, loudness: 0, tempo: 0, lowVoice: true });
    return {
      frameCount: 0,
      voicedCount: 0,
      duration: 0,
      avgPitch: 165,
      pitchLow: 165,
      pitchHigh: 165,
      rangeSemitones: 0,
      note: noteName(165),
      loudness: 0,
      tempo: 0,
      brightness: 0,
      lowVoice: true,
      voice,
      pitchSparkline: [],
      loudnessSparkline: [],
    };
  }

  const duration = Math.max(0.1, frames[frames.length - 1].t || frames.length / 60);

  let rmsSum = 0;
  let centroidSum = 0;
  const voicedPitches = [];

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    rmsSum += f.rms || 0;
    centroidSum += f.centroid || 0;
    if (f.pitch > 0) {
      voicedPitches.push(f.pitch);
    }
  }

  const meanRms = rmsSum / frames.length;
  const brightness = clamp(centroidSum / frames.length, 0, 1);
  const loudness = clamp(Math.round(meanRms * LOUDNESS_RMS_SCALE), 0, 100);

  // Count syllable-like loudness peaks with a 120ms refractory window
  const peakThreshold = 0.5 * meanRms + 0.01;
  let peakCount = 0;
  let lastPeakT = -Infinity;
  for (let i = 1; i < frames.length - 1; i++) {
    const prev = frames[i - 1].rms;
    const curr = frames[i].rms;
    const next = frames[i + 1].rms;
    const t = frames[i].t;
    if (curr > prev && curr >= next && curr > peakThreshold && t - lastPeakT >= PEAK_REFRACTORY_SEC) {
      peakCount++;
      lastPeakT = t;
    }
  }
  const tempo = Math.round((peakCount / duration) * 10) / 10;

  const lowVoice = voicedPitches.length < MIN_VOICED_FRAMES;
  let avgPitch = 165;
  let pitchLow = 165;
  let pitchHigh = 165;
  let rangeSemitones = 0;

  if (!lowVoice) {
    const sorted = voicedPitches.slice().sort((a, b) => a - b);
    avgPitch = Math.round(percentile(sorted, 0.5));
    pitchLow = percentile(sorted, 0.1);
    pitchHigh = percentile(sorted, 0.9);
    rangeSemitones = Math.max(0, Math.round(12 * Math.log2(Math.max(1, pitchHigh) / Math.max(1, pitchLow))));
  }

  const voice = classifyVoice({
    avgPitch,
    rangeSemitones,
    loudness,
    tempo,
    lowVoice,
  });

  const pitchSparkline = downsampleSeries(
    frames.map((f) => f.pitch || 0),
    SPARKLINE_POINTS
  );
  const loudnessSparkline = downsampleSeries(
    frames.map((f) => clamp((f.rms || 0) * LOUDNESS_RMS_SCALE, 0, 100)),
    SPARKLINE_POINTS
  );

  return {
    frameCount: frames.length,
    voicedCount: voicedPitches.length,
    duration,
    avgPitch,
    pitchLow: Math.round(pitchLow),
    pitchHigh: Math.round(pitchHigh),
    rangeSemitones,
    note: lowVoice ? '—' : noteName(avgPitch),
    loudness,
    tempo,
    brightness,
    lowVoice,
    voice,
    pitchSparkline,
    loudnessSparkline,
  };
}
