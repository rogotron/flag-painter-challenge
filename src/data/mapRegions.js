// The map is drawn in a box of this size. See worldMapPaths.js.
export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 520;

// view: the part of the map to zoom to, as x, y, width, height.
// minWidth: how small the zoomed map may get, in pixels, before it scrolls.
// A flag's mapPosition is a percentage of the whole map plus one of these ids.
export const mapRegions = [
  { id: 'north-america', name: 'North America', view: [20, 0, 400, 275], minWidth: 520 },
  { id: 'caribbean', name: 'Caribbean and Central America', view: [215, 230, 105, 68], minWidth: 640 },
  { id: 'south-america', name: 'South America', view: [220, 280, 200, 215], minWidth: 420 },
  { id: 'europe', name: 'Europe', view: [400, 85, 210, 130], minWidth: 940 },
  { id: 'africa', name: 'Africa', view: [385, 200, 270, 225], minWidth: 620 },
  { id: 'asia', name: 'Asia', view: [545, 130, 325, 220], minWidth: 820 },
  { id: 'oceania', name: 'Australia and Oceania', view: [790, 280, 210, 190], minWidth: 420 }
];
