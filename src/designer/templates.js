// Flag layouts. Each one returns regions in the same shape as flags.js, so they
// are drawn and filled exactly like the flags in Flag Painter.

export const FLAG_HEIGHT = 200;

export const RATIOS = [
  { id: '2:3', width: 300, title: 'Regular', note: 'Most flags', exampleFlagId: 'france' },
  { id: '1:2', width: 400, title: 'Long', note: 'Like the United Kingdom', exampleFlagId: 'united-kingdom' },
  { id: '1:1', width: 200, title: 'Square', note: 'Like Switzerland', exampleFlagId: 'switzerland' }
];

export const getFlagWidth = (ratioId) =>
  (RATIOS.find((ratio) => ratio.id === ratioId) || RATIOS[0]).width;

const H = FLAG_HEIGHT;
const rect = (id, label, x, y, width, height) => ({
  id,
  label,
  type: 'rect',
  attrs: { x, y, width, height }
});
const polygon = (id, label, points) => ({ id, label, type: 'polygon', attrs: { points } });
const field = (W) => rect('field', 'Background', 0, 0, W, H);

// Backgrounds cut up by a cross, so each piece takes its own color. partOf lets
// flags saved when the background was one piece keep their color.
const fieldPiece = (place, points) => ({
  ...polygon(`field-${place.replace(' ', '-')}`, `Background, ${place}`, points),
  partOf: 'field'
});
const fieldCorners = (W, x, y) => [
  fieldPiece('top left', `0,0 ${x},0 ${x},${y} 0,${y}`),
  fieldPiece('top right', `${x},0 ${W},0 ${W},${y} ${x},${y}`),
  fieldPiece('bottom left', `0,${y} ${x},${y} ${x},${H} 0,${H}`),
  fieldPiece('bottom right', `${x},${y} ${W},${y} ${W},${H} ${x},${H}`)
];
const fieldTriangles = (W) => {
  const center = `${W / 2},${H / 2}`;
  return [
    fieldPiece('top', `0,0 ${W},0 ${center}`),
    fieldPiece('right', `${W},0 ${W},${H} ${center}`),
    fieldPiece('bottom', `${W},${H} 0,${H} ${center}`),
    fieldPiece('left', `0,${H} 0,0 ${center}`)
  ];
};

const crossPath = (W, cx, cy, thickness, left = 0, right = W, top = 0, bottom = H) => {
  const half = thickness / 2;
  return `M${cx - half} ${top} H${cx + half} V${cy - half} H${right} V${cy + half} H${cx + half} V${bottom} H${cx - half} V${cy + half} H${left} V${cy - half} H${cx - half} Z`;
};

const saltirePoints = (W) => {
  const ty = 22;
  const tx = (ty * W) / H;
  return [
    [0, 0], [tx, 0], [W / 2, H / 2 - ty], [W - tx, 0], [W, 0], [W, ty],
    [W / 2 + tx, H / 2], [W, H - ty], [W, H], [W - tx, H], [W / 2, H / 2 + ty],
    [tx, H], [0, H], [0, H - ty], [W / 2 - tx, H / 2], [0, ty]
  ].map((point) => point.join(',')).join(' ');
};

const nordicCross = (W, withBorder) => {
  const cx = W * 0.37;
  return [
    ...fieldCorners(W, cx, H / 2),
    ...(withBorder
      ? [{ id: 'cross-border', label: 'Cross border', type: 'path', attrs: { d: crossPath(W, cx, H / 2, 58) } }]
      : []),
    { id: 'cross', label: 'Cross', type: 'path', attrs: { d: crossPath(W, cx, H / 2, withBorder ? 28 : 38) } }
  ];
};

export const getCantonSize = (W) => ({ width: W * 0.42, height: (H * 4) / 7 });

const cantonRegion = (W) => {
  const { width, height } = getCantonSize(W);
  return rect('canton', 'Corner box', 0, 0, width, height);
};

const STRIPE_NAMES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];

const TEMPLATES = {
  blank: { caption: 'Blank: start from scratch.', regions: (W) => [field(W)] },
  'horizontal-3': {
    caption: 'Three stripes: like Germany.',
    regions: (W) =>
      ['Top', 'Middle', 'Bottom'].map((name, index) =>
        rect(`band-${index + 1}`, `${name} stripe`, 0, (index * H) / 3, W, H / 3)
      )
  },
  'vertical-3': {
    caption: 'Tall stripes: like France and Italy.',
    regions: (W) =>
      ['Left', 'Middle', 'Right'].map((name, index) =>
        rect(`band-${index + 1}`, `${name} stripe`, (index * W) / 3, 0, W / 3, H)
      )
  },
  'horizontal-2': {
    caption: 'Two halves: like Poland and Ukraine.',
    regions: (W) => [
      rect('band-1', 'Top half', 0, 0, W, H / 2),
      rect('band-2', 'Bottom half', 0, H / 2, W, H / 2)
    ]
  },
  nordic: {
    caption: 'Nordic cross: like Sweden and Norway.',
    extra: { id: 'nordic-border', add: 'Add cross border', remove: 'Remove cross border' },
    regions: (W) => nordicCross(W, false)
  },
  'nordic-border': {
    variantOf: 'nordic',
    regions: (W) => nordicCross(W, true)
  },
  saltire: {
    caption: 'X cross: like Scotland.',
    regions: (W) => [...fieldTriangles(W), polygon('saltire', 'X cross', saltirePoints(W))]
  },
  plus: {
    caption: 'Plus cross: like Switzerland.',
    regions: (W) => [
      field(W),
      {
        id: 'cross',
        label: 'Cross',
        type: 'path',
        attrs: { d: crossPath(W, W / 2, H / 2, 40, W / 2 - 65, W / 2 + 65, H / 2 - 65, H / 2 + 65) }
      }
    ]
  },
  'hoist-triangle': {
    caption: 'Side triangle: like Czechia.',
    regions: (W) => [
      rect('band-1', 'Top stripe', 0, 0, W, H / 2),
      rect('band-2', 'Bottom stripe', 0, H / 2, W, H / 2),
      polygon('triangle', 'Triangle', `0,0 ${W * 0.45},${H / 2} 0,${H}`)
    ]
  },
  canton: {
    caption: 'Corner box: like the United States.',
    extra: { id: 'canton-stripes', add: 'Add stripes', remove: 'Remove stripes' },
    regions: (W) => [field(W), cantonRegion(W)]
  },
  'canton-stripes': {
    variantOf: 'canton',
    regions: (W) => [
      ...STRIPE_NAMES.map((name, index) =>
        rect(`stripe-${index + 1}`, `${name} stripe`, 0, (index * H) / 7, W, H / 7)
      ),
      cantonRegion(W)
    ]
  },
  diagonal: {
    caption: 'Diagonal: like Papua New Guinea.',
    regions: (W) => [
      polygon('upper', 'Top corner', `0,0 ${W},0 ${W},${H}`),
      polygon('lower', 'Bottom corner', `0,0 ${W},${H} 0,${H}`)
    ]
  },
  disc: {
    caption: 'Big circle: like Japan.',
    regions: (W) => [
      field(W),
      { id: 'disc', label: 'Circle', type: 'circle', attrs: { cx: W / 2, cy: H / 2, r: 60 } }
    ]
  }
};

export const pickableTemplates = Object.entries(TEMPLATES)
  .filter(([, template]) => !template.variantOf)
  .map(([id, template]) => ({ id, caption: template.caption }));

export const isTemplate = (id) => Object.hasOwn(TEMPLATES, id);

export const getTemplateRegions = (templateId, ratioId) =>
  TEMPLATES[templateId].regions(getFlagWidth(ratioId));

// The optional cross border or stripes: which layout to switch to, and the label.
export const getTemplateToggle = (templateId) => {
  const { extra, variantOf } = TEMPLATES[templateId];
  if (extra) return { nextTemplate: extra.id, label: extra.add };
  if (variantOf) return { nextTemplate: variantOf, label: TEMPLATES[variantOf].extra.remove };
  return null;
};
