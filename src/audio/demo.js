import { mulberry32 } from '../lib/prng.js';
import { BAND_COUNT } from './fft.js';

export const DEMO_DEFAULT_SEED = 4827193;

/**
 * Generates a deterministic 10-second synthetic voice analysis (600 frames @ 60fps).
 * Models 5 expressive phrases with sine-modulated pitch (120-230Hz), syllable-like
 * loudness pulses (4-5/sec), and spectral centroid/band variation.
 */
export function generateDemoFrames(seed = DEMO_DEFAULT_SEED) {
  const rand = mulberry32(seed);
  const fps = 60;
  const duration = 10;
  const totalFrames = fps * duration;
  const basePitch = 148 + rand() * 34;
  const phraseRate = 0.5; // 5 phrases across 10s
  const syllableRate = 4.2 + rand() * 0.7;
  const phaseOffset = rand() * Math.PI * 2;
  const frames = [];

  for (let i = 0; i < totalFrames; i++) {
    const t = i / fps;
    const norm = t / duration;

    // 5 smooth phrases with brief breaths between them
    const phraseWave = Math.sin(t * Math.PI * 2 * phraseRate);
    const inPhrase = phraseWave > -0.68;

    const syllablePulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * syllableRate + phaseOffset);
    const macroRise = Math.sin(norm * Math.PI);
    const breathGate = inPhrase ? 1 : 0.08;

    const rawRms = inPhrase
      ? (0.045 + 0.105 * Math.pow(syllablePulse, 1.35)) * (0.72 + 0.28 * macroRise) + (rand() - 0.5) * 0.008
      : 0.004 + rand() * 0.004;
    const rms = Math.min(1, Math.max(0, rawRms * breathGate + (inPhrase ? 0.015 : 0)));

    // Pitch modulated between 120-230Hz across the 5 phrases
    let pitch = 0;
    if (inPhrase && rms > 0.018) {
      const contour =
        basePitch +
        32 * Math.sin(norm * Math.PI * 2 * 2.5 + 0.4) +
        18 * Math.sin(norm * Math.PI * 2 * 5 + phaseOffset) +
        (rand() - 0.5) * 3;
      pitch = Math.min(235, Math.max(118, contour));
    }

    const centroid = Math.min(
      1,
      Math.max(
        0.08,
        0.26 + 0.34 * syllablePulse * (inPhrase ? 1 : 0.2) + 0.16 * Math.sin(norm * Math.PI * 3.5) + (rand() - 0.5) * 0.04
      )
    );

    const bands = new Float32Array(BAND_COUNT);
    const harmonicCenter = pitch > 0 ? ((pitch - 110) / 130) * 6 + 3 : 2;
    for (let b = 0; b < BAND_COUNT; b++) {
      const dist1 = Math.abs(b - harmonicCenter);
      const dist2 = Math.abs(b - harmonicCenter * 2.1);
      const energy =
        (Math.exp(-(dist1 * dist1) / 8) * 0.85 + Math.exp(-(dist2 * dist2) / 14) * 0.55) *
        (0.25 + rms * 4.2) *
        (0.75 + 0.4 * centroid);
      bands[b] = Math.min(1, Math.max(0.01, energy + rand() * 0.04));
    }

    frames.push({ t, rms, pitch, centroid, bands });
  }

  return frames;
}
