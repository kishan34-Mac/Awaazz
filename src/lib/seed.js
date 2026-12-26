import { hash32 } from './prng.js';

const MAX_SEED_MOD = 36 ** 6; // Fits cleanly into 6 base-36 uppercase chars

/**
 * Generates a random 16-bit salt using crypto when available.
 */
export function randomSalt16() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint16Array(1);
    crypto.getRandomValues(arr);
    return arr[0];
  }
  return Math.floor(Math.random() * 65536);
}

/**
 * Combines frame/analysis summary with a 16-bit salt into a deterministic poster seed.
 */
export function computeSeed(analysis, salt = randomSalt16()) {
  const summary =
    Math.round(analysis.avgPitch || 0) * 31 +
    Math.round(analysis.loudness || 0) * 17 +
    Math.round((analysis.tempo || 0) * 10) * 7 +
    Math.round((analysis.duration || 0) * 10);
  const combined = ((hash32(summary) & 0xffff0000) | (salt & 0xffff)) >>> 0;
  return hash32(combined);
}

/**
 * Formats a numeric seed as "AW-XXXXXX".
 */
export function formatSeed(seed) {
  const normalized = (Math.abs(seed >>> 0) % MAX_SEED_MOD) >>> 0;
  return 'AW-' + normalized.toString(36).toUpperCase().padStart(6, '0').slice(-6);
}

/**
 * Parses an "AW-xxxxxx" or raw base-36 string into a positive integer seed.
 * Returns null if invalid.
 */
export function parseSeed(input) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim().toUpperCase();
  if (!trimmed) return null;
  const code = trimmed.startsWith('AW-') ? trimmed.slice(3) : trimmed;
  if (!/^[0-9A-Z]{1,6}$/.test(code)) return null;
  const parsed = parseInt(code, 36);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed >>> 0;
}
