import { countryFacts } from './countryFacts.js';
import { greetingRecordings } from './greetingRecordings.js';
import { clip, recording } from './recordingUtils.js';

// Commons source descriptions and phrase spellings are documented in docs/goodbye-audio.md.
// A missing entry deliberately uses the same browser-voice fallback as Hello.
const french = clip('Fr-Au%20revoir.oga', 'Arka Voltchek, CC BY 2.5');
const english = clip('En-us-goodbye.ogg', 'Dvortygirl, CC BY-SA 3.0');
const dutch = clip('Nl-tot%20ziens.ogg', 'Jcwf, CC BY-SA 3.0 / GFDL');

const recordingsByLanguage = {
  French: recording(french),
  German: recording(clip('DE%20Tsch%C3%BCss%20GT.ogg', 'GeoTrinity, CC BY-SA 3.0')),
  // These phrases naturally mean both hello and goodbye.
  Italian: greetingRecordings.italy,
  Greek: greetingRecordings.greece,
  Hungarian: greetingRecordings.hungary,
  Japanese: recording(clip('Ja-sayonara.ogg', 'TAKASUGI Shinji, CC BY-SA 3.0')),
  Korean: recording(clip(encodeURIComponent('안녕히 계세요.ogg'), 'HappyMidnight, CC BY-SA 4.0')),
  Mandarin: recording(clip(encodeURIComponent('Zh-zàijiàn.ogg'), 'Wei Gao, Vion Nicolas / The Shtooka Project, CC BY 2.0 FR')),
  Ukrainian: recording(clip(encodeURIComponent('Uk-до побачення.ogg'), 'Женя Музика, Nicolas Vion / The Shtooka Project, CC BY 3.0 US')),
  Polish: recording(clip('Pl-do%20widzenia.ogg', 'Tomasz "odder" Kozlowski, CC BY-SA 2.5')),
  Spanish: recording(clip('Es-adi%C3%B3s.ogg', 'Fibonacci, CC BY-SA 2.5')),
  Portuguese: recording(clip(encodeURIComponent('LL-Q5146 (por)-Cathodography-tchau.wav'), 'Cathodography / Lingua Libre, CC0')),
  English: recording(english),
  Swahili: recording(clip('Sw-ke-kwaheri.flac', 'Waithera Were, CC BY-SA 4.0')),
  Swedish: recording(clip('Sv-Hej%20d%C3%A5%201.ogg', 'Caesar, CC BY-SA 3.0')),
  Turkish: recording(clip(encodeURIComponent('LL-Q256 (tur)-ToprakM-güle güle.wav'), 'ToprakM / Lingua Libre, CC BY 4.0')),
  Russian: recording(clip(encodeURIComponent('Ru-до свидания.ogg'), 'The Shtooka Project, CC BY 2.0 FR')),
  Dutch: recording(dutch),
  Romanian: recording(clip(encodeURIComponent('LL-Q7913 (ron)-KlaudiuMihaila-la revedere.wav'), 'KlaudiuMihaila / Lingua Libre, CC BY-SA 4.0')),
  Finnish: recording(clip('Fi-n%C3%A4kemiin.ogg', 'Vassilik, CC BY-SA 3.0')),
  Czech: recording(clip(encodeURIComponent('LL-Q9056 (ces)-Ghost4Man-na shledanou.wav'), 'Ghost4Man / Lingua Libre, CC0')),
  Arabic: recording(clip(encodeURIComponent('مع السلامة.ogg'), 'TwoThirty, public domain')),
  Filipino: recording(clip(encodeURIComponent('LL-Q34057 (tgl)-Onatmakunat-Paalam.wav'), 'Onatmakunat / Lingua Libre, CC BY 4.0')),
  'English and French': recording(english, french),
  'Dutch and French': recording(dutch, french),
  'French and English': recording(french, english),
  'Italian and Latin': recording(
    ...greetingRecordings.italy.clips,
    clip('La-cls-vale.ogg', 'EncycloPetey, CC BY-SA 3.0')
  )
};

// Countries whose farewell differs from the one recorded for their language above.
const portugueseAdeus = recording(clip('Pt%20adeus.ogg', 'Memie, CC BY-SA 3.0'));
const recordingsByCountry = {
  angola: portugueseAdeus,
  'sao-tome-and-principe': portugueseAdeus,
  andorra: recording(clip(encodeURIComponent('Ca-Adéu.mp3'), 'gonsalet, CC BY-SA 4.0'))
};

export const goodbyeRecordings = Object.fromEntries(
  Object.entries(countryFacts)
    .map(([countryId, fact]) => [
      countryId,
      recordingsByCountry[countryId] || recordingsByLanguage[fact.language]
    ])
    .filter(([, phraseRecording]) => phraseRecording)
);
