import { EAGLE_PATH } from '../data/emblemPaths.js';
import { starPoints } from '../data/flags.js';

// Original shapes drawn around 0,0. A shape with scale 1 is as tall as the flag:
// 100 units here equal the flag height. size is [width, height] in those units.

const star = (points, inner) => `M${starPoints(0, 0, 50, inner, points)} Z`;

const sunPath = () => {
  const rays = Array.from({ length: 12 }, (_, index) => {
    const at = (radius, offset) => {
      const angle = ((index * 30 + offset) * Math.PI) / 180;
      return `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
    };
    return `M${at(30, -11)} L${at(50, 0)} L${at(30, 11)} Z`;
  });
  return `M-25 0 A25 25 0 1 1 25 0 A25 25 0 1 1 -25 0 Z ${rays.join(' ')}`;
};

const LION_PATH = [
  // body and legs
  'M-20 -12 C-6 -18 18 -14 30 -12 C40 -9 41 2 39 12 V42 H26 V20 C16 23 4 23 -4 20 V42 H-17 V16 C-24 8 -26 -4 -20 -12 Z',
  // mane
  `M${starPoints(-24, -18, 25, 20, 11)} Z`,
  // muzzle
  'M-36 -24 L-36 -3 C-46 -1 -54 -5 -52 -13 C-51 -18 -45 -20 -36 -24 Z',
  // tail with a tuft
  'M32 -10 C46 -12 48 -24 41 -33 C36 -36 37 -46 45 -47 C54 -46 54 -36 48 -32 C56 -18 50 -2 34 -2 Z'
].join(' ');

export const symbols = {
  rectangle: { label: 'Rectangle', size: [75, 50], d: 'M-37.5 -25 H37.5 V25 H-37.5 Z', fact: 'The United States flag has a blue rectangle in the corner.' },
  circle: { label: 'Circle', size: [100, 100], d: 'M-50 0 A50 50 0 1 1 50 0 A50 50 0 1 1 -50 0 Z', fact: 'Japan and Bangladesh have a big circle on their flags.' },
  triangle: { label: 'Triangle', size: [100, 88], d: 'M0 -44 L50 44 H-50 Z', fact: 'Czechia has a blue triangle by the flagpole.' },
  stripe: { label: 'Stripe', size: [100, 11], d: 'M-50 -5.5 H50 V5.5 H-50 Z', fact: 'The United States flag has 13 stripes!' },
  star5: { label: 'Star', size: [96, 96], d: star(5, 19.1), fact: 'Stars are on more than 60 flags!' },
  star6: { label: '6-point star', size: [88, 100], d: star(6, 28.9), fact: 'A six-pointed star is on Israel\'s flag.' },
  crescent: { label: 'Moon', size: [72, 92], d: 'M28 -40 A46 46 0 1 0 28 40 A37 37 0 1 1 28 -40 Z', fact: 'A crescent moon is on the flags of Turkey and Pakistan.' },
  sun: { label: 'Sun', size: [100, 100], d: sunPath(), fact: 'Argentina and Uruguay have a sun on their flags.' },
  leaf: { label: 'Maple leaf', size: [92, 98], d: 'M0 -50 L9 -33 L18 -38 L14 -14 L26 -26 L29 -19 L43 -21 L38 -8 L46 -3 L25 15 L28 24 L4 20 V48 H-4 V20 L-28 24 L-25 15 L-46 -3 L-38 -8 L-43 -21 L-29 -19 L-26 -26 L-14 -14 L-18 -38 L-9 -33 Z', fact: 'The maple leaf is on Canada\'s flag.' },
  cross: { label: 'Cross', size: [100, 100], d: 'M-16 -50 H16 V-16 H50 V16 H16 V50 H-16 V16 H-50 V-16 H-16 Z', fact: 'Switzerland has a white cross on its flag.' },
  chevron: { label: 'Arrow stripe', size: [80, 100], d: 'M-40 -50 H-8 L40 0 L-8 50 H-40 L8 0 Z', fact: 'A sideways V shape like this is called a chevron.' },
  eagle: { label: 'Eagle', size: [100, 96], d: EAGLE_PATH, fact: 'Albania has a two-headed eagle on its flag.' },
  lion: { label: 'Lion', size: [106, 90], d: LION_PATH, fact: 'A golden lion is on Sri Lanka\'s flag.' }
};
