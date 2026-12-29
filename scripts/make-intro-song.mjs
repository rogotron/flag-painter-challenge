// Makes the country song: public/intro-song.mp3 and src/data/introSong.js, which says when
// each country is named. Run it again after adding a country. The tune and words are original.
//
//   npm install --no-save kokoro-js @breezystack/lamejs
//   node scripts/make-intro-song.mjs
//
// Spoken names are kept in node_modules/.cache. To make them faster, first run
// --shard 0/3, 1/3 and 2/3 at the same time, then run the script without it.
//
// To hear a short piece in another voice: --sample af_heart voice-samples/heart.mp3
// Several voices with commas between them take turns, one line each.
//
// Give a new country a place in LYRICS. Until then it is added to an extra line near the end.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { phonemize } from 'phonemizer';
import { flags } from '../src/data/flags.js';
import { SOUNDS, encodeMp3, say, trimSilence } from './kokoroVoice.mjs';

const SONG = new URL('../public/intro-song.mp3', import.meta.url);
const CUES = new URL('../src/data/introSong.js', import.meta.url);
const CACHE = new URL('../node_modules/.cache/intro-song/', import.meta.url);

// The voices in the song. With more than one, they take turns, one line each.
const SINGERS = ['af_heart', 'am_puck', 'bf_emma', 'am_michael', 'af_bella', 'bm_fable'];

const sampleAt = process.argv.indexOf('--sample');
const [sampleVoices, sampleFile] = sampleAt > 0 ? process.argv.slice(sampleAt + 1) : [];
const singers = sampleVoices ? sampleVoices.split(',') : SINGERS;
const SAMPLE_LINES = [0, 1, 2, 9, 10, 31];

const SAMPLE_RATE = 24000;
const BEAT = 60 / 140; // seconds; every beat has three quick notes (6/8 time)
const LINE_BEATS = 8;
const INTRO_BEATS = 8;

// Every line lasts 8 beats: a country takes 2, or as many as you
// write after it, as in [id, 4].
// A text() sentence takes the whole line. Lines rhyme in pairs.
const text = (words) => ({ words, beats: LINE_BEATS });
const LYRICS = [
  [text('Grab your paint and find a flag, and sing the world with me!')],
  ['france', 'germany', 'italy', 'spain'],
  ['poland', 'hungary', 'belgium', 'ukraine'],
  ['mexico', 'canada', 'cuba', 'japan'],
  ['turkey', 'india', 'china', 'bhutan'],
  ['kenya', 'morocco', 'egypt', 'ghana'],
  ['cameroon', 'lesotho', 'gabon', 'botswana'],
  ['brazil', 'colombia', 'chile', 'peru'],
  ['singapore', 'palau', 'vietnam', 'nauru'],
  ['jamaica', 'bahamas', 'honduras', 'costa-rica'],
  [['dominican-republic', 4], 'barbados', 'dominica'],
  ['sweden', 'denmark', 'norway', 'iceland'],
  ['finland', 'ireland', 'netherlands', 'greenland'],
  ['ethiopia', 'mozambique', 'sudan', 'nigeria'],
  ['south-sudan', 'angola', 'algeria', 'liberia'],
  ['latvia', 'austria', 'croatia', 'romania'],
  ['cyprus', 'andorra', 'greece', 'lithuania'],
  [['bosnia', 4], 'czechia', 'albania'],
  [text('Phew! Take a breath. We are not finished yet!')],
  ['cambodia', 'laos', 'myanmar', 'pakistan'],
  ['kuwait', 'kazakhstan', 'kyrgyzstan', 'uzbekistan'],
  ['russia', 'portugal', 'england', 'switzerland'],
  ['indonesia', 'australia', 'thailand', 'new-zealand'],
  [['trinidad-and-tobago', 4], 'bangladesh', 'philippines'],
  [['antigua-and-barbuda', 4], ['st-vincent', 4]],
  ['israel', 'mongolia', 'north-korea', 'south-korea'],
  ['venezuela', 'argentina', 'suriname', 'bolivia'],
  ['cape-verde', 'seychelles', ['united-arab-emirates', 4]],
  ['south-africa', 'sierra-leone', 'grenada', 'united-states'],
  [['st-kitts-and-nevis', 4], ['sao-tome-and-principe', 4]],
  ['vatican-city', 'marshall-islands', 'united-kingdom', 'timor-leste'],
  [text('Every flag is waiting now, so come and paint with me!')]
];

// --- Words -----------------------------------------------------------------

const flagById = Object.fromEntries(flags.map((flag) => [flag.id, flag]));
const lyrics = sampleFile ? SAMPLE_LINES.map((index) => LYRICS[index]) : LYRICS;
const lines = lyrics.map((line) =>
  line.map((item) => {
    if (item.words) return item;
    const [id, beats] = Array.isArray(item) ? item : [item, 2];
    if (!flagById[id]) throw new Error(`${id} is in the song but not in the game`);
    return { id, words: flagById[id].name, beats };
  })
);

const sung = lines.flat().filter(({ id }) => id).map(({ id }) => id);
const twice = sung.filter((id, index) => sung.indexOf(id) !== index);
if (twice.length > 0) throw new Error(`In the song twice: ${twice.join(', ')}`);

const missing = sampleFile ? [] : flags.filter(({ id }) => !sung.includes(id));
if (missing.length > 0) console.warn(`No place in LYRICS yet: ${missing.map(({ id }) => id).join(', ')}`);
for (let i = 0; i < missing.length; i += 4) {
  lines.splice(-1, 0, missing.slice(i, i + 4).map(({ id, name }) => ({ id, words: name, beats: 2 })));
}

let nextBeat = INTRO_BEATS;
lines.forEach((line, index) => {
  const total = line.reduce((sum, { beats }) => sum + beats, 0);
  if (total > LINE_BEATS) throw new Error(`Line ${index + 1} has ${total} beats`);
  let beat = nextBeat;
  line.forEach((item) => {
    item.beat = beat;
    item.voice = singers[index % singers.length];
    beat += item.beats;
  });
  nextBeat += LINE_BEATS;
});
const items = lines.flat();
const endBeat = nextBeat;

const speak = async ({ words, speed, voice }) => {
  const sounds = SOUNDS[words] || '';
  const key = createHash('sha1').update(`${voice}|${words}|${sounds}|${speed.toFixed(3)}`).digest('hex');
  const file = new URL(`${key}.f32`, CACHE);
  if (!fs.existsSync(file)) {
    const { samples, sampleRate } = await say(words, voice, speed);
    if (sampleRate !== SAMPLE_RATE) throw new Error(`Unexpected sample rate ${sampleRate}`);
    fs.writeFileSync(file, Buffer.from(Float32Array.from(trimSilence(samples, sampleRate, 0.01, 0.04)).buffer));
  }
  const bytes = fs.readFileSync(file);
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
};

// How much of a name comes before its first stressed syllable: "Ja" in "Japan".
// That part is sung just before the beat, so the stress lands on it. A name stressed
// late, such as "Indonesia", simply starts on the beat.
const getPickup = async (words) => {
  const sounds = SOUNDS[words] || (await phonemize(words, 'en-us')).join(' ');
  const length = (part) => part.replace(/[ˈˌː\s]/g, '').length;
  const share = length(sounds.slice(0, Math.max(0, sounds.search(/[ˈˌ]/)))) / length(sounds);
  return share > 0.4 ? 0 : share;
};

fs.mkdirSync(CACHE, { recursive: true });
items.forEach((item) => {
  item.speed = item.id ? 1.1 : 1;
});

const shardAt = process.argv.indexOf('--shard');
if (shardAt > 0) {
  const [shard, shards] = process.argv[shardAt + 1].split('/').map(Number);
  for (const item of items.filter((_, index) => index % shards === shard)) await speak(item);
  process.exit();
}

for (const item of items) {
  item.pickup = await getPickup(item.words);
  item.samples = await speak(item);
}

const seconds = (item) => item.samples.length / SAMPLE_RATE;
const MAX_PICKUP = 0.18; // seconds, so the name before it is not rushed
const startOf = (item) => item.beat * BEAT - Math.min(MAX_PICKUP, item.pickup * seconds(item));

// Say a name faster when it would run into the next one.
for (let round = 0; round < 3; round += 1) {
  for (const [index, item] of items.entries()) {
    const next = items[index + 1];
    const room = (next ? startOf(next) : endBeat * BEAT) - startOf(item);
    if (seconds(item) > room && item.speed < 1.7) {
      item.speed = Math.min(1.7, (item.speed * seconds(item) * 1.03) / room);
      item.samples = await speak(item);
    }
  }
}

// --- Music -----------------------------------------------------------------

const songSeconds = (endBeat + 6) * BEAT;
const music = new Float32Array(Math.ceil(songSeconds * SAMPLE_RATE));
const voice = new Float32Array(music.length);

const note = (midi, start, length, level, harmonics, fade) => {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const from = Math.round(start * SAMPLE_RATE);
  const count = Math.round((length + 0.05) * SAMPLE_RATE);
  for (let i = 0; i < count && from + i < music.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const envelope = Math.min(1, t / 0.006) * Math.exp(-t * fade) * Math.min(1, (length + 0.05 - t) / 0.05);
    let value = 0;
    harmonics.forEach((amount, index) => {
      value += amount * Math.sin(2 * Math.PI * frequency * (index + 1) * t);
    });
    music[from + i] += value * envelope * level;
  }
};

// A repeatable noise source, so the same words always make the same file.
let seed = 7;
const noise = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};

const brush = (start, length, level) => {
  const from = Math.round(start * SAMPLE_RATE);
  let previous = 0;
  for (let i = 0; i < length * SAMPLE_RATE && from + i < music.length; i += 1) {
    const value = noise();
    music[from + i] += (value - previous) * 0.5 * Math.exp((-i / SAMPLE_RATE) * (4 / length)) * level;
    previous = value;
  }
};

const kick = (start, level) => {
  const from = Math.round(start * SAMPLE_RATE);
  for (let i = 0; i < 0.16 * SAMPLE_RATE && from + i < music.length; i += 1) {
    const t = i / SAMPLE_RATE;
    music[from + i] += Math.sin(2 * Math.PI * (52 * t + 2.2 * (1 - Math.exp(-t * 38)))) * Math.exp(-t * 22) * level;
  }
};

const TUBA = [1, 0.55, 0.25, 0.1];
const SQUEEZEBOX = [1, 0.5, 0.45, 0.2, 0.18];
const BELLS = [1, 0.12, 0.3, 0.05];

// Chords as semitones above the key note, one for every 2 beats.
const CHORDS = { C: [0, 4, 7], F: [5, 9, 12], G: [-5, -1, 2, 5], D: [2, 6, 9], a: [-3, 0, 4] };

// Four lines of tune. Notes are steps of the scale (8 is the high key note, 0 the note
// under the low one), three for every beat; "." holds the note before it.
const VERSE = [
  { chords: 'C a F G', tune: '1.3 5.3 653 5.. 4.6 8.6 756 7..' },
  { chords: 'C a G C', tune: '1.3 5.3 653 5.. 7.5 432 320 1..' },
  { chords: 'F C D G', tune: '6.4 8.6 5.3 8.5 6.f 9.6 789 5..' },
  { chords: 'C F G C', tune: '5.3 8.5 686 4.6 543 2.0 1.3 1..' }
];
const STEPS = { 0: -1, 1: 0, 2: 2, 3: 4, 4: 5, f: 6, 5: 7, 6: 9, 7: 11, 8: 12, 9: 14 };

const playTune = (tune, beat, key, level) => {
  const steps = tune.replaceAll(' ', '');
  [...steps].forEach((step, index) => {
    if (step === '.') return;
    let length = 1;
    while (steps[index + length] === '.') length += 1;
    note(key + 12 + STEPS[step], (beat + index / 3) * BEAT, (length * BEAT) / 3, level, BELLS, 4);
  });
};

const playBand = (chords, beat, key) => {
  chords.split(' ').forEach((name, index) => {
    const chord = CHORDS[name];
    [0, 1].forEach((half) => {
      const start = (beat + index * 2 + half) * BEAT;
      note(key - 24 + chord[half === 0 ? 0 : 2], start, BEAT * 0.6, 0.3, TUBA, 5);
      [1, 2].forEach((third) =>
        chord.forEach((step) => note(key + step, start + (third * BEAT) / 3, BEAT * 0.22, 0.055, SQUEEZEBOX, 6))
      );
      if (half === 0) kick(start, 0.4);
      else brush(start, 0.12, 0.3);
      [0, 1, 2].forEach((third) => brush(start + (third * BEAT) / 3, 0.035, third === 0 ? 0.1 : 0.06));
    });
  });
};

const KEY = 60;
const keyOfLine = (index) => KEY + Math.min(5, Math.floor(index / 8)); // climbs as the song goes on

playBand('C F G C', 0, KEY);
playTune(VERSE[3].tune, 0, KEY, 0.2);
lines.forEach((_, index) => {
  const { chords, tune } = VERSE[index % VERSE.length];
  const beat = INTRO_BEATS + index * LINE_BEATS;
  playBand(chords, beat, keyOfLine(index));
  playTune(tune, beat, keyOfLine(index), 0.13);
  if (index % VERSE.length === 0) brush(beat * BEAT, 0.7, 0.35);
});

// Ta-da!
const lastKey = keyOfLine(lines.length - 1);
[[0, 7], [1, 11], [2, 12]].forEach(([beat, step]) => {
  const start = (endBeat + beat) * BEAT;
  const length = beat === 2 ? BEAT * 3 : BEAT * 0.7;
  const chord = beat === 1 ? CHORDS.G : CHORDS.C;
  note(lastKey - 24 + chord[0], start, length, 0.35, TUBA, 2);
  chord.forEach((semitones) => note(lastKey + semitones, start, length, 0.1, SQUEEZEBOX, 1.5));
  note(lastKey + 12 + step, start, length, 0.22, BELLS, 1.5);
  kick(start, 0.45);
  brush(start, beat === 2 ? 1.1 : 0.15, 0.4);
});

// --- Mix -------------------------------------------------------------------

const loudness = (samples) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
items.forEach((item) => {
  const level = 0.17 / loudness(item.samples);
  const from = Math.round(startOf(item) * SAMPLE_RATE);
  item.samples.forEach((value, i) => {
    voice[from + i] += value * level;
  });
});

// The band plays a little softer while someone is speaking.
const musicLevel = 0.075 / loudness(music);
let duck = 1;
const mix = music.map((value, i) => {
  const target = Math.abs(voice[i]) > 0.02 ? 0.72 : 1;
  duck += (target - duck) * (target < duck ? 0.002 : 0.0001);
  return Math.tanh(value * musicLevel * duck * 1.15 + voice[i] * 1.15) * 0.9;
});

fs.writeFileSync(sampleFile || SONG, encodeMp3(mix, SAMPLE_RATE));
if (sampleFile) {
  console.log(`${sampleVoices}: ${songSeconds.toFixed(0)}s`);
  process.exit();
}

const cues = items.map((item) => [Number(Math.max(0, startOf(item)).toFixed(2)), item.id || null]);
fs.writeFileSync(
  CUES,
  `// Generated by scripts/make-intro-song.mjs. Do not edit by hand.
// When each country is named in public/intro-song.mp3: [seconds, country id].
// null marks a sentence that names no country.

export const introSongCues = [
${cues.map((cue) => `  ${JSON.stringify(cue).replace(',', ', ').replaceAll('"', "'")}`).join(',\n')}
];
`
);

// --- Report ----------------------------------------------------------------

items.forEach((item, index) => {
  const next = items[index + 1];
  const overlap = next ? startOf(item) + seconds(item) - startOf(next) : 0;
  if (overlap > 0.03 || item.speed > 1.45) {
    console.log(`${item.words}: speed ${item.speed.toFixed(2)}, runs ${Math.max(0, overlap).toFixed(2)}s into the next`);
  }
});
const peak = mix.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
console.log(
  `${flags.length} countries, ${songSeconds.toFixed(0)}s, ${(fs.statSync(SONG).size / 1024).toFixed(0)} KB, peak ${peak.toFixed(2)}`
);
