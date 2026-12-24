import { EAGLE_PATH } from './emblemPaths.js';
import { COLORS, color, flags, region, starPoints } from './flags.js';

// Flags that are drawn like the paintable ones but are not in Flag Painter yet.
// To make one paintable, move it into the list in flags.js and add its country
// facts, animal fact and speech language.

const rect = (x, y, width, height) => ({ x, y, width, height });

const tricolorBands = (colors, width, labels) =>
  colors.map((name, index) =>
    region({
      id: `${name}-stripe`,
      label: labels[index],
      type: 'rect',
      attrs: rect((index * width) / 3, 0, width / 3, 200),
      correctColor: COLORS[name],
      hint: `The ${labels[index].toLowerCase()} is ${name}.`
    })
  );

const bandLabels = ['Left stripe', 'Middle stripe', 'Right stripe'];

// Moves and resizes a path that is drawn around 0,0.
const placePath = (path, cx, cy, scale) => {
  let axis = 0;
  return path.replace(/-?\d+(\.\d+)?/g, (value) => {
    const placed = Number(value) * scale + (axis % 2 === 0 ? cx : cy);
    axis += 1;
    return placed.toFixed(1);
  });
};

export const libraryFlags = [
  {
    id: 'chad',
    name: 'Chad',
    difficulty: 'easy',
    viewBox: '0 0 300 200',
    mapPosition: { x: 52.12, y: 53.11, region: 'africa' },
    palette: [{ name: 'Dark Blue', hex: '#002664' }, { name: 'Yellow', hex: '#fecb00' }, { name: 'Red', hex: '#c60c30' }],
    previewColors: ['#002664', '#fecb00', '#c60c30'],
    regions: [
      region({ id: 'blue-stripe', label: 'Blue stripe', type: 'rect', attrs: rect(0, 0, 100, 200), correctColor: '#002664', hint: 'A very dark blue is on the flagpole side.' }),
      region({ id: 'yellow-stripe', label: 'Yellow stripe', type: 'rect', attrs: rect(100, 0, 100, 200), correctColor: '#fecb00', hint: 'Yellow is in the middle.' }),
      region({ id: 'red-stripe', label: 'Red stripe', type: 'rect', attrs: rect(200, 0, 100, 200), correctColor: '#c60c30', hint: 'Red is on the free end.' })
    ]
  },
  {
    id: 'monaco',
    name: 'Monaco',
    difficulty: 'easy',
    viewBox: '0 0 250 200',
    mapPosition: { x: 49, y: 36.29, region: 'europe' },
    palette: [color('red'), color('white')],
    previewColors: [COLORS.red, COLORS.white],
    regions: [
      region({ id: 'red-stripe', label: 'Top red stripe', type: 'rect', attrs: rect(0, 0, 250, 100), correctColor: COLORS.red, hint: 'Red is the top half.' }),
      region({ id: 'white-stripe', label: 'Bottom white stripe', type: 'rect', attrs: rect(0, 100, 250, 100), correctColor: COLORS.white, hint: 'White is the bottom half.' })
    ]
  },
  {
    id: 'ivory-coast',
    name: 'Côte d\'Ivoire',
    difficulty: 'easy',
    viewBox: '0 0 300 200',
    mapPosition: { x: 45.4, y: 57.25, region: 'africa' },
    palette: [color('orange'), color('white'), color('green')],
    previewColors: [COLORS.orange, COLORS.white, COLORS.green],
    regions: tricolorBands(['orange', 'white', 'green'], 300, bandLabels)
  },
  {
    id: 'luxembourg',
    name: 'Luxembourg',
    difficulty: 'easy',
    viewBox: '0 0 333.33 200',
    mapPosition: { x: 48.63, y: 32.26, region: 'europe' },
    palette: [color('red'), color('white'), { name: 'Light Blue', hex: '#00a3e0' }],
    previewColors: [COLORS.red, COLORS.white, '#00a3e0'],
    regions: [
      region({ id: 'red-stripe', label: 'Top red stripe', type: 'rect', attrs: rect(0, 0, 333.33, 66.67), correctColor: COLORS.red, hint: 'Red is the top stripe.' }),
      region({ id: 'white-stripe', label: 'Middle white stripe', type: 'rect', attrs: rect(0, 66.67, 333.33, 66.67), correctColor: COLORS.white, hint: 'White is the middle stripe.' }),
      region({ id: 'blue-stripe', label: 'Bottom light blue stripe', type: 'rect', attrs: rect(0, 133.34, 333.33, 66.66), correctColor: '#00a3e0', hint: 'The bottom stripe is a light blue.' })
    ]
  },
  {
    id: 'senegal',
    name: 'Senegal',
    difficulty: 'medium',
    viewBox: '0 0 300 200',
    mapPosition: { x: 42.84, y: 53.12, region: 'africa' },
    palette: [color('green'), color('yellow'), color('red')],
    previewColors: [COLORS.green, COLORS.yellow, COLORS.red],
    regions: [
      ...tricolorBands(['green', 'yellow', 'red'], 300, bandLabels),
      region({ id: 'green-star', label: 'Green star', type: 'polygon', attrs: { points: starPoints(150, 100.3, 33.2, 12.7) }, correctColor: COLORS.green, strokeWidth: 2, hint: 'The star in the middle is green.' })
    ]
  },
  {
    id: 'mali',
    name: 'Mali',
    difficulty: 'easy',
    viewBox: '0 0 300 200',
    mapPosition: { x: 46.38, y: 51.16, region: 'africa' },
    palette: [color('green'), color('yellow'), color('red')],
    previewColors: [COLORS.green, COLORS.yellow, COLORS.red],
    regions: tricolorBands(['green', 'yellow', 'red'], 300, bandLabels)
  },
  {
    id: 'moldova',
    name: 'Moldova',
    difficulty: 'hard',
    viewBox: '0 0 400 200',
    mapPosition: { x: 54.86, y: 33.84, region: 'europe' },
    palette: [{ name: 'Blue', hex: '#0046ae' }, { name: 'Yellow', hex: '#ffd200' }, { name: 'Red', hex: '#cc092f' }, color('brown')],
    previewColors: ['#0046ae', '#ffd200', '#cc092f'],
    regions: [
      region({ id: 'blue-stripe', label: 'Left blue stripe', type: 'rect', attrs: rect(0, 0, 133.33, 200), correctColor: '#0046ae', hint: 'Blue is next to the flagpole.' }),
      region({ id: 'yellow-stripe', label: 'Middle yellow stripe', type: 'rect', attrs: rect(133.33, 0, 133.34, 200), correctColor: '#ffd200', hint: 'Yellow is in the middle.' }),
      region({ id: 'red-stripe', label: 'Right red stripe', type: 'rect', attrs: rect(266.67, 0, 133.33, 200), correctColor: '#cc092f', hint: 'Red goes on the free end.' }),
      region({ id: 'brown-eagle', label: 'Eagle', type: 'path', attrs: { d: placePath(EAGLE_PATH, 200, 98, 1.12) }, correctColor: COLORS.brown, strokeWidth: 2, hint: 'The eagle in the middle is brown.' }),
      region({ id: 'shield-top', label: 'Top of the shield', type: 'path', attrs: { d: 'M182 80 H218 V98 H182 Z' }, correctColor: '#cc092f', strokeWidth: 2, hint: 'The top of the eagle\'s shield is red.' }),
      region({ id: 'shield-bottom', label: 'Bottom of the shield', type: 'path', attrs: { d: 'M182 98 H218 V108 C218 117 208 121 200 125 C192 121 182 117 182 108 Z' }, correctColor: '#0046ae', strokeWidth: 2, hint: 'The bottom of the eagle\'s shield is blue.' })
    ]
  },
  {
    id: 'haiti',
    name: 'Haiti',
    difficulty: 'hard',
    viewBox: '0 0 333.33 200',
    mapPosition: { x: 26.88, y: 50.85, region: 'caribbean' },
    palette: [{ name: 'Blue', hex: '#00209f' }, { name: 'Red', hex: '#d21034' }, color('white'), color('green'), color('brown')],
    previewColors: ['#00209f', '#ffffff', '#d21034'],
    regions: [
      region({ id: 'blue-stripe', label: 'Top blue stripe', type: 'rect', attrs: rect(0, 0, 333.33, 100), correctColor: '#00209f', hint: 'Blue is the top half.' }),
      region({ id: 'red-stripe', label: 'Bottom red stripe', type: 'rect', attrs: rect(0, 100, 333.33, 100), correctColor: '#d21034', hint: 'Red is the bottom half.' }),
      region({ id: 'white-panel', label: 'White panel', type: 'rect', attrs: rect(108.3, 52, 116.7, 96), correctColor: COLORS.white, strokeWidth: 3, hint: 'The panel in the middle is white.' }),
      region({ id: 'green-hill', label: 'Green hill', type: 'path', attrs: { d: 'M110 146.5 C130 126 203 126 223.5 146.5 Z' }, correctColor: COLORS.green, strokeWidth: 2, hint: 'The hill at the bottom of the panel is green.' }),
      region({ id: 'palm-trunk', label: 'Palm tree trunk', type: 'path', attrs: { d: 'M163 78 H170.5 L172 132 H161.5 Z' }, correctColor: COLORS.brown, strokeWidth: 2, hint: 'The trunk of the palm tree is brown.' }),
      region({ id: 'palm-leaves', label: 'Palm tree leaves', type: 'path', attrs: { d: 'M166.7 80 C158 78 148 84 143 95 C140 82 148 72 158 71 C151 66 144 66 138 70 C143 60 156 58 166.7 67 C177 58 190 60 195 70 C189 66 182 66 175 71 C185 72 193 82 190 95 C185 84 175 78 166.7 80 Z' }, correctColor: COLORS.green, strokeWidth: 2, hint: 'The leaves of the palm tree are green.' })
    ]
  },
  {
    id: 'liechtenstein',
    name: 'Liechtenstein',
    difficulty: 'medium',
    viewBox: '0 0 333.33 200',
    mapPosition: { x: 49.6, y: 34.06, region: 'europe' },
    palette: [{ name: 'Blue', hex: '#002b7f' }, { name: 'Red', hex: '#ce1126' }, { name: 'Gold', hex: '#ffd83d' }],
    previewColors: ['#002b7f', '#ffd83d', '#ce1126'],
    regions: [
      region({ id: 'blue-stripe', label: 'Top blue stripe', type: 'rect', attrs: rect(0, 0, 333.33, 100), correctColor: '#002b7f', hint: 'Blue is the top half.' }),
      region({ id: 'red-stripe', label: 'Bottom red stripe', type: 'rect', attrs: rect(0, 100, 333.33, 100), correctColor: '#ce1126', hint: 'Red is the bottom half.' }),
      region({ id: 'gold-crown', label: 'Gold crown', type: 'path', attrs: { d: 'M43 73 L36 48 C38 36 52 32 63.5 37 V31 H57.5 V25 H63.5 V19 H69.8 V25 H75.8 V31 H69.8 V37 C81 32 95 36 97 48 L90 73 Z' }, correctColor: '#ffd83d', strokeWidth: 2, hint: 'The prince\'s crown in the corner is gold.' }),
      region({ id: 'crown-band', label: 'Crown band', type: 'path', attrs: { d: 'M40.5 64 H92.5 L90 73 H43 Z' }, correctColor: '#ffd83d', strokeWidth: 2, hint: 'The band of the crown is gold too.' })
    ]
  }
];

// Every flag the game can draw, wherever it is used.
export const allFlags = [...flags, ...libraryFlags];
