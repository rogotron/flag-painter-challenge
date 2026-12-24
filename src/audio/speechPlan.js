import { countryFacts } from '../data/countryFacts.js';
import { allFlags } from '../data/libraryFlags.js';
import { goodbyeRecordings } from '../data/goodbyeRecordings.js';
import { greetingRecordings } from '../data/greetingRecordings.js';
import { speakAs } from '../data/speakAs.js';
import { speechLanguages } from '../data/speechLanguages.js';
import { nameClips, textClips } from '../data/voiceClips.js';

// Decides what is said, in which language and by which voice. Nothing in this
// file touches the browser, so the rules can be checked from Node as well.

export const SPEECH_FIELDS = ['name', 'capital', 'hello', 'goodbye'];
const GAME_LANGUAGE = 'en-US';

// The same language can be listed under different codes by different devices.
const LANGUAGE_ALIASES = { no: 'nb', tl: 'fil', iw: 'he', in: 'id', cmn: 'zh', tw: 'ak' };

// Close relatives that read the phrase well. Never English.
const RELATED_LANGUAGES = {
  bs: ['hr', 'sr'],
  hr: ['bs', 'sr'],
  crs: ['fr'],
  tet: ['pt'],
  la: ['it']
};

// Which accent to try first when the exact one is missing.
const PREFERRED_LOCALES = {
  en: ['en-us', 'en-gb'],
  es: ['es-es', 'es-mx', 'es-us'],
  fr: ['fr-fr', 'fr-ca'],
  pt: ['pt-pt', 'pt-br'],
  de: ['de-de'],
  nl: ['nl-nl'],
  zh: ['zh-cn', 'zh-tw']
};

// Apple lists joke and robotic voices alongside the real ones.
const POOR_VOICES =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|organ|pipe organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

// Newer voices that sound much more like a person, where a device has them.
const NATURAL_VOICES = /natural|neural|premium|enhanced|^google /i;

export const normalizeLanguage = (code) => {
  const [base, ...rest] = String(code || '').replace(/_/g, '-').toLowerCase().split('-');
  return [LANGUAGE_ALIASES[base] || base, ...rest].join('-');
};

export const baseLanguage = (code) => normalizeLanguage(code).split('-')[0];

const isCantonese = (voice) => /^zh-(hk|mo|yue)|^zh-hant-hk/.test(normalizeLanguage(voice.lang));

const pickBest = (candidates) => {
  const score = (voice) =>
    (POOR_VOICES.test(voice.name) ? 0 : 8) +
    (NATURAL_VOICES.test(voice.name) ? 4 : 0) + (voice.default ? 2 : 0) + (voice.localService ? 1 : 0);

  return candidates.reduce(
    (best, voice) => (!best || score(voice) > score(best) ? voice : best),
    null
  );
};

const findInLanguage = (voices, languageCode) => {
  const base = baseLanguage(languageCode);
  const sameLanguage = voices.filter(
    (voice) => baseLanguage(voice.lang) === base && !(base === 'zh' && isCantonese(voice))
  );
  const requested = normalizeLanguage(languageCode);
  const locales = [requested, ...(PREFERRED_LOCALES[base] || [])];
  const anyAccentFits = requested === base; // e.g. plain 'en'

  for (const locale of locales) {
    const voice = pickBest(sameLanguage.filter((item) => normalizeLanguage(item.lang) === locale));

    if (voice) {
      return { voice, match: anyAccentFits || locale === requested ? 'exact' : 'language' };
    }
  }

  const voice = pickBest(sameLanguage);
  return voice ? { voice, match: anyAccentFits ? 'exact' : 'language' } : null;
};

const planPart = (part, voices, forcePhonetic) => {
  const isEnglish = baseLanguage(part.lang) === 'en';

  if (voices.length === 0) {
    // The list has not arrived (some browsers never send one). A tap cannot
    // wait on iOS, so name the language and let the browser choose the voice.
    return forcePhonetic && !isEnglish && part.phonetic
      ? { text: part.phonetic, lang: GAME_LANGUAGE, voice: null, match: 'phonetic' }
      : { text: part.text, lang: part.lang, voice: null, match: 'unknown' };
  }

  if (!forcePhonetic || isEnglish) {
    const found = findInLanguage(voices, part.lang);

    if (found) {
      return { text: part.text, lang: found.voice.lang, ...found };
    }

    for (const relatedLanguage of RELATED_LANGUAGES[baseLanguage(part.lang)] || []) {
      const related = findInLanguage(voices, relatedLanguage);

      if (related) {
        return { text: part.text, lang: related.voice.lang, voice: related.voice, match: 'related' };
      }
    }
  }

  const english = findInLanguage(voices, GAME_LANGUAGE);

  if (!isEnglish && part.phonetic && english) {
    return {
      text: part.phonetic,
      lang: english.voice.lang,
      voice: english.voice,
      match: 'phonetic'
    };
  }

  return { text: part.text, lang: part.lang, voice: null, match: 'none' };
};

const flagById = Object.fromEntries(allFlags.map((flag) => [flag.id, flag]));

export const getDisplayText = (countryId, field) =>
  field === 'name' ? flagById[countryId].name : countryFacts[countryId][field];

// Clips made for the game in one of its own two voices. See scripts/make-voice-clips.mjs.
const voiceClip = (file) => ({ isGameVoice: true, clips: [{ src: `/voices/${file}.mp3` }] });

export const getTextRecording = (text) =>
  Object.hasOwn(textClips, text) ? voiceClip(textClips[text]) : null;

export const getRecording = (countryId, field) => {
  if (field === 'name' || field === 'capital') {
    const isUpToDate = nameClips[`${countryId}/${field}`] === getDisplayText(countryId, field);
    return isUpToDate ? voiceClip(`${countryId}-${field}`) : null;
  }

  if (field === 'hello') return greetingRecordings[countryId] || null;
  if (field === 'goodbye') return goodbyeRecordings[countryId] || null;
  return null;
};

// What should be said, before looking at which voices the device has.
export const getSpokenParts = (countryId, field) => {
  const displayText = getDisplayText(countryId, field);
  const override = speakAs[countryId]?.[field];

  if (field === 'name' || field === 'capital') {
    return [{ text: override || displayText, lang: GAME_LANGUAGE }];
  }

  const phrases = Array.isArray(override) ? override : [override || { text: displayText }];
  return phrases.map((phrase) => ({ lang: speechLanguages[countryId] || GAME_LANGUAGE, ...phrase }));
};

// Any English sentence, such as a fun fact.
export const planText = (text, voices) => [
  { requestedLang: GAME_LANGUAGE, ...planPart({ text, lang: GAME_LANGUAGE }, voices, false) }
];

// match is one of:
//   exact     a voice for this language and region
//   language  the same language with another accent
//   related   a closely related language
//   phonetic  no voice for the language, so an English voice reads a respelling
//   none      no usable voice at all
//   unknown   the device has not listed its voices yet
export const planSpeech = (countryId, field, voices, { forcePhonetic = false } = {}) =>
  getSpokenParts(countryId, field).map((part) => ({
    requestedLang: part.lang,
    ...planPart(part, voices, forcePhonetic)
  }));
