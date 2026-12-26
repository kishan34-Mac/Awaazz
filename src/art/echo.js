import { mulberry32 } from '../lib/prng.js';
import { pitchToHue } from './palette.js';

const CENTER_X = 540;
const CENTER_Y = 610;
const RING_COUNT = 12;

/**
 * Draws 12 concentric rings whose radial wobble comes from per-band energies
 * and whose stroke hue comes from the j-th time slice's average pitch.
 */
export function drawEcho(ctx, frames, seed, progress = 1, liveTotalSlots = null) {
  if (!frames || frames.length < 2) return;

  const duration = Math.max(0.01, frames[frames.length - 1].t || frames.length / 60);
  const cutoffT = progress * duration;
  let limit = frames.length;
  if (progress < 1) {
    limit = 0;
    while (limit < frames.length && frames[limit].t <= cutoffT) {
      limit++;
    }
  }
  if (limit < 2) return;

  const rand = mulberry32(seed ^ 0x55aa33cc);
  const totalSlots = liveTotalSlots || frames.length;
  const isFull = progress >= 1 && !liveTotalSlots;

  // Compute average pitch for each of the 12 time slices
  const sliceHues = [];
  for (let j = 0; j < RING_COUNT; j++) {
    const start = Math.floor((j / RING_COUNT) * frames.length);
    const end = Math.max(start + 1, Math.floor(((j + 1) / RING_COUNT) * frames.length));
    let pitchSum = 0;
    let count = 0;
    for (let i = start; i < end && i < frames.length; i++) {
      if (frames[i].pitch > 0) {
        pitchSum += frames[i].pitch;
        count++;
      }
    }
    const avgSlicePitch = count > 0 ? pitchSum / count : 0;
    sliceHues.push(pitchToHue(avgSlicePitch));
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Downsample polyline step slightly if very dense for crisp 60fps curves
  const step = Math.max(1, Math.floor(totalSlots / 220));

  for (let j = 0; j < RING_COUNT; j++) {
    const baseRadius = 60 + j * 34;
    const bandIdx = Math.min(23, j * 2);
    const phaseShift = (rand() - 0.5) * 0.15;
    const alpha = Math.max(0.18, 0.86 - j * 0.056);
    const hue = sliceHues[j];
    const sat = hue === 270 ? 45 : 86;

    ctx.strokeStyle = `hsla(${hue}, ${sat}%, 64%, ${alpha})`;
    ctx.lineWidth = 1.5 + (1 - j / RING_COUNT) * 1.5;

    ctx.beginPath();
    let started = false;
    for (let i = 0; i < limit; i += step) {
      const f = frames[i];
      const theta = (i / Math.max(1, totalSlots)) * Math.PI * 2 - Math.PI / 2 + phaseShift;
      const bandEnergy = f.bands?.[bandIdx] ?? Math.min(1, (f.rms || 0) * 4);
      const wobble = bandEnergy * (22 + j * 2.4) + Math.max(f.rms || 0, 0.01) * 32;
      const r = baseRadius + wobble;
      const x = CENTER_X + Math.cos(theta) * r;
      const y = CENTER_Y + Math.sin(theta) * r;

      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }

    if (isFull && started) {
      ctx.closePath();
    }
    ctx.stroke();
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
