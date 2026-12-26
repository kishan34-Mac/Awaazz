# AWAAZ — Voice-to-Poster Generative Art

AWAAZ is a 100% frontend-only web application built with React 18 and Vite that transforms 10 seconds of your voice (microphone, uploaded audio file, or built-in demo voice) into a unique `1080×1350` generative art poster.

## Setup & Commands

```bash
npm install
npm run dev      # Start local dev server (localhost works for mic access)
npm run build    # Build production bundle to dist/
npm run preview  # Preview production build locally
```

## How It Works

1. **Capture or Upload**: Live microphone input uses `navigator.mediaDevices.getUserMedia` with Web Audio `AnalyserNode`; uploaded audio files (WAV, MP3, M4A, OGG) are decoded locally via `AudioContext.decodeAudioData` and windowed with a hand-written radix-2 Cooley-Tukey FFT.
2. **Pitch & Rhythm Analysis**: Fundamental frequency (`70–500 Hz`) is computed via DC-removed normalized autocorrelation with parabolic interpolation and a 5-frame median filter. Spectral centroid (`0–6000 Hz`), 24 log-spaced frequency bands, loudness, and syllable-like tempo peaks classify the voice into one of 7 archetypes.
3. **Pure 2D Canvas Renderer**: Three deterministic generative styles (`Bloom`, `Ribbon`, `Echo`) render onto a dark `#0c0a16` `1080×1350` poster canvas driven by `mulberry32(seed)`.

## URL Debug & Test Flags

Append query parameters to the URL to test specific states:

- `?demo=1` — Skips the hero screen and opens the result view using the built-in demo voice.
- `?style=bloom|ribbon|echo` — Preselects the generative style (for example, `?demo=1&style=ribbon`).
- `?seed=AW-0K3F9Z` — Applies a fixed seed code (`AW-xxxxxx` or raw base-36) for reproducible output.
- `?debug=1` — Displays an overlay with frame count, voiced frames, average pitch, loudness, tempo, font-readiness status, and `AudioContext` state.

## Deployment

Deploy directly to Vercel (or any static host) with zero configuration:

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**: None required

Live microphone access requires a secure origin (`https://`), which Vercel provides automatically (`http://localhost` also works during local development).

## Privacy

All audio capture, FFT analysis, pitch tracking, and poster PNG rendering run strictly inside the browser. No audio data, transcripts, or images are uploaded to any server, and no third-party analytics or API keys are used.
