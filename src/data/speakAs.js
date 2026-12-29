// What the computer voice says, kept separate from what the screen shows.
//
// Every field is optional. A country only needs an entry when the text on
// screen would be mispronounced.
// - name, capital: a string, read by an English voice.
// - hello, goodbye: { text, phonetic, lang }, or a list of them for bilingual phrases.
//     text      what a voice for that language reads (native spelling)
//     phonetic  respelling for an English voice, used only when the device has
//               no voice for the language
//     lang      only needed when it differs from speechLanguages.js
//
// Listen to every entry on a real device at /voice-test.

const say = (text, phonetic, lang) => ({ text, phonetic, ...(lang ? { lang } : {}) });

const helloInEnglish = say('Hello', 'Hello', 'en-US');
const goodbyeInEnglish = say('Goodbye', 'Goodbye', 'en-US');
const bonjour = say('Bonjour', 'bohn-zhoor');
const auRevoir = say('Au revoir', 'oh ruh-vwahr');
const hallo = say('Hallo', 'hah-loh');
const totZiens = say('Tot ziens', 'toht zeens');
const maAsSalama = say('مع السلامة', 'mah ah-sah-lah-mah');
const dovidenja = say('Doviđenja', 'doh-vee-jen-yah');
const tschuess = say('Tschüss', 'chooss');

const french = { hello: bonjour, goodbye: auRevoir };
const spanish = { hello: say('Hola', 'oh-lah'), goodbye: say('Adiós', 'ah-dee-ohs') };
const portuguese = { hello: say('Olá', 'oh-lah'), goodbye: say('Tchau', 'chow') };
const portugueseAdeus = { hello: portuguese.hello, goodbye: say('Adeus', 'ah-deh-oosh') };
const greek = { hello: say('Γεια σας', 'yah sahss'), goodbye: say('Γεια σας', 'yah sahss') };
const dutch = { hello: hallo, goodbye: totZiens };
const korean = {
  hello: say('안녕하세요', 'ahn-nyung-hah-seh-yo'),
  goodbye: say('안녕히 계세요', 'ahn-nyung-hee geh-seh-yo')
};
const arabicSalam = { hello: say('سلام', 'sah-lahm'), goodbye: maAsSalama };

const inLanguage = (lang, phrase) => ({ ...phrase, lang });

export const speakAs = {
  // Flags that only appear in Twin Flags
  'ivory-coast': { name: 'Coat dee-vwahr' },
  haiti: { name: 'Hay-tee' },
  liechtenstein: { name: 'Lick-ten-stine' },

  france: french,
  germany: { hello: hallo, goodbye: tschuess },
  italy: { hello: say('Ciao', 'chow'), goodbye: say('Ciao', 'chow') },
  japan: {
    hello: say('こんにちは', 'kohn-nee-chee-wah'),
    goodbye: say('さようなら', 'sah-yoh-nah-rah')
  },
  bangladesh: {
    hello: say('নমস্কার', 'naw-mosh-kar'),
    goodbye: say('ভালো থাকবেন', 'bhah-loh thahk-ben')
  },
  ukraine: {
    capital: 'Keev',
    hello: say('Привіт', 'prih-veet'),
    goodbye: say('До побачення', 'doh poh-bah-chen-nyah')
  },
  poland: {
    hello: say('Cześć', 'cheshch'),
    goodbye: say('Do widzenia', 'doh vee-dzen-yah')
  },
  nigeria: { hello: say('Sannu', 'sahn-noo'), goodbye: say('Sai an jima', 'sigh ahn jee-mah') },
  ghana: { hello: say('Agoo', 'ah-goh'), goodbye: say('Nante yie', 'nahn-tee yee-eh') },
  mexico: spanish,
  'south-africa': {
    hello: say('Sawubona', 'sah-woo-boh-nah'),
    goodbye: say('Hamba kahle', 'hahm-bah gah-shleh')
  },
  brazil: { ...portuguese, capital: 'Brazilia' },
  'united-states': { capital: 'Washington, D C' },
  kenya: { hello: say('Jambo', 'jahm-boh'), goodbye: say('Kwaheri', 'kwah-heh-ree') },
  spain: spanish,
  canada: {
    hello: [helloInEnglish, inLanguage('fr-CA', bonjour)],
    goodbye: [goodbyeInEnglish, inLanguage('fr-CA', auRevoir)]
  },
  argentina: spanish,
  india: {
    hello: say('नमस्ते', 'nuh-muh-stay'),
    goodbye: say('फिर मिलेंगे', 'feer mih-layn-gay')
  },
  greece: greek,
  sweden: { hello: say('Hej', 'hey'), goodbye: say('Hej då', 'hey daw') },
  switzerland: { hello: say('Grüezi', 'groo-et-see'), goodbye: say('Adieu', 'ah-dyuh') },
  turkey: { hello: say('Merhaba', 'mair-hah-bah'), goodbye: say('Güle güle', 'goo-leh goo-leh') },
  croatia: { hello: say('Bok', 'bohk'), goodbye: dovidenja },
  hungary: { hello: say('Szia', 'see-ah'), goodbye: say('Szia', 'see-ah') },
  latvia: {
    hello: say('Sveiki', 'svay-kee'),
    goodbye: say('Uz redzēšanos', 'ooz red-zay-shah-nohs')
  },
  lithuania: { hello: say('Labas', 'lah-bahs'), goodbye: say('Viso gero', 'vee-soh geh-roh') },
  denmark: { hello: say('Hej', 'hi'), goodbye: say('Farvel', 'far-vel') },
  greenland: {
    capital: 'Nook',
    hello: say('Aluu', 'ah-loo'),
    goodbye: say('Takuss', 'tah-kooss')
  },
  'north-korea': korean,
  russia: { hello: say('Привет', 'pree-vyet'), goodbye: say('До свидания', 'duh svee-dah-nyah') },
  ethiopia: { hello: say('ሰላም', 'seh-lahm'), goodbye: say('ቻው', 'chow') },
  suriname: dutch,
  jamaica: { hello: say('Wah gwaan', 'wah gwahn'), goodbye: say('Likkle more', 'lickle more') },
  ireland: { hello: say('Dia dhuit', 'dee-ah gwit'), goodbye: say('Slán', 'slawn') },
  netherlands: dutch,
  belgium: {
    hello: [inLanguage('nl-BE', hallo), inLanguage('fr-BE', bonjour)],
    goodbye: [inLanguage('nl-BE', totZiens), inLanguage('fr-BE', auRevoir)]
  },
  austria: { hello: say('Servus', 'sair-voos'), goodbye: tschuess },
  romania: {
    hello: say('Bună', 'boo-nuh'),
    goodbye: say('La revedere', 'lah reh-veh-deh-reh')
  },
  indonesia: { hello: say('Halo', 'hah-loh'), goodbye: say('Sampai jumpa', 'sahm-pie joom-pah') },
  vietnam: { hello: say('Xin chào', 'sin chow'), goodbye: say('Tạm biệt', 'tahm bee-et') },
  finland: { hello: say('Hei', 'hey'), goodbye: say('Näkemiin', 'nack-eh-meen') },
  norway: { hello: say('Hei', 'hi'), goodbye: say('Ha det bra', 'hah deh brah') },
  czechia: { hello: say('Ahoj', 'ah-hoy'), goodbye: say('Na shledanou', 'nah skleh-dah-noh') },
  portugal: portuguese,
  morocco: arabicSalam,
  egypt: { hello: say('أهلًا', 'ah-lahn'), goodbye: maAsSalama },
  'south-korea': korean,
  thailand: {
    hello: say('สวัสดี', 'sah-wah-dee'),
    goodbye: say('แล้วพบกันใหม่', 'laa-ow pope gun my')
  },
  philippines: { hello: say('Kumusta', 'koo-moos-tah'), goodbye: say('Paalam', 'pah-ah-lahm') },
  'new-zealand': { hello: say('Kia ora', 'kee-ah or-ah'), goodbye: say('Haere rā', 'high-reh rah') },
  china: { hello: say('你好', 'nee how'), goodbye: say('再见', 'dzigh jee-en') },
  colombia: { ...spanish, capital: 'Boh-guh-tah' },
  peru: spanish,
  'costa-rica': spanish,
  'united-arab-emirates': { hello: say('مرحبا', 'mar-hah-bah'), goodbye: maAsSalama },
  iceland: { hello: say('Halló', 'hah-loh'), goodbye: say('Bless', 'bless') },
  chile: spanish,
  cuba: spanish,
  israel: { hello: say('שלום', 'shah-lohm'), goodbye: say('להתראות', 'leh-hit-rah-oht') },
  pakistan: {
    hello: say('السلام علیکم', 'ah-sah-lahm-oo ah-lay-koom'),
    goodbye: say('خدا حافظ', 'khoo-dah hah-fiz')
  },
  venezuela: spanish,
  mongolia: { hello: say('Сайн уу', 'sighn oo'), goodbye: say('Баяртай', 'bye-ar-tie') },
  bolivia: { ...spanish, capital: 'Soo-kray and La Pahz' },
  cameroon: {
    capital: 'Yah-oon-day',
    hello: [inLanguage('fr-CM', bonjour), helloInEnglish],
    goodbye: [inLanguage('fr-CM', auRevoir), goodbyeInEnglish]
  },
  palau: {
    capital: 'En-geh-rool-mood',
    hello: say('Alii', 'ah-lee'),
    goodbye: say('Mechikung', 'meh-ee-koong')
  },
  'timor-leste': {
    name: 'Tee-mor Lesh-tay',
    hello: say('Bondia', 'bohn dee-ah'),
    goodbye: say('Ha\'u ba lai', 'how bah lie')
  },
  cyprus: greek,
  albania: {
    hello: say('Përshëndetje', 'per-shen-det-yeh'),
    goodbye: say('Mirupafshim', 'meer-oo-pahf-sheem')
  },
  kyrgyzstan: {
    hello: say('Салам', 'sah-lahm'),
    goodbye: say('Жакшы калыңыз', 'jahk-shuh kah-luh-nguhz')
  },
  kazakhstan: {
    hello: say('Сәлем', 'sah-lem'),
    goodbye: say('Сау болыңыз', 'sow boh-luh-nguhz')
  },
  seychelles: { hello: say('Bonzour', 'bohn-zoor'), goodbye: say('Orevwar', 'oh-reh-vwahr') },
  'cape-verde': { ...portuguese, capital: 'Pry-uh' },
  mozambique: portuguese,
  'marshall-islands': {
    capital: 'Mah-joor-oh',
    hello: say('Iakwe', 'yahk-way'),
    goodbye: say('Iakwe', 'yahk-way')
  },
  gabon: french,
  bosnia: { hello: say('Zdravo', 'zdrah-voh'), goodbye: dovidenja },
  nauru: {
    name: 'Nah-oo-roo',
    capital: 'Yah-ren',
    hello: say('Ekamawir omo', 'eh-kah-mah-weer oh-moh'),
    goodbye: say('Tarawong', 'tah-rah-wong')
  },
  'dominican-republic': spanish,
  honduras: spanish,
  'sierra-leone': { hello: say('Kushe', 'koo-sheh'), goodbye: say('A de go', 'ah deh goh') },
  'st-kitts-and-nevis': { name: 'Saint Kitts and Neevis', capital: 'Bass-tair' },
  algeria: arabicSalam,
  sudan: arabicSalam,
  'vatican-city': {
    hello: say('Salve', 'sahl-veh'),
    goodbye: [say('Ciao', 'chow', 'it-IT'), say('Vale', 'wah-leh', 'la-VA')]
  },
  uzbekistan: { hello: say('Salom', 'sah-lohm'), goodbye: say('Xayr', 'khigh-ir') },
  cambodia: {
    capital: 'Puh-nom Pen',
    hello: say('សួស្តី', 'soo-uh-sday'),
    goodbye: say('លាសិនហើយ', 'lee-ah sen high')
  },
  laos: {
    capital: 'Vyen-tyahn',
    hello: say('ສະບາຍດີ', 'sah-bye-dee'),
    goodbye: say('ລາກ່ອນ', 'lah gawn')
  },
  myanmar: {
    capital: 'Nay-pee-daw',
    hello: say('မင်္ဂလာပါ', 'ming-gah-lah-bah'),
    // The everyday Burmese farewell is borrowed from English.
    goodbye: say('Bye bye', 'bye bye', 'en-US')
  },
  angola: portugueseAdeus,
  'sao-tome-and-principe': {
    ...portugueseAdeus,
    name: 'Sao Toe-may and Prin-sip-ay',
    capital: 'Sao Toe-may'
  },
  andorra: {
    capital: 'Andorra la Vell-yah',
    hello: say('Hola', 'oh-lah'),
    goodbye: say('Adéu', 'ah-deh-oo')
  },
  'antigua-and-barbuda': {
    name: 'An-tee-guh and Bar-byoo-duh',
    capital: 'Saint John\'s'
  },
  kuwait: { hello: say('مرحبا', 'mar-hah-bah'), goodbye: maAsSalama },
  bhutan: {
    name: 'Boo-tahn',
    capital: 'Tim-pooh',
    hello: say('སྐུ་གཟུགས་བཟང་པོ་ལགས', 'koo-zoo zahng-poh lah'),
    goodbye: say('ལོག་ཤུལ་ལས་འབྱལ་གེ', 'lohk shoo lay jell gay')
  },
  'st-vincent': { name: 'Saint Vincent and the Grenadeens' },
  barbados: { name: 'Bar-bay-dohss' },
  lesotho: {
    name: 'Leh-soo-too',
    capital: 'Mah-seh-roo',
    hello: say('Lumela', 'doo-meh-lah'),
    goodbye: say('Sala hantle', 'sah-lah hahn-tleh')
  },
  botswana: {
    capital: 'Hah-boh-roh-nay',
    hello: say('Dumela', 'doo-meh-lah'),
    goodbye: say('Sala sentle', 'sah-lah sen-tleh')
  },
  grenada: { name: 'Gruh-nay-duh', capital: 'Saint George\'s' },
  dominica: { name: 'Dom-in-ee-kuh', capital: 'Roh-zoh' }
};
