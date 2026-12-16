import { $, $$ } from './utils.js';
import { stages, weathers } from './state.js';

const icons = [
  '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  '<path d="M6 18a4 4 0 0 1-1-8 6 6 0 0 1 11-2 5 5 0 0 1 2 10Z"/>',
  '<path d="M6 14a4 4 0 0 1-1-8 6 6 0 0 1 11-2 5 5 0 0 1 2 10M7 17l-1 3m6-3-1 3m6-3-1 3"/>',
  '<path d="M6 14a4 4 0 0 1-1-8 6 6 0 0 1 11-2 5 5 0 0 1 2 10M5 17l-2 4m8-4-2 4m8-4-2 4M12 1v4"/>',
  '<path d="M3 8h12M7 12h14M2 16h13M9 20h11"/>',
  '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M8 4l4 3 4-3M8 20l4-3 4 3"/>',
];

export function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('show'), 2200);
}

export function initHUD(callbacks) {
  const stageElements = stages.map((stage, index) => {
    const button = document.createElement('button');
    button.className = 'stage';
    button.innerHTML = `<span class="dot"></span><span><span class="name">${stage.name}</span><span class="en">${stage.en}</span></span>`;
    button.addEventListener('click', () => callbacks.onStage(index));
    $('#stages').appendChild(button);
    return button;
  });

  const weatherElements = weathers.map((weather, index) => {
    const button = document.createElement('button');
    button.className = `wbtn${index === 0 ? ' active' : ''}`;
    button.innerHTML = `<svg viewBox="0 0 24 24">${icons[index]}</svg><span>${weather.name}</span>`;
    button.addEventListener('click', () => {
      callbacks.onWeather(index);
      callbacks.onAutoWeather(false);
    });
    $('#weatherGrid').appendChild(button);
    return button;
  });

  $('#timeScrub').addEventListener('input', (event) => callbacks.onTime(+event.target.value));
  $('#play').addEventListener('click', () => callbacks.onPlay());
  $('#timeSpeed').addEventListener('change', (event) => callbacks.onSpeed(+event.target.value));
  $$('.preset').forEach((button) => button.addEventListener('click', () => {
    $$('.preset').forEach((item) => item.classList.toggle('active', item === button));
    callbacks.onTime(+button.dataset.time);
  }));
  $('#growth').addEventListener('change', (event) => callbacks.onGrowth(+event.target.value));
  $('#lock').addEventListener('change', (event) => callbacks.onLock(event.target.checked));
  $('#cinematic').addEventListener('click', () => callbacks.onCinematic());
  $('#zen').addEventListener('click', () => callbacks.onZen());
  $('#autoWeather').addEventListener('click', () => callbacks.onAutoWeather());
  $('#soundless').addEventListener('click', () => callbacks.onReset());
  addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'h' || event.key === 'Escape') callbacks.onZen();
  });

  function refreshStage(index) {
    stageElements.forEach((element, i) => {
      element.classList.toggle('active', i === index);
      element.classList.toggle('passed', i < index);
    });
    $('#stageCount').textContent = `${String(index + 1).padStart(2, '0')} / 06`;
    $('#age').textContent = stages[index].age;
    $('#stageDesc').textContent = stages[index].desc;
  }

  function refreshWeather(index) {
    weatherElements.forEach((element, i) => element.classList.toggle('active', i === index));
    $('#weatherEn').textContent = weathers[index].en;
  }

  function setPlaying(playing) {
    $('#playIcon').innerHTML = playing
      ? '<path d="M2 1h3v10H2zm5 0h3v10H7z"/>'
      : '<path d="M2 1l9 5-9 5z"/>';
    $('#play').title = playing ? 'Pause time' : 'Play time';
  }

  function setAutoWeather(active) {
    $('#autoWeather').classList.toggle('on', active);
  }

  function setCinematic(active) {
    $('#cinematic').classList.toggle('active', active);
  }

  function updateClock(time, playing) {
    const hours = Math.floor(time) % 24;
    const minutes = Math.floor((time % 1) * 60);
    $('#clock').textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    $('#timeScrub').value = time;
    $('#period').textContent = hours < 5 ? 'Night' : hours < 8 ? 'Dawn' : hours < 11 ? 'Morning' : hours < 14 ? 'Noon' : hours < 17 ? 'Afternoon' : hours < 20 ? 'Dusk' : 'Night';
    $('#status').textContent = playing ? 'LIVING WORLD' : 'TIME SUSPENDED';
  }

  refreshStage(2);
  refreshWeather(0);
  setPlaying(true);
  return { refreshStage, refreshWeather, setPlaying, setAutoWeather, setCinematic, updateClock };
}
