import { drawBloom, drawBloomSegment } from './bloom.js';
import { drawEcho } from './echo.js';
import { getGrainPattern } from './grain.js';
import { drawOverlay } from './overlay.js';
import { pitchToHue } from './palette.js';
import { drawRibbon } from './ribbon.js';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1350;

const BG_COLOR = '#0c0a16';
const CENTER_X = 540;
const CENTER_Y = 610;

/**
 * Draws the dark canvas background, center radial glow, and faint grain tile.
 */
export function drawPosterBackground(ctx, avgPitch, w = POSTER_WIDTH, h = POSTER_HEIGHT) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, w, h);

  const hue = pitchToHue(avgPitch);
  const sat = hue === 270 ? 45 : 85;
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, 20, CENTER_X, CENTER_Y, 540);
  glow.addColorStop(0, `hsla(${hue}, ${sat}%, 58%, 0.22)`);
  glow.addColorStop(0.5, `hsla(${hue}, ${sat}%, 46%, 0.08)`);
  glow.addColorStop(1, 'rgba(12, 10, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const grain = getGrainPattern(ctx);
  if (grain) {
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

/**
 * Pure poster renderer. Draws background, generative style layer, and typography overlay.
 * Scales logically from 1080x1350 onto any target canvas dimensions (w, h).
 */
export function drawPoster(
  ctx,
  frames,
  analysis,
  style = 'bloom',
  seed = 1,
  w = POSTER_WIDTH,
  h = POSTER_HEIGHT,
  progress = 1,
  options = {}
) {
  ctx.save();
  const scaleX = w / POSTER_WIDTH;
  const scaleY = h / POSTER_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  drawPosterBackground(ctx, analysis?.avgPitch || 0, POSTER_WIDTH, POSTER_HEIGHT);

  const safeFrames = frames && frames.length > 0 ? frames : [];
  const liveSlots = options.liveTotalSlots || null;

  if (style === 'ribbon') {
    drawRibbon(ctx, safeFrames, seed, progress, liveSlots);
  } else if (style === 'echo') {
    drawEcho(ctx, safeFrames, seed, progress, liveSlots);
  } else {
    drawBloom(ctx, safeFrames, seed, progress, liveSlots);
  }

  drawOverlay(ctx, analysis, seed, POSTER_WIDTH, POSTER_HEIGHT, options);
  ctx.restore();
}

/**
 * Incremental frame renderer used during live microphone recording for Bloom
 * so only new frames are painted onto a persistent offscreen buffer.
 */
export function drawPosterBloomIncremental(ctx, frames, seed, startIdx, endIdx, liveTotalSlots) {
  drawBloomSegment(ctx, frames, seed, {
    startIdx,
    endIdx,
    totalSlots: liveTotalSlots,
    drawRing: true,
  });
}
