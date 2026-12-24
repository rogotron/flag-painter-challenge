// A short original fanfare made with the Web Audio API.

const MUTED_STORAGE_KEY = 'flagFanfareMuted';
const VOLUME = 0.22;

// [frequency in Hz, start in seconds, length in seconds]
const MELODY = [
  [392.0, 0, 0.13],
  [523.25, 0.15, 0.13],
  [493.88, 0.3, 0.13],
  [587.33, 0.45, 0.28],
  [523.25, 0.78, 0.13],
  [659.25, 0.93, 0.13],
  [783.99, 1.08, 0.75]
];
const HARMONY = [
  [261.63, 0, 0.4],
  [293.66, 0.45, 0.3],
  [329.63, 0.78, 0.28],
  [392.0, 1.08, 0.75],
  [523.25, 1.08, 0.75]
];

let audioContext = null;
let masterGain = null;

export const readFanfareMuted = () => {
  try {
    return window.localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

export const setFanfareMuted = (muted) => {
  try {
    window.localStorage.setItem(MUTED_STORAGE_KEY, String(muted));
  } catch {
    // The choice still applies until the page closes.
  }
  if (masterGain) masterGain.gain.value = muted ? 0 : VOLUME;
};

export const getAudioContext = () => audioContext;

// Browsers only allow sound after a tap, so call this from the Raise it! button.
export const prepareFanfare = () => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioContext) {
    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
  }

  audioContext.resume().catch(() => {});
};

const playNote = ([frequency, start, length], type, level, startTime) => {
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  const from = startTime + start;

  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, from);
  envelope.gain.linearRampToValueAtTime(level, from + 0.02);
  envelope.gain.setValueAtTime(level * 0.8, from + length * 0.6);
  envelope.gain.linearRampToValueAtTime(0, from + length);
  oscillator.connect(envelope).connect(masterGain);
  oscillator.start(from);
  oscillator.stop(from + length + 0.05);
  return oscillator;
};

// Returns a function that stops the fanfare early.
export const playFanfare = (muted) => {
  if (!audioContext) return () => {};

  masterGain.gain.value = muted ? 0 : VOLUME;
  const startTime = audioContext.currentTime + 0.03;
  const notes = [
    ...MELODY.map((note) => playNote(note, 'triangle', 0.9, startTime)),
    ...MELODY.map((note) => playNote(note, 'square', 0.12, startTime)),
    ...HARMONY.map((note) => playNote(note, 'triangle', 0.35, startTime))
  ];
  return () => notes.forEach((note) => note.stop());
};
