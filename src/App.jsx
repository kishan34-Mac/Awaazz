import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyzeFrames } from './audio/analyze.js';
import { isMicSupported, startMicCapture } from './audio/capture.js';
import { DEMO_DEFAULT_SEED, generateDemoFrames } from './audio/demo.js';
import { decodeAudioFile } from './audio/fileDecode.js';
import { DebugPanel } from './components/DebugPanel.jsx';
import { ErrorCard } from './components/ErrorCard.jsx';
import { Hero } from './components/Hero.jsx';
import { RecordPanel } from './components/RecordPanel.jsx';
import { ResultPanel } from './components/ResultPanel.jsx';
import { Toast } from './components/Toast.jsx';
import { STRINGS } from './data/strings.js';
import { copyText } from './lib/clipboard.js';
import { canShareFiles, downloadPosterPng, sharePosterPng } from './lib/export.js';
import { areFontsReady, ensurePosterFonts } from './lib/fonts.js';
import { computeSeed, formatSeed, parseSeed } from './lib/seed.js';

const VALID_STYLES = new Set(['bloom', 'ribbon', 'echo']);

function readQueryFlags() {
  if (typeof window === 'undefined') {
    return { demo: false, style: 'bloom', seed: null, debug: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawStyle = (params.get('style') || '').toLowerCase();
  const style = VALID_STYLES.has(rawStyle) ? rawStyle : 'bloom';
  const rawSeed = params.get('seed');
  const seed = rawSeed ? parseSeed(rawSeed) : null;
  return {
    demo: params.get('demo') === '1',
    style,
    seed,
    debug: params.get('debug') === '1',
  };
}

export default function App() {
  const flags = useMemo(() => readQueryFlags(), []);
  const micSupported = useMemo(() => isMicSupported(), []);
  const shareSupported = useMemo(() => canShareFiles(), []);

  // Precompute deterministic demo data for Hero preview and ?demo=1
  const demoBundle = useMemo(() => {
    const frames = generateDemoFrames(DEMO_DEFAULT_SEED);
    const analysis = analyzeFrames(frames);
    const seed = flags.seed ?? computeSeed(analysis, 0x4a2f);
    return { frames, analysis, seed };
  }, [flags.seed]);

  const [screen, setScreen] = useState(flags.demo ? 'result' : 'idle');
  const [style, setStyle] = useState(flags.style);
  const [frames, setFrames] = useState(flags.demo ? demoBundle.frames : []);
  const [analysis, setAnalysis] = useState(flags.demo ? demoBundle.analysis : null);
  const [seed, setSeed] = useState(flags.demo ? demoBundle.seed : demoBundle.seed);
  const [errorKind, setErrorKind] = useState(null);

  // Live recording UI state
  const [elapsed, setElapsed] = useState(0);
  const [liveRms, setLiveRms] = useState(0);
  const [liveFrameCount, setLiveFrameCount] = useState(0);
  const [shortHint, setShortHint] = useState(false);

  // Export, toast, and diagnostics
  const [exporting, setExporting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [fontsReady, setFontsReady] = useState(() => areFontsReady());
  const [audioCtxState, setAudioCtxState] = useState('none');

  const captureRef = useRef(null);
  const liveFramesRef = useRef([]);
  const recordingLockRef = useRef(false);
  const permissionCancelledRef = useRef(false);
  const toastTimerRef = useRef(0);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3200);
  }, []);

  useEffect(() => {
    ensurePosterFonts().then((ready) => setFontsReady(ready));
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      captureRef.current?.cancel();
    };
  }, []);

  const finalizeAnalysis = useCallback(
    (capturedFrames, overrideSeed = null) => {
      setScreen('analyzing');
      const resultAnalysis = analyzeFrames(capturedFrames);
      const nextSeed = overrideSeed ?? flags.seed ?? computeSeed(resultAnalysis);
      setFrames(capturedFrames);
      setAnalysis(resultAnalysis);
      setSeed(nextSeed);
      setAudioCtxState('closed');
      setScreen('result');
    },
    [flags.seed]
  );

  const handleStartRecord = useCallback(async () => {
    if (recordingLockRef.current) return;
    recordingLockRef.current = true;
    permissionCancelledRef.current = false;
    setShortHint(false);
    setElapsed(0);
    setLiveRms(0);
    setLiveFrameCount(0);
    liveFramesRef.current = [];

    if (!micSupported) {
      recordingLockRef.current = false;
      setErrorKind('unsupported');
      setScreen('error');
      return;
    }

    setScreen('permission');
    setSeed(flags.seed ?? Math.floor(Date.now() % 0xffffff));

    const controller = await startMicCapture({
      maxDurationSec: STRINGS.recording.maxDurationSec,
      onPermissionGranted: () => {
        if (permissionCancelledRef.current) return;
        setScreen('recording');
        setAudioCtxState('running');
      },
      onFrame: (frame, currElapsed, allFrames) => {
        liveFramesRef.current = allFrames;
        setElapsed(currElapsed);
        setLiveRms(frame.rms);
        setLiveFrameCount(allFrames.length);
      },
      onComplete: (completedFrames) => {
        recordingLockRef.current = false;
        captureRef.current = null;
        finalizeAnalysis(completedFrames);
      },
      onError: (kind) => {
        recordingLockRef.current = false;
        captureRef.current = null;
        setAudioCtxState('closed');
        setErrorKind(kind);
        setScreen('error');
      },
      onTabHidden: () => {
        recordingLockRef.current = false;
        captureRef.current = null;
        setAudioCtxState('closed');
        setScreen('idle');
        showToast(STRINGS.toasts.tabHiddenCancelled);
      },
    });

    if (permissionCancelledRef.current) {
      controller?.cancel();
      recordingLockRef.current = false;
      captureRef.current = null;
      return;
    }

    if (controller) {
      captureRef.current = controller;
    } else {
      recordingLockRef.current = false;
    }
  }, [micSupported, flags.seed, finalizeAnalysis, showToast]);

  const handleStopRecord = useCallback(() => {
    const ctrl = captureRef.current;
    if (!ctrl) return;
    if (ctrl.getElapsed() < STRINGS.recording.minDurationSec) {
      setShortHint(true);
      return;
    }
    ctrl.stop();
  }, []);

  const handleCancelRecord = useCallback(() => {
    permissionCancelledRef.current = true;
    captureRef.current?.cancel();
    captureRef.current = null;
    recordingLockRef.current = false;
    setAudioCtxState('closed');
    setShortHint(false);
    setScreen('idle');
  }, []);

  const handleSelectFile = useCallback(
    async (file) => {
      if (!file) return;
      setScreen('analyzing');
      try {
        const decoded = await decodeAudioFile(file);
        finalizeAnalysis(decoded.frames);
      } catch (err) {
        const code = err?.code || 'file_decode';
        setErrorKind(code);
        setScreen('error');
      }
    },
    [finalizeAnalysis]
  );

  const handleRunDemo = useCallback(() => {
    const demoFrames = generateDemoFrames(DEMO_DEFAULT_SEED);
    finalizeAnalysis(demoFrames, flags.seed ?? demoBundle.seed);
  }, [finalizeAnalysis, flags.seed, demoBundle.seed]);

  const handleDownload = useCallback(async () => {
    if (!analysis) return;
    setExporting(true);
    try {
      await downloadPosterPng(frames, analysis, style, seed);
      setFontsReady(areFontsReady());
      showToast(STRINGS.toasts.downloaded);
    } catch {
      showToast(STRINGS.toasts.exportFailed);
    } finally {
      setExporting(false);
    }
  }, [frames, analysis, style, seed, showToast]);

  const handleShare = useCallback(async () => {
    if (!analysis) return;
    setExporting(true);
    try {
      await sharePosterPng(frames, analysis, style, seed);
      showToast(STRINGS.toasts.shared);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast(STRINGS.toasts.exportFailed);
      }
    } finally {
      setExporting(false);
    }
  }, [frames, analysis, style, seed, showToast]);

  const handleCopySeed = useCallback(async () => {
    const ok = await copyText(formatSeed(seed));
    showToast(ok ? STRINGS.toasts.seedCopied : STRINGS.toasts.copyFailed);
  }, [seed, showToast]);

  const handleApplySeed = useCallback(
    (nextSeed) => {
      setSeed(nextSeed);
      showToast(STRINGS.toasts.seedApplied);
    },
    [showToast]
  );

  const handleBackHome = useCallback(() => {
    handleCancelRecord();
    setErrorKind(null);
    setScreen('idle');
  }, [handleCancelRecord]);

  const handleRenderError = useCallback(() => {
    setErrorKind('render_error');
    setScreen('error');
  }, []);

  const liveAnalysisPreview = useMemo(
    () => ({
      avgPitch: 185,
      note: 'F#3',
      rangeSemitones: 8,
      loudness: Math.min(100, Math.round(liveRms * 400)),
      voice: { name: 'AWAAZ', description: '' },
    }),
    [liveRms]
  );

  return (
    <div className="app-shell">
      <div className="bg-blobs" aria-hidden="true">
        <div className="blob blob--pink" />
        <div className="blob blob--cyan" />
      </div>

      <header className="topbar">
        <button type="button" className="brand-btn" onClick={handleBackHome}>
          <span className="brand-mark" aria-hidden="true" />
          <span>{STRINGS.brand}</span>
        </button>
        <span className="topbar-meta">{STRINGS.tagline}</span>
      </header>

      <main className="main-stage">
        {screen === 'idle' && (
          <Hero
            style={style}
            onStyleChange={setStyle}
            micSupported={micSupported}
            onStartRecord={handleStartRecord}
            onSelectFile={handleSelectFile}
            onRunDemo={handleRunDemo}
            sampleFrames={demoBundle.frames}
            sampleAnalysis={demoBundle.analysis}
            sampleSeed={demoBundle.seed}
          />
        )}

        {screen === 'permission' && (
          <section className="center-stage">
            <div className="card status-card">
              <div className="spinner-ring" aria-hidden="true" />
              <h2 className="panel-title">{STRINGS.permission.title}</h2>
              <p className="panel-sub">{STRINGS.permission.body}</p>
              <button type="button" className="btn btn-secondary" onClick={handleCancelRecord}>
                {STRINGS.permission.cancel}
              </button>
            </div>
          </section>
        )}

        {screen === 'recording' && (
          <RecordPanel
            elapsed={elapsed}
            liveRms={liveRms}
            framesRef={liveFramesRef}
            frameCount={liveFrameCount}
            analysisPreview={liveAnalysisPreview}
            style={style}
            seed={seed}
            shortHint={shortHint}
            onStop={handleStopRecord}
            onCancel={handleCancelRecord}
          />
        )}

        {screen === 'analyzing' && (
          <section className="center-stage" aria-live="polite">
            <div className="card status-card">
              <div className="spinner-ring" aria-hidden="true" />
              <h2 className="panel-title">{STRINGS.analyzing.title}</h2>
              <p className="panel-sub">{STRINGS.analyzing.subtitle}</p>
            </div>
          </section>
        )}

        {screen === 'result' && analysis && (
          <ResultPanel
            frames={frames}
            analysis={analysis}
            style={style}
            seed={seed}
            canShare={shareSupported}
            exporting={exporting}
            onStyleChange={setStyle}
            onDownload={handleDownload}
            onShare={handleShare}
            onRecordAgain={handleBackHome}
            onCopySeed={handleCopySeed}
            onApplySeed={handleApplySeed}
            onRenderError={handleRenderError}
          />
        )}

        {screen === 'error' && (
          <ErrorCard
            errorKind={errorKind}
            onSelectFile={handleSelectFile}
            onRunDemo={handleRunDemo}
            onBackHome={handleBackHome}
          />
        )}
      </main>

      <footer className="site-footer">
        <span className="mono-label">{STRINGS.footer.heading}</span>
        <div className="footer-grid">
          {STRINGS.footer.bullets.map((item) => (
            <div key={item.label} className="footer-item">
              <h3 className="footer-item-title">{item.label}</h3>
              <p className="footer-item-text">{item.text}</p>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>{STRINGS.footer.privacy}</span>
          <span className="mono-label">{STRINGS.footer.badge}</span>
        </div>
      </footer>

      <Toast message={toastMsg} />

      <DebugPanel
        visible={flags.debug}
        screen={screen}
        style={style}
        seed={seed}
        analysis={analysis}
        frameCount={liveFrameCount}
        fontsReady={fontsReady}
        audioContextState={audioCtxState}
      />
    </div>
  );
}
