import { computeSpectrumFromByteFreq, getBandRanges } from './fft.js';
import { detectPitch, smoothPitches } from './pitch.js';

const FFT_SIZE = 2048;

export function isMicSupported() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const hasMedia = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  return hasMedia && Boolean(AudioCtx);
}

function classifyMicError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'mic_denied';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'no_mic';
  }
  return 'mic_denied';
}

/**
 * Starts live microphone capture with AnalyserNode at ~60fps.
 * Ensures all tracks, nodes, rAF loops, and AudioContext are cleaned up on every exit path.
 */
export async function startMicCapture({
  maxDurationSec = 10,
  onPermissionGranted,
  onFrame,
  onComplete,
  onError,
  onTabHidden,
}) {
  if (!isMicSupported()) {
    onError?.('unsupported');
    return null;
  }

  let stream = null;
  let audioCtx = null;
  let source = null;
  let analyser = null;
  let rafId = 0;
  let stopped = false;
  let startTime = 0;
  const frames = [];

  const cleanup = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility);
    }
    try {
      if (source) source.disconnect();
    } catch {
      // Ignore disconnect errors during teardown
    }
    try {
      if (analyser) analyser.disconnect();
    } catch {
      // Ignore disconnect errors during teardown
    }
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      stream = null;
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    source = null;
    analyser = null;
  };

  const finish = (cancelled) => {
    if (stopped) return;
    stopped = true;
    const elapsed = startTime ? (performance.now() - startTime) / 1000 : 0;
    cleanup();
    if (!cancelled) {
      smoothPitches(frames);
      onComplete?.(frames, elapsed);
    }
  };

  const handleVisibility = () => {
    if (typeof document !== 'undefined' && document.hidden && !stopped) {
      stopped = true;
      cleanup();
      onTabHidden?.();
    }
  };

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (err) {
    cleanup();
    onError?.(classifyMicError(err));
    return null;
  }

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    analyser.smoothingTimeConstant = 0.2;
    source.connect(analyser);

    const timeData = new Float32Array(FFT_SIZE);
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const pitchScratch = new Float32Array(FFT_SIZE);
    const bandRanges = getBandRanges(FFT_SIZE, audioCtx.sampleRate);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    startTime = performance.now();
    onPermissionGranted?.();

    const tick = () => {
      if (stopped || !analyser || !audioCtx) return;

      const elapsed = (performance.now() - startTime) / 1000;
      analyser.getFloatTimeDomainData(timeData);
      analyser.getByteFrequencyData(freqData);

      const { rms, pitch } = detectPitch(timeData, audioCtx.sampleRate, pitchScratch);
      const { centroid, bands } = computeSpectrumFromByteFreq(
        freqData,
        audioCtx.sampleRate,
        FFT_SIZE,
        bandRanges
      );

      const frame = {
        t: Math.min(maxDurationSec, elapsed),
        rms,
        pitch,
        centroid,
        bands,
      };
      frames.push(frame);
      onFrame?.(frame, elapsed, frames);

      if (elapsed >= maxDurationSec) {
        finish(false);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return {
      stop: () => finish(false),
      cancel: () => finish(true),
      getElapsed: () => (startTime ? (performance.now() - startTime) / 1000 : 0),
      getAudioContextState: () => (audioCtx ? audioCtx.state : 'closed'),
    };
  } catch {
    cleanup();
    onError?.('unsupported');
    return null;
  }
}
