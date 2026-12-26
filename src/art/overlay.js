import { formatSeed } from '../lib/seed.js';

const PADDING_X = 88;
const MAX_TITLE_WIDTH = 880;

function drawSpacedMono(ctx, text, x, y, letterSpacingPx) {
  if ('letterSpacing' in ctx) {
    ctx.save();
    ctx.letterSpacing = `${letterSpacingPx}px`;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  let cursor = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + letterSpacingPx;
  }
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const candidate = current ? `${current} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = words[i];
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws the poster typography overlay on top of the generative artwork.
 */
export function drawOverlay(ctx, analysis, seed, w, h, options = {}) {
  const seedCode = formatSeed(seed);
  const dateStr = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
    .format(new Date())
    .toUpperCase();

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.textBaseline = 'alphabetic';

  // Top-left brand mark in JetBrains Mono 28px with 0.2em letter-spacing
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  drawSpacedMono(ctx, 'AWAAZ', PADDING_X, 94, 5.6);

  // Top-right date in JetBrains Mono
  ctx.fillStyle = 'rgba(255, 255, 255, 0.54)';
  ctx.font = '400 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(dateStr, w - PADDING_X, 92);

  if (options.liveRecording) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CAPTURING VOICE...', PADDING_X, h - 104);
    ctx.restore();
    return;
  }

  // Subtle bottom dark scrim so light text remains legible over large blooms
  const scrim = ctx.createLinearGradient(0, h - 380, 0, h);
  scrim.addColorStop(0, 'rgba(12, 10, 22, 0)');
  scrim.addColorStop(0.55, 'rgba(12, 10, 22, 0.65)');
  scrim.addColorStop(1, 'rgba(12, 10, 22, 0.92)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h - 380, w, 380);

  const voiceName = analysis?.voice?.name || 'Calm River';
  const voiceDesc = analysis?.voice?.description || 'Balanced, natural, and smoothly flowing.';

  // Auto-fit voice name from 120px down to 64px within 880px width
  let titleSize = 120;
  ctx.textAlign = 'left';
  while (titleSize > 64) {
    ctx.font = `800 ${titleSize}px "Bricolage Grotesque", "Anek Devanagari", sans-serif`;
    if (ctx.measureText(voiceName).width <= MAX_TITLE_WIDTH) {
      break;
    }
    titleSize -= 4;
  }

  const footerY = h - 78;
  ctx.font = '500 34px "Bricolage Grotesque", "Anek Devanagari", sans-serif';
  const descLines = wrapTextLines(ctx, voiceDesc, MAX_TITLE_WIDTH);
  const descLineHeight = 44;
  const descBlockHeight = descLines.length * descLineHeight;

  const statsY = footerY;
  const descBottomY = statsY - 52;
  const descTopY = descBottomY - Math.max(0, descLines.length - 1) * descLineHeight;
  const titleY = descTopY - (descBlockHeight > 0 ? 48 : 36);

  // Voice name
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${titleSize}px "Bricolage Grotesque", "Anek Devanagari", sans-serif`;
  ctx.fillText(voiceName, PADDING_X, titleY);

  // Description line(s) at 70% alpha
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '500 34px "Bricolage Grotesque", "Anek Devanagari", sans-serif';
  for (let i = 0; i < descLines.length; i++) {
    ctx.fillText(descLines[i], PADDING_X, descTopY + i * descLineHeight);
  }

  // Footer row of 3 stats in mono
  const pitchText = `${analysis?.avgPitch ?? 165} Hz · ${analysis?.note ?? '—'}`;
  const rangeText = `${analysis?.rangeSemitones ?? 0} st`;
  const volText = `${analysis?.loudness ?? 0} vol`;
  const statsRow = `${pitchText}    ${rangeText}    ${volText}`;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.font = '400 24px "JetBrains Mono", monospace';
  ctx.fillText(statsRow, PADDING_X, statsY);

  // Seed code bottom-right in mono 22px at 50% alpha
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(seedCode, w - PADDING_X, statsY);

  ctx.restore();
}
