import { mulberry32 } from '../lib/prng.js';

let cachedTileCanvas = null;

/**
 * Generates and caches a 128x128 monochrome noise tile for subtle poster grain.
 * Falls back cleanly if document is unavailable.
 */
export function getGrainPattern(ctx, seed = 918273) {
  if (typeof document === 'undefined') return null;

  if (!cachedTileCanvas) {
    const size = 128;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d');
    if (!tctx) return null;

    const img = tctx.createImageData(size, size);
    const data = img.data;
    const rand = mulberry32(seed);

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(rand() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    tctx.putImageData(img, 0, 0);
    cachedTileCanvas = tile;
  }

  return ctx.createPattern(cachedTileCanvas, 'repeat');
}
