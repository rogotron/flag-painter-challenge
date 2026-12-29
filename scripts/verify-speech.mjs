// Checks the speech data and voice-choice rules. Run: node scripts/verify-speech.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SPEECH_FIELDS, getRecording, getSpokenParts, getTextRecording, planSpeech } from '../src/audio/speechPlan.js';
import { animalFacts } from '../src/data/animalFacts.js';
import { countryFacts } from '../src/data/countryFacts.js';
import { flags } from '../src/data/flags.js';
import { introSongCues } from '../src/data/introSong.js';
import { allFlags } from '../src/data/libraryFlags.js';
import { speakAs } from '../src/data/speakAs.js';
import { speechLanguages } from '../src/data/speechLanguages.js';
import { twinPairs } from '../src/data/twinFlags.js';

const voice = (lang, name = lang, extra = {}) => ({ lang, name, voiceURI: name, localService: true, ...extra });
const english = voice('en-US', 'Samantha');
const isEnglish = (lang) => /^en\b/i.test(lang);
const ids = flags.map((flag) => flag.id);

for (const data of [countryFacts, animalFacts, speechLanguages]) {
  assert.deepEqual(Object.keys(data).sort(), [...ids].sort());
}
Object.keys(speakAs).forEach((id) => assert.ok(allFlags.some((flag) => flag.id === id), id));

for (const flag of flags) {
  const paletteColors = flag.palette.map((color) => color.hex);
  assert.equal(new Set(flag.regions.map((region) => region.id)).size, flag.regions.length, flag.id);
  flag.regions.forEach((region) =>
    assert.ok(paletteColors.includes(region.correctColor), `${flag.id}/${region.id} color is paintable`)
  );

  for (const field of SPEECH_FIELDS) {
    for (const part of getSpokenParts(flag.id, field)) {
      const where = `${flag.id}/${field}`;
      assert.ok(part.text && part.lang, where);
      assert.doesNotMatch(part.text, /\bSt\.|D\.C\./, where);
      if (field === 'name' || field === 'capital') assert.ok(isEnglish(part.lang), where);
      if (!isEnglish(part.lang)) assert.ok(part.phonetic, `${where} needs a phonetic respelling`);
    }

    // With only an English voice, foreign text is never handed to it as is.
    planSpeech(flag.id, field, [english]).forEach((part) =>
      assert.equal(part.match === 'phonetic', !isEnglish(part.requestedLang), `${flag.id}/${field}`)
    );
  }
}

// Every name, capital and Twin Flags text has an up-to-date clip in the game's own voices.
const hasClip = (recording, where) => {
  assert.ok(recording, `${where} has no clip: run scripts/make-voice-clips.mjs`);
  recording.clips.forEach(({ src }) =>
    assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), `${src} is missing`)
  );
};
allFlags.forEach(({ id }) => hasClip(getRecording(id, 'name'), `${id}/name`));
ids.forEach((id) => hasClip(getRecording(id, 'capital'), `${id}/capital`));
twinPairs.forEach((pair) => {
  hasClip(getTextRecording(pair.prompt), `${pair.id} prompt`);
  hasClip(getTextRecording(pair.noteSpeech || pair.note), `${pair.id} note`);
});
assert.equal(getTextRecording('My robot flag'), null);

// The country song names every country once, in order of time.
assert.deepEqual(
  introSongCues.map(([, id]) => id).filter(Boolean).sort(),
  [...ids].sort(),
  'the song is out of date: run scripts/make-intro-song.mjs'
);
introSongCues.forEach(([time], index) => assert.ok(index === 0 || time > introSongCues[index - 1][0]));
assert.ok(existsSync(new URL('../public/intro-song.mp3', import.meta.url)));

const pick = (id, field, voices, options) => planSpeech(id, field, voices, options)[0];
assert.equal(pick('angola', 'hello', [english, voice('pt-BR'), voice('pt-PT')]).lang, 'pt-PT');
assert.equal(pick('angola', 'hello', [english, voice('pt_BR')]).match, 'language');
assert.equal(pick('andorra', 'goodbye', [english, voice('es-ES')]).match, 'phonetic');
assert.equal(pick('andorra', 'goodbye', [english, voice('ca')]).text, 'Adéu');
assert.equal(pick('andorra', 'goodbye', []).lang, 'ca-ES');
assert.equal(pick('andorra', 'goodbye', [voice('fr-FR')]).match, 'none');
assert.equal(pick('china', 'hello', [english, voice('zh-HK')]).match, 'phonetic');
assert.equal(pick('norway', 'hello', [english, voice('no-NO')]).lang, 'no-NO');
assert.equal(pick('bosnia', 'hello', [english, voice('hr-HR')]).match, 'related');
assert.equal(pick('france', 'name', [voice('fr-FR'), voice('en-US', 'Albert'), english]).voice, english);
assert.equal(pick('france', 'name', [voice('en-US', 'Microsoft David', { default: true }), voice('en-US', 'Microsoft Ava Online (Natural)', { localService: false })]).voice.name, 'Microsoft Ava Online (Natural)');
assert.equal(pick('antigua-and-barbuda', 'capital', [english]).text, 'Saint John\'s');
assert.equal(pick('antigua-and-barbuda', 'hello', [voice('en-GB')]).lang, 'en-GB');
assert.equal(planSpeech('canada', 'hello', [english, voice('fr-CA')])[1].lang, 'fr-CA');

console.log(`${flags.length} countries: data, speakAs and voice rules PASS`);
