import safari1 from './safari1.js';
import * as M from './more.js';
export const LEVELS = { 'safari-1': safari1, ...Object.fromEntries(Object.values(M).map((d) => [d.id, d])) };
// Winterlandschaft hinter dem Hauptmenü (keine Hindernisse, läuft im Kreis)
export const MENU_LEVEL = {
  id: 'menu', theme: 'winter', length: 900, finish: 1e9, speed: [9, 9], hills: { a: 9, b: 30 },
  keys: [[0, 0, .1], [80, .005, .1], [200, .005, .12], [300, -.006, .1], [450, -.006, .12], [560, .004, .1], [700, .004, .1], [900, 0, .1]],
  obstacles: [], coins: [], items: [], hints: [], checkpoints: [],
};
