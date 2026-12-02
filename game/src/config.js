// STARMAW tuning: every number that shapes how the game feels lives here, so the
// world and the renderer never disagree about the size of the arena or a speed.

export const FIELD = { width: 1280, height: 720, hudHeight: 64 };

export const PLAYER = {
  radius: 16,
  accel: 2700,
  maxSpeed: 345,
  friction: 5.2, // exponential damping per second while no key is held
  invulnerableSeconds: 2,
  startLives: 3,
};

export const MOTE = {
  radius: 9,
  baseScore: 10,
  waveScoreBonus: 2, // each wave adds this to a mote's value
  onFieldMax: 7,
  spawnSeconds: 0.65,
  lifeSeconds: 9,
  chainWindowSeconds: 3,
  chainStep: 0.25, // multiplier gained per chained mote
  chainMaxSteps: 8, // chain multiplier tops out at x3
};

export const WRAITH = {
  radius: 15,
  baseScore: 25,
  baseSpeed: 92,
  speedPerWave: 15,
  maxSpeed: 245,
  turnRate: 2.6, // radians per second it can bend toward the player
  spawnWarnSeconds: 0.6, // a ring shows where a wraith will appear before it can hurt you
};

export const PULSE = {
  cooldownSeconds: 2.4,
  expandSpeed: 640,
  maxRadius: 192,
  bandWidth: 34, // a wraith dies when the ring's front passes within this of its centre
  lineWidth: 5,
};

export const WAVE = {
  firstCount: 5,
  countPerWave: 3,
  maxCount: 27,
  spawnSeconds: 0.9, // gap between wraiths of one wave arriving
  spawnSecondsFloor: 0.34,
  clearBonus: 100,
  bannerSeconds: 1.6,
  restSeconds: 1.4, // quiet beat between the last kill of a wave and the next banner
};

export const EXTRA_LIFE_SCORES = [1500, 4000, 8000];

export const COLORS = {
  spaceTop: '#04060f',
  spaceBottom: '#0b1132',
  nebulaA: 'rgba(64, 44, 140, 0.20)',
  nebulaB: 'rgba(10, 90, 110, 0.16)',
  nebulaC: 'rgba(140, 30, 80, 0.12)',
  mawCore: '#aefcff',
  mawGlow: '#19d3ff',
  mawRing: '#0e7ea6',
  moteCore: '#fff3b0',
  moteGlow: '#ffb52e',
  wraithBody: '#ff3860',
  wraithDark: '#8f1030',
  wraithEye: '#ffe3ec',
  pulse: '#7df9ff',
  hudText: '#e8f6ff',
  hudDim: '#7f95b5',
  danger: '#ff4d6d',
  gold: '#ffd166',
};
