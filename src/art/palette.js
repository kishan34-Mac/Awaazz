import { clamp, hzToMidi } from '../lib/notes.js';

/**
 * Maps pitch (Hz) and RMS energy to an HSL color string.
 * Unvoiced frames use a neutral violet hue (270) at lower saturation.
 */
export function frameColor(frame, alpha = 1) {
  const rms = frame?.rms || 0;
  const lightness = Math.round(55 + clamp(rms * 3.5, 0, 1) * 17); // 55%..72%

  if (!frame || !frame.pitch || frame.pitch <= 0) {
    return `hsla(270, 38%, ${lightness}%, ${alpha})`;
  }

  const midi = hzToMidi(frame.pitch);
  const hue = Math.round(330 - clamp((midi - 40) / (84 - 40), 0, 1) * 250);
  return `hsla(${hue}, 85%, ${lightness}%, ${alpha})`;
}

/**
 * Maps an arbitrary pitch (Hz) to its numeric hue in [80..330].
 */
export function pitchToHue(hz) {
  if (!hz || hz <= 0) return 270;
  const midi = hzToMidi(hz);
  return Math.round(330 - clamp((midi - 40) / (84 - 40), 0, 1) * 250);
}

/**
 * Computes average energy across the 24 frequency bands of a frame.
 */
export function averageBandEnergy(frame) {
  const bands = frame?.bands;
  if (!bands || bands.length === 0) return clamp((frame?.rms || 0) * 3, 0, 1);
  let sum = 0;
  for (let i = 0; i < bands.length; i++) {
    sum += bands[i];
  }
  return sum / bands.length;
}
