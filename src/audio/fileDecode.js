import { computeSpectrumFromTimeDomain, createHannWindow, getBandRanges } from './fft.js';
import { detectPitch, smoothPitches } from './pitch.js';

const WINDOW_SIZE = 2048;
const MAX_DURATION_SEC = 10;
const MIN_DURATION_SEC = 2;

function decodeBufferCompat(audioCtx, arrayBuffer) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const onSuccess = (decoded) => {
      if (!settled) {
        settled = true;
        resolve(decoded);
      }
    };
    const onFail = (err) => {
      if (!settled) {
        settled = true;
        reject(err || new Error('decodeAudioData failed'));
      }
    };

    try {
      const maybePromise = audioCtx.decodeAudioData(arrayBuffer, onSuccess, onFail);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(onSuccess, onFail);
      }
    } catch (err) {
      onFail(err);
    }
  });
}

function mixToMono(audioBuffer, maxSamples) {
  const channels = audioBuffer.numberOfChannels;
  const length = Math.min(audioBuffer.length, maxSamples);
  const mono = new Float32Array(length);

  for (let ch = 0; ch < channels; ch++) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      mono[i] += channelData[i] / channels;
    }
  }
  return mono;
}

/**
 * Decodes an uploaded audio file in the browser, clamps to 2-10s,
 * and converts it into the standard ~60fps frame array via hand-written radix-2 FFT.
 */
export async function decodeAudioFile(file) {
  const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioCtx) {
    const err = new Error('AudioContext unsupported');
    err.code = 'unsupported';
    throw err;
  }

  let audioCtx = null;
  try {
    const arrayBuffer = await file.arrayBuffer();
    audioCtx = new AudioCtx();
    const decoded = await decodeBufferCompat(audioCtx, arrayBuffer);

    if (!decoded || decoded.duration < MIN_DURATION_SEC) {
      const err = new Error('Audio clip is shorter than 2 seconds');
      err.code = 'file_too_short';
      throw err;
    }

    const sampleRate = decoded.sampleRate;
    const duration = Math.min(decoded.duration, MAX_DURATION_SEC);
    const maxSamples = Math.min(decoded.length, Math.floor(duration * sampleRate));
    const mono = mixToMono(decoded, maxSamples);

    // Hop size ~735 samples at 44.1kHz (~60fps)
    const hop = Math.max(1, Math.round(sampleRate / 60));
    const scratch = {
      re: new Float32Array(WINDOW_SIZE),
      im: new Float32Array(WINDOW_SIZE),
      win: createHannWindow(WINDOW_SIZE),
      mags: new Float32Array(WINDOW_SIZE >> 1),
      bandRanges: getBandRanges(WINDOW_SIZE, sampleRate),
    };
    const pitchScratch = new Float32Array(WINDOW_SIZE);
    const windowSlice = new Float32Array(WINDOW_SIZE);

    const frames = [];
    for (let start = 0; start < mono.length; start += hop) {
      windowSlice.fill(0);
      const copyLen = Math.min(WINDOW_SIZE, mono.length - start);
      windowSlice.set(mono.subarray(start, start + copyLen));

      const { rms, pitch } = detectPitch(windowSlice, sampleRate, pitchScratch);
      const { centroid, bands } = computeSpectrumFromTimeDomain(windowSlice, sampleRate, scratch);

      frames.push({
        t: Math.min(duration, start / sampleRate),
        rms,
        pitch,
        centroid,
        bands,
      });
    }

    smoothPitches(frames);
    return { frames, duration };
  } catch (err) {
    if (err && err.code) throw err;
    const decodeErr = new Error('Unable to decode audio file');
    decodeErr.code = 'file_decode';
    throw decodeErr;
  } finally {
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
  }
}
