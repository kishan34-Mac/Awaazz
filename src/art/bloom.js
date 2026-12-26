import { mulberry32 } from '../lib/prng.js';
import { averageBandEnergy, frameColor } from './palette.js';

const CENTER_X = 540;
const CENTER_Y = 610;
const BASE_R = 70;

/**
 * Draws a subset (or all) of Bloom petals and tip dots.
 * Supports incremental drawing [startIdx, endIdx) for live 60fps recording growth.
 */
export function drawBloomSegment(
  ctx,
  frames,
  seed,
  { startIdx = 0, endIdx = frames.length, totalSlots = frames.length, drawRing = true } = {}
) {
  const count = Math.max(1, totalSlots);
  const rand = mulberry32(seed ^ 0x13579bdf);

  // Advance PRNG deterministically up to startIdx so incremental calls match full draws
  for (let i = 0; i < startIdx; i++) {
    rand();
    rand();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';

  const tips = [];
  for (let i = startIdx; i < endIdx && i < frames.length; i++) {
    const f = frames[i];
    const sign = rand() > 0.5 ? 1 : -1;
    const jitter = (rand() - 0.5) * 0.015;
    const theta = (i / count) * Math.PI * 2 - Math.PI / 2 + jitter;

    const rmsEff = Math.max(f.rms || 0, 0.012);
    const r = BASE_R + Math.pow(rmsEff, 0.7) * 420;
    const bandEnergy = averageBandEnergy(f);
    const centroidOffset = sign * ((f.centroid || 0.2) * 60);

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const perpX = -sinT;
    const perpY = cosT;

    const x0 = CENTER_X + cosT * BASE_R;
    const y0 = CENTER_Y + sinT * BASE_R;
    const x1 = CENTER_X + cosT * r;
    const y1 = CENTER_Y + sinT * r;
    const midR = (BASE_R + r) * 0.52;
    const cx = CENTER_X + cosT * midR + perpX * centroidOffset;
    const cy = CENTER_Y + sinT * midR + perpY * centroidOffset;

    ctx.strokeStyle = frameColor(f, 0.35);
    ctx.lineWidth = 1 + bandEnergy * 5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    tips.push({ x: x1, y: y1, f, bandEnergy });
  }

  // Second layer: glowing tip dots
  for (let i = 0; i < tips.length; i++) {
    const { x, y, f, bandEnergy } = tips[i];
    const dotR = 2 + bandEnergy * 3;
    ctx.fillStyle = frameColor(f, 0.78);
    ctx.beginPath();
    ctx.arc(x, y, dotR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'source-over';

  if (drawRing) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 66, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBloom(ctx, frames, seed, progress = 1, liveTotalSlots = null) {
  if (!frames || frames.length === 0) return;
  const duration = Math.max(0.01, frames[frames.length - 1].t || frames.length / 60);
  const cutoffT = progress * duration;
  let endIdx = frames.length;
  if (progress < 1) {
    endIdx = 0;
    while (endIdx < frames.length && frames[endIdx].t <= cutoffT) {
      endIdx++;
    }
  }
  const totalSlots = liveTotalSlots || frames.length;
  drawBloomSegment(ctx, frames, seed, { startIdx: 0, endIdx, totalSlots, drawRing: true });
}
