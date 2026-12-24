import { getDisplayText, getRecording, getTextRecording, planSpeech, planText } from './speechPlan.js';

const KID_SPEECH_RATE = 0.78;
const RECORDING_START_TIMEOUT = 4000;
const RECORDING_PLAY_TIMEOUT = 12000;
const GAME_VOICE_PLAY_TIMEOUT = 25000; // some Twin Flags notes are long
const SPEECH_START_TIMEOUT = 3000;
const RECORDING_RETRY_DELAY = 60000;
const MAX_SPEECH_ATTEMPTS = 3;
export const SPEECH_NOT_SUPPORTED_MESSAGE =
  'Browser voice pronunciation is not supported in this browser.';

export const canUseSpeechSynthesis = () =>
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  'SpeechSynthesisUtterance' in window;

// --- Voice list -----------------------------------------------------------
// getVoices() is often empty until the browser has loaded its voices, so ask
// as soon as the page opens and keep the answer ready for the first tap.

let cachedVoices = [];
const voiceListeners = new Set();

const refreshVoices = () => {
  if (!canUseSpeechSynthesis()) return cachedVoices;

  const voices = Array.from(window.speechSynthesis.getVoices() || []);
  const changed =
    voices.length !== cachedVoices.length ||
    voices.some((voice, index) => voice.voiceURI !== cachedVoices[index].voiceURI);

  // Keep the last good list if the browser briefly reports none.
  if (voices.length > 0) {
    cachedVoices = voices;
    if (changed) voiceListeners.forEach((listener) => listener());
  }

  return cachedVoices;
};

export const getVoices = () => cachedVoices;

export const subscribeToVoices = (listener) => {
  voiceListeners.add(listener);
  return () => voiceListeners.delete(listener);
};

if (canUseSpeechSynthesis()) {
  refreshVoices();
  // Older Safari has no voiceschanged event, so also look again a few times.
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
  [250, 1000, 3000].forEach((delay) => window.setTimeout(refreshVoices, delay));
}

// --- Playback -------------------------------------------------------------

let playbackId = 0; // callbacks from an earlier tap compare against this
let timerId = null;
let audioElement = null; // one element is reused so iOS keeps it unlocked
let isRecordingActive = false;
let activeUtterances = []; // Chrome drops speech whose utterance is garbage collected
let isSpeechUnlocked = false;
const failedRecordings = new Map();

const clearTimer = () => {
  window.clearTimeout(timerId);
  timerId = null;
};

const stopRecording = () => {
  if (!isRecordingActive) return;
  isRecordingActive = false;
  audioElement.onended = null;
  audioElement.onerror = null;
  audioElement.onplaying = null;
  audioElement.pause();
};

export const stopPronunciation = () => {
  playbackId += 1;
  clearTimer();
  stopRecording();
  activeUtterances = [];
  if (canUseSpeechSynthesis()) window.speechSynthesis.cancel();
};

const canPlayRecording = (clip) => {
  if (Date.now() - (failedRecordings.get(clip.src) ?? -Infinity) < RECORDING_RETRY_DELAY) {
    return false;
  }

  const extension = clip.src.split('.').pop().toLowerCase();
  const mimeType = {
    ogg: 'audio/ogg; codecs="vorbis"',
    oga: 'audio/ogg; codecs="vorbis"',
    wav: 'audio/wav',
    flac: 'audio/flac',
    mp3: 'audio/mpeg'
  }[extension];

  return !audioElement.canPlayType || audioElement.canPlayType(mimeType) !== '';
};

// iOS only allows speech that starts inside a tap. A recording fails later than
// that, so say something silent during the tap to keep the fallback available.
const unlockSpeech = () => {
  if (isSpeechUnlocked || !canUseSpeechSynthesis()) return;
  const silence = new window.SpeechSynthesisUtterance(' ');
  silence.volume = 0;
  window.speechSynthesis.speak(silence);
  isSpeechUnlocked = true;
};

const speak = (request, attempt = 1, options = { avoid: new Set(), forcePhonetic: false }) => {
  const { countryId, field, onStatus } = request;
  const displayText = request.text || getDisplayText(countryId, field);

  if (!canUseSpeechSynthesis()) {
    onStatus(SPEECH_NOT_SUPPORTED_MESSAGE);
    return;
  }

  const id = playbackId;
  const synth = window.speechSynthesis;
  const voices = refreshVoices().filter((voice) => !options.avoid.has(voice.voiceURI));
  const plan = request.text
    ? planText(request.text, voices)
    : planSpeech(countryId, field, voices, options);
  let hasStarted = false;

  const describe = (part) => ({
    country: countryId,
    field,
    text: part.text,
    lang: part.lang,
    voice: part.voice ? `${part.voice.name} (${part.voice.lang})` : 'browser default'
  });

  const fail = (reason, part) => {
    if (id !== playbackId) return; // stopped on purpose by a newer tap
    clearTimer();
    console.warn(`Pronunciation problem: ${reason}`, describe(part));
    playbackId += 1; // ignore the remaining callbacks of this attempt
    synth.cancel();

    if (attempt >= MAX_SPEECH_ATTEMPTS || reason === 'not-allowed') {
      activeUtterances = [];
      onStatus('Audio pronunciation could not play. Try again.');
      return;
    }

    if (part.voice) options.avoid.add(part.voice.voiceURI);
    speak(request, attempt + 1, {
      avoid: options.avoid,
      forcePhonetic: options.forcePhonetic || !part.voice
    });
  };

  const silentPart = plan.find((part) => part.match === 'none' && !part.lang.startsWith('en'));

  if (silentPart) {
    console.warn('Pronunciation problem: no suitable voice', describe(silentPart));
    onStatus('This device has no voice for this language.');
    return;
  }

  plan.forEach((part) => {
    if (part.match === 'phonetic' || part.match === 'none') {
      console.warn('Pronunciation: no matching voice on this device', {
        ...describe(part),
        requestedLang: part.requestedLang
      });
    }
  });

  activeUtterances = plan.map((part, index) => {
    const utterance = new window.SpeechSynthesisUtterance(part.text);
    if (part.voice) utterance.voice = part.voice;
    utterance.lang = part.lang.replace(/_/g, '-');
    utterance.rate = KID_SPEECH_RATE;
    utterance.pitch = 1;
    utterance.onstart = () => {
      if (id !== playbackId) return;
      hasStarted = true;
      clearTimer();
      onStatus(
        plan.some(({ match }) => match === 'phonetic')
          ? `Playing: ${displayText} (this device has no voice for this language, so it may sound a little different)`
          : `Playing: ${displayText}`
      );
    };
    utterance.onend = () => {
      if (id !== playbackId || index < plan.length - 1) return;
      clearTimer();
      activeUtterances = [];
      onStatus('');
    };
    utterance.onerror = (event) => fail(event?.error || 'unknown error', part);
    return utterance;
  });

  synth.cancel();
  synth.resume?.(); // Chrome can be left paused, which silences every later tap
  activeUtterances.forEach((utterance) => synth.speak(utterance));
  isSpeechUnlocked = true;

  timerId = window.setTimeout(() => {
    if (!hasStarted) fail('speech did not start', plan[0]);
  }, SPEECH_START_TIMEOUT);
};

const playRecording = (request, recording) => {
  const { countryId, field, onStatus } = request;
  const id = playbackId;
  const displayText = request.text || getDisplayText(countryId, field);
  const { isGameVoice } = recording;

  const fallBack = (clip, reason) => {
    if (id !== playbackId) return;
    console.warn(`Recording problem: ${reason}`, { country: countryId, field, src: clip.src });
    failedRecordings.set(clip.src, Date.now());
    clearTimer();
    stopRecording();
    playbackId += 1; // a failed clip can report more than once
    onStatus('Recording unavailable, using browser voice.');
    speak(request);
  };

  const playClip = (index) => {
    const clip = recording.clips[index];

    if (!clip) {
      clearTimer();
      stopRecording();
      onStatus('');
      return;
    }

    isRecordingActive = true;
    audioElement.onplaying = () => {
      if (id !== playbackId) return;
      clearTimer();
      timerId = window.setTimeout(
        () => fallBack(clip, 'stalled'),
        isGameVoice ? GAME_VOICE_PLAY_TIMEOUT : RECORDING_PLAY_TIMEOUT
      );
      onStatus(`${isGameVoice ? 'Playing' : 'Playing human recording'}: ${displayText}`);
    };
    audioElement.onended = () => {
      if (id !== playbackId) return;
      clearTimer();
      playClip(index + 1);
    };
    audioElement.onerror = () => fallBack(clip, 'could not load');
    audioElement.src = clip.src;
    clearTimer();
    timerId = window.setTimeout(
      () => fallBack(clip, 'took too long to start'),
      RECORDING_START_TIMEOUT
    );
    audioElement.play()?.catch((error) => fallBack(clip, error?.message || 'was blocked'));
  };

  onStatus(`Loading recording: ${displayText}`);
  playClip(0);
};

const play = (request, recording) => {
  if (recording && typeof window.Audio !== 'undefined') {
    audioElement = audioElement || new window.Audio();

    if (recording.clips.every(canPlayRecording)) {
      unlockSpeech();
      playRecording(request, recording);
      return;
    }
  }

  speak(request);
};

// Call this directly from a tap handler: nothing before the first sound is
// asynchronous, because iOS blocks audio that starts after the tap has ended.
export const pronounce = ({ countryId, field, onStatus = () => {}, voiceOnly = false }) => {
  stopPronunciation();
  play({ countryId, field, onStatus }, voiceOnly ? null : getRecording(countryId, field));
};

// Reads any English sentence aloud. Call it directly from a tap handler too.
export const speakText = (text, onStatus = () => {}) => {
  stopPronunciation();
  play({ text, countryId: 'none', field: 'text', onStatus }, getTextRecording(text));
};
