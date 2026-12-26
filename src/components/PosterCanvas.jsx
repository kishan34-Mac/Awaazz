import { useEffect, useRef, useState } from 'react';
import {
  POSTER_HEIGHT,
  POSTER_WIDTH,
  drawPoster,
  drawPosterBackground,
  drawPosterBloomIncremental,
} from '../art/drawPoster.js';
import { drawOverlay } from '../art/overlay.js';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return reduced;
}

export function PosterCanvas({
  frames,
  framesRef,
  analysis,
  style,
  seed,
  growing = false,
  progress = 1,
  liveTotalSlots = 600,
  frameCount = 0,
  className = '',
  ariaLabel = 'Generative voice poster',
  onRenderError,
}) {
  const canvasRef = useRef(null);
  const offscreenRef = useRef(null);
  const bloomStateRef = useRef({ seed: null, style: null, drawnCount: 0 });
  const [canvasSize, setCanvasSize] = useState({ width: 480, height: 600 });
  const [renderFailed, setRenderFailed] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  // Fit backing store smoothly on resize without re-analyzing audio
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reset incremental offscreen buffer whenever a fresh recording session starts
  useEffect(() => {
    if (!growing) {
      bloomStateRef.current = { seed: null, style: null, drawnCount: 0 };
    }
  }, [growing, seed]);

  useEffect(() => {
    if (growing && reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    const targetW = Math.max(1, Math.round(canvasSize.width * dpr));
    const targetH = Math.max(1, Math.round(canvasSize.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setRenderFailed(true);
      onRenderError?.(new Error('Canvas 2D unavailable'));
      return;
    }

    try {
      const activeFrames = framesRef ? framesRef.current : frames;

      if (growing) {
        // Persistent offscreen 1080x1350 buffer for smooth >=30fps live recording growth
        if (!offscreenRef.current) {
          const off = document.createElement('canvas');
          off.width = POSTER_WIDTH;
          off.height = POSTER_HEIGHT;
          offscreenRef.current = off;
        }
        const off = offscreenRef.current;
        const offCtx = off.getContext('2d');
        if (!offCtx) throw new Error('Offscreen 2D context unavailable');

        if (style === 'bloom') {
          const bs = bloomStateRef.current;
          if (bs.seed !== seed || bs.style !== style || frameCount < bs.drawnCount) {
            drawPosterBackground(offCtx, analysis?.avgPitch || 0, POSTER_WIDTH, POSTER_HEIGHT);
            bs.seed = seed;
            bs.style = style;
            bs.drawnCount = 0;
          }
          if (frameCount > bs.drawnCount) {
            drawPosterBloomIncremental(offCtx, activeFrames, seed, bs.drawnCount, frameCount, liveTotalSlots);
            bs.drawnCount = frameCount;
          }
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(off, 0, 0, targetW, targetH);

          ctx.save();
          ctx.setTransform(targetW / POSTER_WIDTH, 0, 0, targetH / POSTER_HEIGHT, 0, 0);
          drawOverlay(ctx, analysis, seed, POSTER_WIDTH, POSTER_HEIGHT, { liveRecording: true });
          ctx.restore();
        } else {
          drawPoster(offCtx, activeFrames, analysis, style, seed, POSTER_WIDTH, POSTER_HEIGHT, progress, {
            liveRecording: true,
            liveTotalSlots,
          });
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(off, 0, 0, targetW, targetH);
        }
      } else {
        drawPoster(ctx, activeFrames, analysis, style, seed, targetW, targetH, 1, {
          liveRecording: false,
        });
      }
    } catch (err) {
      setRenderFailed(true);
      onRenderError?.(err);
    }
  }, [
    frames,
    framesRef,
    analysis,
    style,
    seed,
    growing,
    progress,
    liveTotalSlots,
    frameCount,
    canvasSize,
    reducedMotion,
    onRenderError,
  ]);

  if (growing && reducedMotion) {
    return (
      <div className={`poster-frame poster-frame--reduced ${className}`}>
        <div className="poster-reduced-inner">
          <span className="mono-label">AWAAZ</span>
          <p>Recording in progress — your poster will appear as soon as capture finishes.</p>
        </div>
      </div>
    );
  }

  if (renderFailed) {
    return (
      <div className={`poster-frame poster-frame--error ${className}`}>
        <div className="poster-reduced-inner">
          <span className="mono-label">RENDER NOTICE</span>
          <p>Could not draw the poster preview in this browser context.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`poster-frame ${className}`}>
      <canvas ref={canvasRef} className="poster-canvas" role="img" aria-label={ariaLabel} />
    </div>
  );
}
