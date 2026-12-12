// Lantern Labyrinth: shared constants.
export const VIEW = { width: 1024, height: 680 };
export const BOARD = { x: 28, y: 28, size: 624 };
export const PANEL = { x: 676, y: 28, width: 320, height: 624 };
export const COLORS = {
  bg: '#0b1020', panel: '#131a30', panelEdge: '#2a3560',
  wall: '#33406e', wallTop: '#46548c', floor: '#1a2242', floorSeen: '#141b36',
  fog: '#0d1226', player: '#ffd166', playerCore: '#fff3c4',
  exit: '#7bf1a8', ember: '#ff9f5a', text: '#eef1ff', dim: '#9aa6d6',
  accent: '#8ecbff', danger: '#ff7b8a',
};
export const LEVELS = [
  { cols: 15, rows: 15, embers: 5, braid: 0.10, name: 'Ember Hollow' },
  { cols: 19, rows: 19, embers: 7, braid: 0.08, name: 'The Long Dark' },
  { cols: 23, rows: 23, embers: 9, braid: 0.06, name: 'Cathedral of Turns' },
  { cols: 27, rows: 27, embers: 11, braid: 0.05, name: 'The Sunken Spiral' },
  { cols: 31, rows: 31, embers: 13, braid: 0.04, name: 'Heart of the Labyrinth' },
];
