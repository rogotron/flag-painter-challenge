// Checks the speech data and voice-choice rules. Run: node scripts/verify-speech.mjs
import assert from 'node:assert/strict';
import { SPEECH_FIELDS, getSpokenParts, planSpeech } from '../src/audio/speechPlan.js';
import { animalFacts } from '../src/data/animalFacts.js';
import { countryFacts } from '../src/data/countryFacts.js';
import { flags } from '../src/data/flags.js';
import { allFlags } from '../src/data/libraryFlags.js';
import { speakAs } from '../src/data/speakAs.js';
import { speechLanguages } from '../src/data/speechLanguages.js';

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
assert.equal(pick('antigua-and-barbuda', 'capital', [english]).text, 'Saint John\'s');
assert.equal(pick('antigua-and-barbuda', 'hello', [voice('en-GB')]).lang, 'en-GB');
assert.equal(planSpeech('canada', 'hello', [english, voice('fr-CA')])[1].lang, 'fr-CA');

console.log(`${flags.length} countries: data, speakAs and voice rules PASS`);
