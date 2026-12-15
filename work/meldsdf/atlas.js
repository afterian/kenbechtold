const atlas = document.querySelector('#atlas');
const choices = [...atlas.querySelectorAll('[data-atlas-key]')];
const modes = atlas.querySelector('[data-atlas-modes]');
const studioButton = modes.querySelector('[data-atlas-mode="studio"]');
const liveButton = modes.querySelector('[data-atlas-mode="live"]');
const viewMessage = atlas.querySelector('[data-atlas-view-message]');
const hint = atlas.querySelector('[data-atlas-hint]');
const image = atlas.querySelector('[data-atlas-image]');
const zoom = atlas.querySelector('[data-atlas-zoom]');
const canvas = atlas.querySelector('[data-atlas-canvas]');
const controls = atlas.querySelector('[data-atlas-controls]');
const announcement = atlas.querySelector('[data-atlas-announcement]');
const inputs = Object.fromEntries([...controls.querySelectorAll('[data-atlas-param]')]
  .map(input => [input.dataset.atlasParam, input]));
const outputs = Object.fromEntries(Object.entries(inputs)
  .map(([param, input]) => [param, input.parentElement.querySelector('output')]));

const levelLimits = {
  gyroid: [-1, 1],
  diamond: [-.6, .6],
  primitive: [-1.2, 1.2],
  neovius: [-2, 2],
  iwp: [-2, 2],
  double: [-.5, 2]
};
const formatValue = {
  pitch: value => `${value.toFixed(1)} mm`,
  wall: value => `${value.toFixed(1)} mm`,
  level: value => value.toFixed(2),
  depth: value => `${value} · ${(20 ** value).toLocaleString('en-US')} cells`,
  cut: value => `${value}%`
};

let choice = choices.find(link => link.getAttribute('aria-current') === 'true');
let key = choice.dataset.atlasKey;
let settings;
let resetCamera = true;
let wantsLive = false;
let manualEntry = false;
let unavailable = false;
let hasDrawn = false;
let request = 0;
let rendererModule;
let renderer;

function baseline() {
  return { key, pitch: 9, wall: 1.2, level: key === 'double' ? .95 : 0, depth: 2, cut: 0 };
}

function updateReadout(param) {
  const text = formatValue[param](settings[param]);
  outputs[param].value = text;
  inputs[param].setAttribute('aria-valuetext', text);
}

function updateControls() {
  const isMenger = key === 'menger';
  [inputs.level.min, inputs.level.max] = levelLimits[key] ?? levelLimits.diamond;
  for (const [param, input] of Object.entries(inputs)) {
    input.parentElement.hidden = param === 'depth' ? !isMenger : isMenger && param !== 'cut';
    input.value = settings[param];
    updateReadout(param);
  }
}

function showView(live) {
  const visible = live && hasDrawn;
  canvas.hidden = !live;
  canvas.toggleAttribute('data-atlas-loading', live && !visible);
  canvas.tabIndex = visible ? 0 : -1;
  if (visible) canvas.removeAttribute('aria-hidden');
  else canvas.setAttribute('aria-hidden', 'true');
  controls.hidden = !visible;
  hint.hidden = !visible;
  zoom.hidden = visible;
  studioButton.setAttribute('aria-pressed', String(!visible));
  liveButton.setAttribute('aria-pressed', String(visible));
  if (manualEntry && visible && document.activeElement === liveButton) {
    // Bring the newly opened controls into view without hiding the model under the contact bar.
    const overflow = controls.getBoundingClientRect().bottom - window.innerHeight + 12;
    const room = canvas.getBoundingClientRect().top - (document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0) - 8;
    if (overflow > 0 && room > 0) window.scrollBy({ top: Math.min(overflow, room), behavior: 'instant' });
  }
}

function fallBack() {
  const active = document.activeElement;
  const restoreFocus = modes.contains(active) || active === canvas || controls.contains(active);
  unavailable = true;
  wantsLive = false;
  showView(false);
  modes.hidden = true;
  viewMessage.textContent = '3D is unavailable. You can still open the studio images.';
  if (restoreFocus) zoom.focus({ preventScroll: true });
}

function draw() {
  if (!wantsLive || !renderer) return;
  try {
    renderer.set({ ...settings }, resetCamera);
    resetCamera = false;
  } catch {
    fallBack();
  }
}

function revealLive() {
  hasDrawn = true;
  if (!wantsLive) return;
  showView(true);
  viewMessage.textContent = '';
  if (manualEntry && document.activeElement === liveButton) canvas.focus({ preventScroll: true });
}

async function openLive(manual = false) {
  manualEntry = manual;
  if (wantsLive || unavailable) return;
  wantsLive = true;
  const currentRequest = ++request;
  if (!hasDrawn) viewMessage.textContent = 'Opening 3D preview…';
  if (!renderer) {
    try {
      const { createAtlasRenderer } = await (rendererModule ??= import('./atlas-renderer.js?v=turn-1'));
      if (request !== currentRequest) return;
      showView(true);
      renderer = createAtlasRenderer(canvas, fallBack, revealLive);
    } catch {
      if (request === currentRequest) fallBack();
      return;
    }
  } else {
    showView(true);
  }
  draw();
  if (manualEntry && hasDrawn && wantsLive && document.activeElement === liveButton) canvas.focus({ preventScroll: true });
}

function selectStudy(link) {
  if (link === choice) return;
  choice.removeAttribute('aria-current');
  choice = link;
  choice.setAttribute('aria-current', 'true');
  key = choice.dataset.atlasKey;
  settings = baseline();
  resetCamera = true;

  const isMenger = key === 'menger';
  const name = choice.querySelector('span').textContent;
  const index = String(choices.indexOf(choice) + 1).padStart(2, '0');
  const medianWall = atlas.querySelector(`[data-atlas-wall-median="${key}"]`);
  atlas.querySelector('[data-atlas-index]').textContent = `${index} / 07`;
  atlas.querySelector('[data-atlas-name]').textContent = name;
  atlas.querySelector('[data-atlas-observation]').textContent = choice.dataset.atlasObservation;
  atlas.querySelector('[data-atlas-volume]').textContent = isMenger ? '22 × 22 × 22 mm' : '22 × 22 × 16 mm';
  atlas.querySelector('[data-atlas-settings]').textContent = isMenger ? 'Depth 2 · 400 cells' :
    `9 mm pitch · 1.2 mm nominal wall · level ${settings.level}`;
  atlas.querySelector('[data-atlas-measurement]').hidden = isMenger;
  if (medianWall) atlas.querySelector('[data-atlas-median]').textContent = medianWall.textContent;
  image.alt = choice.dataset.atlasAlt;
  image.src = choice.href;
  zoom.href = choice.href;
  zoom.dataset.meldZoom = `${name} · Studio`;
  zoom.setAttribute('aria-label', `Enlarge the ${name} studio render`);
  canvas.setAttribute('aria-label', `Rotate ${name} in 3D`);
  announcement.textContent = `${name}, study ${index} of 7`;
  updateControls();
  draw();
}

function randomChoice(options) {
  return options[Math.floor(Math.random() * options.length)];
}

for (const [position, link] of choices.entries()) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    selectStudy(link);
  });
  link.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (position - 1 + choices.length) % choices.length; break;
      case 'ArrowRight': next = (position + 1) % choices.length; break;
      case 'Home': next = 0; break;
      case 'End': next = choices.length - 1; break;
      default: return;
    }
    event.preventDefault();
    choices[next].focus();
    selectStudy(choices[next]);
  });
}

for (const [param, input] of Object.entries(inputs)) {
  input.addEventListener('input', () => {
    settings[param] = input.valueAsNumber;
    updateReadout(param);
    draw();
  });
}

studioButton.addEventListener('click', () => {
  request += 1;
  wantsLive = false;
  showView(false);
  viewMessage.textContent = '';
});
liveButton.addEventListener('click', () => openLive(true));
atlas.querySelector('[data-atlas-reset]').addEventListener('click', () => {
  settings = baseline();
  resetCamera = true;
  updateControls();
  draw();
  announcement.textContent = 'Preview reset to studio settings.';
});
atlas.querySelector('[data-atlas-shuffle]').addEventListener('click', () => {
  if (key === 'menger') {
    settings.depth = randomChoice([1, 2, 3].filter(value => value !== settings.depth));
  } else {
    const [minLevel, maxLevel] = levelLimits[key];
    const offset = Math.round((maxLevel - minLevel) * 3) / 20;
    settings.pitch = randomChoice([7, 7.5, 9, 10.5, 11, 12.5].filter(value => Math.abs(value - settings.pitch) >= 1.5));
    settings.wall = randomChoice([.9, 1, 1.3, 1.5]);
    settings.level = Number((baseline().level + offset * randomChoice([-1, 0, 1])).toFixed(2));
  }
  settings.cut = randomChoice([0, 15, 30, 45].filter(value => Math.abs(value - settings.cut) >= 10));
  resetCamera = true;
  updateControls();
  draw();
  announcement.textContent = 'Preview shuffled.';
});

settings = baseline();
updateControls();
modes.hidden = false;

if ('IntersectionObserver' in window) {
  const atlasObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    atlasObserver.disconnect();
    // Either mode button takes precedence over automatic entry.
    if (request === 0) openLive();
  }, { rootMargin: '500px 0px' });
  atlasObserver.observe(atlas.querySelector('.atlas-stage'));
} else {
  openLive();
}
