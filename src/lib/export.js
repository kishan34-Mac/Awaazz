import { drawPoster, POSTER_HEIGHT, POSTER_WIDTH } from '../art/drawPoster.js';
import { ensurePosterFonts } from './fonts.js';
import { formatSeed } from './seed.js';

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== 'function') {
      reject(new Error('Canvas toBlob is unavailable'));
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to encode PNG blob'));
      }
    }, 'image/png');
  });
}

/**
 * Renders a full-resolution 1080x1350 poster into an offscreen canvas and returns a PNG Blob + File.
 */
export async function renderPosterPngFile(frames, analysis, style, seed) {
  await ensurePosterFonts();

  const canvas = document.createElement('canvas');
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  drawPoster(ctx, frames, analysis, style, seed, POSTER_WIDTH, POSTER_HEIGHT, 1);

  const blob = await canvasToPngBlob(canvas);
  const seedCode = formatSeed(seed);
  const fileName = `awaaz-${seedCode}.png`;
  const file = typeof File !== 'undefined' ? new File([blob], fileName, { type: 'image/png' }) : null;

  return { blob, file, fileName, seedCode };
}

/**
 * Triggers a browser download for the rendered poster PNG.
 */
export async function downloadPosterPng(frames, analysis, style, seed) {
  const { blob, fileName } = await renderPosterPngFile(frames, analysis, style, seed);
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return fileName;
}

/**
 * Feature-detects Web Share API with file support.
 */
export function canShareFiles() {
  if (typeof navigator === 'undefined' || typeof File === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const probe = new File([new Uint8Array(1)], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Shares the rendered poster PNG using the native Web Share API.
 */
export async function sharePosterPng(frames, analysis, style, seed) {
  const { file } = await renderPosterPngFile(frames, analysis, style, seed);
  if (!file || !navigator.canShare?.({ files: [file] })) {
    throw new Error('File sharing is not supported');
  }
  await navigator.share({
    files: [file],
    title: 'AWAAZ',
    text: `${analysis.voice.name} — ${formatSeed(seed)}`,
  });
}
