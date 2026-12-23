// Look-alike pairs. Areas are [left, top, right, bottom] as fractions of a flag.
// kind 'tap':     tap the different part on either flag
// kind 'compare': the flags overlap with a slider, for shades and proportions
//
// "look" swaps a flag's everyday game colors for its official shades when the
// exact shade is the whole point of the pair.

const center = [0.36, 0.2, 0.64, 0.8];
const everywhere = [0, 0, 1, 1];

export const twinPairs = [
  {
    id: 'chad-romania',
    flagIds: ['chad', 'romania'],
    look: { romania: { 'blue-stripe': '#002b7f', 'yellow-stripe': '#fecb00', 'red-stripe': '#c60c30' } },
    kind: 'compare',
    bottom: 'chad',
    top: 'romania',
    slider: 0.17,
    prompt: 'Slide to compare. Then tap the stripe that is a different shade.',
    areas: { chad: [[0, 0, 1 / 3, 1]] },
    note: 'These two are almost exactly the same! Chad\'s blue is just a little darker than Romania\'s blue.'
  },
  {
    id: 'indonesia-monaco',
    flagIds: ['indonesia', 'monaco'],
    kind: 'compare',
    bottom: 'indonesia',
    top: 'monaco',
    slider: 1,
    prompt: 'Monaco is on top of Indonesia. Tap the part that sticks out.',
    areas: { indonesia: [[250 / 300, 0, 1, 1]] },
    note: 'Both flags are red over white, but Monaco\'s flag is not as wide. Poland uses the same colors upside down: white over red!',
    bonusFlagId: 'poland'
  },
  {
    id: 'ireland-ivory-coast',
    flagIds: ['ireland', 'ivory-coast'],
    kind: 'tap',
    prompt: 'Tap a stripe that is in a different place.',
    areas: {
      ireland: [[0, 0, 1 / 3, 1], [2 / 3, 0, 1, 1]],
      'ivory-coast': [[0, 0, 1 / 3, 1], [2 / 3, 0, 1, 1]]
    },
    note: 'They use the same colors in the opposite order. From the flagpole, Ireland starts with green and Côte d\'Ivoire starts with orange.',
    noteSpeech: 'They use the same colors in the opposite order. From the flagpole, Ireland starts with green and Coat dee-vwahr starts with orange.'
  },
  {
    id: 'netherlands-luxembourg',
    flagIds: ['netherlands', 'luxembourg'],
    kind: 'compare',
    bottom: 'luxembourg',
    top: 'netherlands',
    slider: 0.5,
    prompt: 'Slide to compare. Then tap something that is different.',
    areas: { luxembourg: [[0, 2 / 3, 1, 1], [0.9, 0, 1, 1]] },
    note: 'Both have red, white and blue stripes. Luxembourg\'s blue is lighter, and its flag is a little longer.'
  },
  {
    id: 'australia-new-zealand',
    flagIds: ['australia', 'new-zealand'],
    kind: 'tap',
    prompt: 'Tap the stars that are different.',
    areas: {
      australia: [[0.55, 0.14, 0.9, 0.76], [0.15, 0.6, 0.35, 0.86]],
      'new-zealand': [[0.55, 0.14, 0.9, 0.76], [0.15, 0.6, 0.35, 0.86]]
    },
    note: 'Look at the stars! Australia has six white stars, with a big one under the Union Jack. New Zealand has four red stars with white edges.'
  },
  {
    id: 'norway-iceland',
    flagIds: ['norway', 'iceland'],
    kind: 'tap',
    prompt: 'Tap a color that has swapped places.',
    areas: { norway: [everywhere], iceland: [everywhere] },
    note: 'The colors are swapped! Norway is red with a blue cross. Iceland is blue with a red cross. Both crosses have white edges.'
  },
  {
    id: 'senegal-mali',
    flagIds: ['senegal', 'mali'],
    kind: 'tap',
    prompt: 'Tap the place that is different.',
    areas: { senegal: [center], mali: [center] },
    note: 'Both have green, yellow and red stripes. Senegal has a green star in the middle, and Mali does not.'
  },
  {
    id: 'andorra-moldova',
    flagIds: ['andorra', 'moldova'],
    kind: 'tap',
    prompt: 'Tap the part that is different.',
    areas: { andorra: [center], moldova: [center] },
    note: 'Look in the middle! Moldova has an eagle, and Andorra has a shield.'
  },
  {
    id: 'haiti-liechtenstein',
    flagIds: ['haiti', 'liechtenstein'],
    kind: 'tap',
    prompt: 'Tap a part that only one flag has.',
    areas: {
      haiti: [[0.325, 0.26, 0.675, 0.74]],
      liechtenstein: [[0.1, 0.09, 0.3, 0.37]]
    },
    note: 'Haiti has a palm tree picture on a white panel, and Liechtenstein has a gold crown. At the 1936 Olympics, people noticed their plain flags matched, so Liechtenstein added the crown!'
  }
];
