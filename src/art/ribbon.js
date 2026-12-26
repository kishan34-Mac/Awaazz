import { mulberry32 } from '../lib/prng.js';
import { frameColor } from './palette.js';

const CENTER_X = 540;
const CENTER_Y = 610;

/**
 * Draws 3 layered closed conic-gradient ribbons around the center using thin triangle strips.
 */
export function drawRibbon(ctx, frames, seed, progress = 1, liveTotalSlots = null) {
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

  const rand = mulberry32(seed ^ 0x2468ace0);
  const totalSlots = liveTotalSlots || frames.length;
  const isFull = progress >= 1 && !liveTotalSlots;

  const layers = [0, 1, 2].map((layerIdx) => ({
    base: 140 + layerIdx * 92 + (rand() - 0.5) * 20,
    thickness: 46 + layerIdx * 18,
    k: 2 + Math.floor(rand() * 5) + layerIdx,
    phase: rand() * Math.PI * 2,
    amp: 26 + rand() * 36,
    rmsGain: 230 + layerIdx * 45,
  }));

  ctx.save();

  for (let l = 0; l < layers.length; l++) {
    const layer = layers[l];
    ctx.globalCompositeOperation = 'lighter';

    const pointsInner = [];
    const pointsOuter = [];
    const colors = [];

    for (let i = 0; i < limit; i++) {
      const f = frames[i];
      const theta = (i / Math.max(1, totalSlots)) * Math.PI * 2 - Math.PI / 2;
      const rmsDisp = Math.pow(Math.max(f.rms || 0, 0.01), 0.72) * layer.rmsGain;
      const wave = Math.sin(theta * layer.k + layer.phase) * layer.amp;
      const centroidThick = (f.centroid || 0.25) * 42;

      const rMid = layer.base + rmsDisp + wave;
      const halfW = (layer.thickness + centroidThick) * 0.5;
      const rIn = Math.max(42, rMid - halfW);
      const rOut = Math.min(500, rMid + halfW);

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      pointsInner.push({ x: CENTER_X + cosT * rIn, y: CENTER_Y + sinT * rIn });
      pointsOuter.push({ x: CENTER_X + cosT * rOut, y: CENTER_Y + sinT * rOut });
      colors.push(frameColor(f, 0.5));
    }

    const segmentCount = isFull ? limit : limit - 1;
    for (let i = 0; i < segmentCount; i++) {
      const next = (i + 1) % limit;
      const inA = pointsInner[i];
      const outA = pointsOuter[i];
      const inB = pointsInner[next];
      const outB = pointsOuter[next];

      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(inA.x, inA.y);
      ctx.lineTo(outA.x, outA.y);
      ctx.lineTo(outB.x, outB.y);
      ctx.lineTo(inB.x, inB.y);
      ctx.closePath();
      ctx.fill();
    }

    // Reset blend mode after each layer as specified
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}
