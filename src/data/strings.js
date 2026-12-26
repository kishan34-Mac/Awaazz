export const STRINGS = {
  brand: 'AWAAZ',
  tagline: 'Voice to Poster',

  hero: {
    eyebrow: '10 SECONDS · IN YOUR BROWSER',
    titleBefore: 'Your voice, ',
    titleGradient: 'turned into art',
    titleAfter: '.',
    subtitle:
      'Speak, hum, or sing anything for 10 seconds. AWAAZ turns your voice into a one-of-a-kind poster that belongs only to you.',
    recordBtn: '🎙️ Record',
    uploadBtn: '📁 Upload audio file',
    demoBtn: 'Try with Demo voice',
    dropHint: 'Or drop a WAV, MP3, M4A, or OGG file anywhere here',
    privacy: 'Your recording stays inside your browser — nothing is ever uploaded.',
    sampleCaption: 'LIVE PREVIEW · DEMO VOICE',
    noMicNote: 'Microphone access is unavailable in this browser. Upload an audio file or try the Demo voice.',
  },

  styles: {
    label: 'ART STYLE',
    options: [
      { id: 'bloom', label: 'Bloom' },
      { id: 'ribbon', label: 'Ribbon' },
      { id: 'echo', label: 'Echo' },
    ],
  },

  permission: {
    title: 'Allow microphone access',
    body: 'Click "Allow" in your browser prompt so AWAAZ can listen for 10 seconds. Audio is analyzed live and never leaves your device.',
    cancel: 'Cancel',
  },

  recording: {
    badge: 'LISTENING',
    title: 'Speak or hum freely',
    subtitle: 'Your poster grows in real time as your voice fills the frame.',
    reducedMotionNote: 'Reduced motion is active — your poster will appear as soon as recording finishes.',
    levelLabel: 'LEVEL',
    stopBtn: 'Stop',
    cancelBtn: 'Cancel',
    tooShortHint: 'Keep speaking a bit longer — at least 3 seconds.',
    minDurationSec: 3,
    maxDurationSec: 10,
  },

  analyzing: {
    title: 'Composing your poster…',
    subtitle: 'Mapping pitch, rhythm, and overtones onto canvas.',
  },

  result: {
    eyebrow: 'YOUR VOICE POSTER',
    lowVoiceNote: 'Low voice level detected — try speaking a bit closer to the mic for richer pitch colours.',
    stats: {
      pitch: 'Average pitch',
      range: 'Range',
      loudness: 'Loudness',
      tempo: 'Tempo',
    },
    units: {
      semitones: 'st',
      perSec: '/s',
      outOf100: '/ 100',
    },
    sparklines: {
      pitch: 'PITCH CONTOUR',
      loudness: 'LOUDNESS',
    },
    actions: {
      download: 'Download PNG',
      exporting: 'Preparing PNG…',
      share: 'Share',
      recordAgain: 'Record again',
      copySeed: 'Copy seed',
    },
    seedInput: {
      label: 'Poster from seed',
      placeholder: 'AW-XXXXXX',
      apply: 'Apply',
      invalid: 'Enter a valid seed like AW-0K3F9Z or a 1–6 char base-36 code.',
    },
  },

  errors: {
    micDeniedTitle: 'Microphone permission was not granted',
    micDeniedBody: 'You can still create a poster right away by uploading an audio clip or trying the built-in Demo voice.',
    noMicTitle: 'No microphone found',
    noMicBody: 'We could not detect a microphone on this device. Upload an audio file or try the Demo voice instead.',
    unsupportedTitle: 'Microphone is not supported here',
    unsupportedBody: 'This browser does not support live microphone capture. You can upload an audio file or use the Demo voice.',
    fileDecodeTitle: 'Could not read this audio file',
    fileDecodeBody: 'Try a WAV, MP3, M4A, or OGG file that is at least 2 seconds long.',
    fileTooShortTitle: 'Audio clip is too short',
    fileTooShortBody: 'Please choose an audio clip that is at least 2 seconds long.',
    renderTitle: 'Something went wrong rendering the poster',
    renderBody: 'Try switching styles or generating again with a new seed.',
    uploadOption: 'Upload audio file',
    demoOption: 'Demo voice',
    backHome: 'Back to start',
  },

  toasts: {
    seedCopied: 'Seed copied to clipboard',
    copyFailed: 'Could not copy automatically — copy from the seed field',
    downloaded: 'Poster PNG downloaded',
    exportFailed: 'Could not export PNG in this browser',
    shared: 'Poster shared',
    tabHiddenCancelled: 'Recording stopped because the browser tab was switched',
    seedApplied: 'Poster updated from seed',
  },

  footer: {
    heading: 'HOW YOUR VOICE BECOMES ART',
    bullets: [
      { label: 'Pitch → Colour', text: 'Lower notes glow pink and magenta; higher notes shift to violet and cyan.' },
      { label: 'Volume → Size', text: 'Louder moments stretch petals, ribbons, and wave peaks further outward.' },
      { label: 'Brightness → Texture', text: 'Crisper overtones bend curves and enrich fine radial detail.' },
    ],
    privacy: '100% private — audio stays in your browser.',
    badge: 'Frontend only · Zero uploads',
  },
};
