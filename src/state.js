import { clamp, lerp, smooth } from './utils.js';

export const stageFraming = [
  { p: [3.4, 2.6, 4.8], t: [0, 1.85, 0] },
  { p: [10, 5.8, 14], t: [0, 4.1, 0] },
  { p: [21, 10.5, 30], t: [0, 7.6, 0] },
  { p: [20, 10, 29], t: [0, 7.1, 0] },
  { p: [18, 9.2, 26], t: [0, 6.4, 0] },
  { p: [20, 9.5, 29], t: [0, 6.5, 0] },
];

export const state = {
  time: 18.4,
  playing: true,
  speed: 360,
  stage: 2,
  stageVisual: 2,
  weather: 0,
  weatherBlend: new Float32Array(6),
  autoWeather: false,
  weatherTimer: 0,
  growth: 0,
  cinematic: true,
  zen: false,
  lightning: 0,
};

export const stages = [
  { name: 'Seedling', en: 'FIRST SPARK', age: 'Year 1 · Awakening', desc: 'A thread of light stirs beneath the stone, gathering the courage to reach for the sky.' },
  { name: 'Sapling', en: 'GROWTH', age: 'Year 48 · Taking Root', desc: 'Silver bark unfolds as aerial roots seek the ancient stone. The first blue Soul Flames open their eyes.' },
  { name: 'Mature', en: 'RADIANCE', age: 'Year 384 · Soulfire Bloom', desc: 'Aurora leaves unfurl above a labyrinth of roots. Every hanging flame holds a memory not yet forgotten.' },
  { name: 'Senescent', en: 'FADING', age: 'Year 1,260 · Falling Light', desc: 'The crown thins. Spirit Leaves dissolve into luminous dust while a few amber Soul Flames tremble in the wind.' },
  { name: 'Withered', en: 'LAST EMBER', age: 'Year 2,080 · Embers', desc: 'The Spirit Veins fall silent. Bare branches keep their long vigil, with only ash and wind for company.' },
  { name: 'Dead Snag', en: 'SILENCE', age: 'Year 3,000 · Stillness', desc: 'A charcoal and ash-white skeleton points toward heaven. Only the wind and occasional falling ash remain.' },
];

export const weathers = [
  { name: 'Clear', en: 'CLEAR' },
  { name: 'Overcast', en: 'OVERCAST' },
  { name: 'Spirit Rain', en: 'RAIN' },
  { name: 'Storm', en: 'STORM' },
  { name: 'Mist', en: 'MIST' },
  { name: 'Snow', en: 'SNOW' },
];

export function setStage(index) {
  state.stage = clamp(Math.round(index), 0, stages.length - 1);
  return state.stage;
}

export function setWeather(index) {
  state.weather = clamp(Math.round(index), 0, weathers.length - 1);
  return state.weather;
}

export function tickState(rawDt, { onStageChange, onWeatherChange } = {}) {
  if (state.playing) state.time = (state.time + rawDt * state.speed / 3600) % 24;

  let growthEnded = false;
  if (state.growth > 0) {
    state.stageVisual += rawDt * state.growth / 80;
    if (state.stageVisual >= 5.99) {
      state.stageVisual = 5;
      state.growth = 0;
      growthEnded = true;
    } else {
      const nextStage = Math.floor(state.stageVisual + 0.15);
      if (nextStage !== state.stage) {
        setStage(nextStage);
        onStageChange?.(state.stage);
      }
    }
  } else {
    state.stageVisual = lerp(state.stageVisual, state.stage, 1 - Math.exp(-rawDt * 2.4));
    if (Math.abs(state.stageVisual - state.stage) < 0.012) state.stageVisual = state.stage;
  }

  for (let i = 0; i < 6; i++) {
    state.weatherBlend[i] = lerp(state.weatherBlend[i], i === state.weather ? 1 : 0, 1 - Math.exp(-rawDt * 1.2));
  }

  if (state.autoWeather) {
    state.weatherTimer += rawDt;
    if (state.weatherTimer > 28) {
      state.weatherTimer = 0;
      setWeather((state.weather + 1) % weathers.length);
      onWeatherChange?.(state.weather);
    }
  }

  const sv = state.stageVisual;
  const vitality = sv < 2 ? smooth(0, 2, sv) : 1 - smooth(2, 5, sv);
  const leafness = sv < 2 ? smooth(0.5, 2, sv) : 1 - smooth(2.8, 4.7, sv);
  return { growthEnded, vitality, leafness };
}
