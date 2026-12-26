const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function hzToMidi(hz) {
  if (!hz || hz <= 0) return 0;
  return 69 + 12 * Math.log2(hz / 440);
}

export function noteName(hz) {
  if (!hz || hz <= 0) return '—';
  const midi = Math.round(hzToMidi(hz));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}
