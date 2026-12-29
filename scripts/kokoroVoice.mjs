// The Kokoro voices, shared by make-voice-clips.mjs and make-intro-song.mjs.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);

export const NAMES_VOICE = 'am_puck';
export const GUIDE_VOICE = 'af_heart';

// Names the model would misread, written in the sounds (IPA) it understands.
export const SOUNDS = {
  'Côte d\'Ivoire': 'kˌoʊt diːvwˈɑːɹ',
  'Andorra la Vella': 'ændˈɔːɹə lə vˈɛljə',
  'Bosnia and Herzegovina': 'bˈɑːzniə ænd hˌɛɹtsəɡoʊvˈiːnə',
  'Costa Rica': 'kˌoʊstə ɹˈiːkə',
  'Phnom Penh': 'pənˌɑːm pˈɛn',
  'St. Kitts and Nevis': 'sˈeɪnt kˈɪts ænd nˈiːvɪs',
  'Sucre and La Paz': 'sˈuːkɹeɪ ænd lə pˈɑːz',
  'São Tomé': 'sˌaʊ təmˈeɪ',
  'São Tomé and Príncipe': 'sˌaʊ təmˈeɪ ænd pɹˈɪnsɪpeɪ',
  'Timor-Leste': 'tˈiːmɔːɹ lˈɛʃteɪ',
  Abuja: 'əbˈuːdʒə',
  Accra: 'əkɹˈɑː',
  Andorra: 'ændˈɔːɹə',
  Ankara: 'ˈæŋkəɹə',
  Bahamas: 'bəhˈɑːməz',
  Basseterre: 'bæstˈɛɹ',
  Botswana: 'bɑːtswˈɑːnə',
  Caracas: 'kəɹˈɑːkəs',
  Dominica: 'dˌɑːmɪnˈiːkə',
  Gabon: 'ɡæbˈoʊn',
  Gaborone: 'hˌɑːbəɹˈoʊneɪ',
  Grenada: 'ɡɹənˈeɪdə',
  Honduras: 'hɑːndˈʊɹəs',
  Islamabad: 'ɪzlˈɑːməbˌæd',
  Kazakhstan: 'kˈæzækstˌæn',
  Kyiv: 'kˈiːv',
  Kyrgyzstan: 'kˈɜːɡɪstˌæn',
  Laos: 'lˈaʊs',
  Lesotho: 'ləsˈuːtuː',
  Libreville: 'lˈiːbɹəvˌɪl',
  Liechtenstein: 'lˈɪktənstˌaɪn',
  Majuro: 'mədʒˈʊɹoʊ',
  Maputo: 'məpˈuːtoʊ',
  Mozambique: 'mˌoʊzəmbˈiːk',
  Nassau: 'nˈæsɔː',
  Nauru: 'nɑːˈuːɹuː',
  Naypyidaw: 'nˈeɪpiːdˌɔː',
  Ngerulmud: 'ɛŋɡˈɛɹuːlmˌuːd',
  Palau: 'pəlˈaʊ',
  Praia: 'pɹˈaɪə',
  Pyongyang: 'pjˌʌŋjˈæŋ',
  Rabat: 'ɹəbˈɑːt',
  Reykjavik: 'ɹˈeɪkjəvˌɪk',
  Roseau: 'ɹoʊzˈoʊ',
  Senegal: 'sˌɛnɪɡˈɔːl',
  Tegucigalpa: 'təɡˌuːsɪɡˈælpə',
  Thimphu: 'tˈɪmpuː',
  Tirana: 'tɪɹˈɑːnə',
  Ulaanbaatar: 'ˌuːlɑːnbˈɑːtɑːɹ',
  Yaounde: 'jˌɑːuːndˈeɪ',
  Yaren: 'jˈɑːɹɛn',
  Zagreb: 'zˈɑːɡɹɛb'
};

// The same problem inside a sentence is solved with a spelling the model reads well.
const respell = (text) =>
  text
    .replaceAll('Coat dee-vwahr', 'Coat deevwahr')
    .replaceAll('Liechtenstein', 'Licktenstyne')
    .replaceAll('St.', 'Saint')
    .replaceAll('D.C.', 'D C');

let loading = null;

// Loads the model the first time it is needed.
const loadModel = () => {
  loading ??= require('kokoro-js').KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
    dtype: 'q8',
    device: 'cpu'
  });
  return loading;
};

export const say = async (text, voice, speed) => {
  const tts = await loadModel();
  const options = { voice, speed };
  const sounds = SOUNDS[text];
  const audio = sounds
    ? await tts.generate_from_ids(tts.tokenizer(`${sounds}.`, { truncation: true }).input_ids, options)
    : await tts.generate(/[.?!]$/.test(text) ? respell(text) : `${respell(text)}.`, options);
  return { samples: audio.audio, sampleRate: audio.sampling_rate };
};

// Cuts the silence around speech, leaving this many seconds before and after it.
export const trimSilence = (samples, sampleRate, before, after) => {
  const isSound = (value) => Math.abs(value) > 0.012;
  const start = Math.max(0, samples.findIndex(isSound) - Math.round(sampleRate * before));
  const end = Math.min(samples.length, samples.findLastIndex(isSound) + Math.round(sampleRate * after));
  return samples.slice(start, end);
};

// The package's CommonJS build has no exports, so load its module build.
const { Mp3Encoder } = await import(
  pathToFileURL(require.resolve('@breezystack/lamejs').replace(/lamejs[^\\/]*$/, 'lamejs.js'))
);

// samples are between -1 and 1, one channel.
export const encodeMp3 = (samples, sampleRate) => {
  const pcm = Int16Array.from(samples, (value) => value * 32767);
  const encoder = new Mp3Encoder(1, sampleRate, 64);
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152) parts.push(encoder.encodeBuffer(pcm.subarray(i, i + 1152)));
  parts.push(encoder.flush());
  return Buffer.concat(parts.map((part) => Buffer.from(part)));
};
