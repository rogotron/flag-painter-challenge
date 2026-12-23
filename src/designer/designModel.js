import { FLAG_HEIGHT, getCantonSize, getFlagWidth, isTemplate } from './templates.js';
import { symbols } from './symbols.js';

// A design is plain JSON:
// { id, name, ratio, template, regionColors, shapes, createdAt, updatedAt }
// A shape's x and y are 0-1 across and down the flag. scale is 0-1 of the flag's
// height, so symbols keep their proportions on every flag shape.

export const MIN_SCALE = 0.12;
export const MAX_SCALE = 3;
const MAX_SHAPES = 60;
const MAX_HISTORY = 100;
const ROTATION_SNAP_DEGREES = 6;

const createId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const createDesign = (ratio, template) => {
  const now = new Date().toISOString();
  return {
    id: createId('flag'),
    name: '',
    ratio,
    template,
    regionColors: {},
    shapes: [],
    createdAt: now,
    updatedAt: now
  };
};

export const copyDesign = (design) => {
  const now = new Date().toISOString();
  return {
    ...design,
    id: createId('flag'),
    name: design.name ? `${design.name} copy` : '',
    createdAt: now,
    updatedAt: now
  };
};

// Guards against damaged or outdated saved data.
export const isValidDesign = (design) =>
  Boolean(design) &&
  typeof design.id === 'string' &&
  isTemplate(design.template) &&
  typeof design.regionColors === 'object' &&
  design.regionColors !== null &&
  Array.isArray(design.shapes) &&
  design.shapes.every((shape) => shape && Object.hasOwn(symbols, shape.type));

export const sortShapes = (shapes) => [...shapes].sort((a, b) => a.z - b.z);

// --- Snapping -------------------------------------------------------------

// x and y are 0-1; reach is how close counts as a snap, in flag units.
export const snapPosition = (ratio, x, y, reach) => {
  const width = getFlagWidth(ratio);
  const canton = getCantonSize(width);
  const cantonX = canton.width / 2 / width;
  const cantonY = canton.height / 2 / FLAG_HEIGHT;

  if (Math.hypot((x - cantonX) * width, (y - cantonY) * FLAG_HEIGHT) <= reach) {
    return { x: cantonX, y: cantonY, guides: { canton: true } };
  }

  const nearest = (value, size) =>
    [1 / 2, 1 / 3, 2 / 3].find((line) => Math.abs(value - line) * size <= reach);
  const lineX = nearest(x, width);
  const lineY = nearest(y, FLAG_HEIGHT);

  return { x: lineX ?? x, y: lineY ?? y, guides: { x: lineX, y: lineY } };
};

export const snapRotation = (degrees) => {
  const turned = ((degrees % 360) + 360) % 360;
  const nearest = Math.round(turned / 45) * 45;
  return Math.abs(turned - nearest) <= ROTATION_SNAP_DEGREES ? nearest % 360 : turned;
};

// --- Editor state with undo and redo ---------------------------------------

export const createEditor = (design) => ({
  past: [],
  design,
  future: [],
  selectedId: null,
  gestureStart: null
});

const withHistory = (state, before, design) => ({
  ...state,
  past: [...state.past, before].slice(-MAX_HISTORY),
  design,
  future: [],
  gestureStart: null
});

const updateShape = (design, shapeId, change) => ({
  ...design,
  shapes: design.shapes.map((shape) =>
    shape.id === shapeId ? { ...shape, ...change } : shape
  )
});

const keepSelection = (design, selectedId) =>
  design.shapes.some((shape) => shape.id === selectedId) ? selectedId : null;

// Swaps a shape with its neighbor above (1) or below (-1), then renumbers z.
const moveInStack = (design, shapeId, step) => {
  const ordered = sortShapes(design.shapes);
  const from = ordered.findIndex((shape) => shape.id === shapeId);
  const to = from + step;

  if (from === -1 || to < 0 || to >= ordered.length) return design;

  [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
  return { ...design, shapes: ordered.map((shape, index) => ({ ...shape, z: index })) };
};

const cleanChange = ({ x, y, scale, ...rest }) => ({
  ...rest,
  ...(x === undefined ? {} : { x: clamp(x, 0, 1) }),
  ...(y === undefined ? {} : { y: clamp(y, 0, 1) }),
  ...(scale === undefined ? {} : { scale: clamp(scale, MIN_SCALE, MAX_SCALE) })
});

export const editorReducer = (state, action) => {
  const { design, selectedId } = state;
  const commit = (next) => (next === design ? state : withHistory(state, design, next));

  switch (action.type) {
    case 'select':
      return { ...state, selectedId: action.shapeId };

    case 'fill':
      return design.regionColors[action.regionId] === action.color
        ? state
        : commit({
            ...design,
            regionColors: { ...design.regionColors, [action.regionId]: action.color }
          });

    case 'template':
      return commit({ ...design, template: action.template });

    case 'add': {
      if (design.shapes.length >= MAX_SHAPES) return state;
      const isStripe = action.shapeType === 'stripe';
      const shape = {
        id: createId('shape'),
        type: action.shapeType,
        x: 0.5,
        y: 0.5,
        scale: isStripe ? getFlagWidth(design.ratio) / FLAG_HEIGHT : 0.4,
        rotation: 0,
        color: action.color,
        z: Math.max(-1, ...design.shapes.map((item) => item.z)) + 1
      };
      return { ...commit({ ...design, shapes: [...design.shapes, shape] }), selectedId: shape.id };
    }

    case 'change':
      return selectedId ? commit(updateShape(design, selectedId, cleanChange(action.change))) : state;

    case 'duplicate': {
      const original = design.shapes.find((shape) => shape.id === selectedId);
      if (!original || design.shapes.length >= MAX_SHAPES) return state;
      const copy = {
        ...original,
        id: createId('shape'),
        x: clamp(original.x + (original.x > 0.85 ? -0.08 : 0.08), 0, 1),
        y: clamp(original.y + (original.y > 0.85 ? -0.08 : 0.08), 0, 1),
        z: Math.max(...design.shapes.map((item) => item.z)) + 1
      };
      return { ...commit({ ...design, shapes: [...design.shapes, copy] }), selectedId: copy.id };
    }

    case 'delete':
      return selectedId
        ? {
            ...commit({
              ...design,
              shapes: design.shapes.filter((shape) => shape.id !== selectedId)
            }),
            selectedId: null
          }
        : state;

    case 'stack':
      return selectedId ? commit(moveInStack(design, selectedId, action.step)) : state;

    // A drag changes the design many times but becomes a single undo step.
    case 'gesture-start':
      return { ...state, gestureStart: design };

    case 'gesture-change':
      return state.gestureStart
        ? { ...state, design: updateShape(design, selectedId, cleanChange(action.change)) }
        : state;

    case 'gesture-end':
      if (!state.gestureStart) return state;
      return JSON.stringify(state.gestureStart) === JSON.stringify(design)
        ? { ...state, design: state.gestureStart, gestureStart: null }
        : withHistory(state, state.gestureStart, design);

    case 'undo': {
      if (state.past.length === 0 || state.gestureStart) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        past: state.past.slice(0, -1),
        design: previous,
        future: [design, ...state.future],
        selectedId: keepSelection(previous, selectedId)
      };
    }

    case 'redo': {
      if (state.future.length === 0 || state.gestureStart) return state;
      const [next, ...future] = state.future;
      return {
        ...state,
        past: [...state.past, design],
        design: next,
        future,
        selectedId: keepSelection(next, selectedId)
      };
    }

    default:
      return state;
  }
};
