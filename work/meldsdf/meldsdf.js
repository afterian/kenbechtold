const videos = [...document.querySelectorAll('.meld-film video')];
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const visibilityThreshold = 0.25;
const filmStates = new Map(videos.map(video => [video, {
  inView: false,
  intent: 'auto',
  pendingPlays: 0,
  pendingPauses: 0,
}]));

function playFilm(video) {
  video.play().catch(() => {});
}

function revealFilm(video) {
  const { top, height } = video.getBoundingClientRect();
  const viewportTop = document.querySelector('.bar')?.getBoundingClientRect().bottom ?? 0;
  const viewportBottom = document.documentElement.clientHeight;
  const availableHeight = viewportBottom - viewportTop;
  const targetTop = height > availableHeight
    ? viewportTop + (availableHeight - height) / 2
    : Math.max(viewportTop, Math.min(top, viewportBottom - height));

  if (targetTop !== top) {
    window.scrollBy({ top: top - targetTop, behavior: 'instant' });
  }
}

function updateFilm(video, state) {
  const mayPlay = state.inView && !document.hidden
    && (state.intent === 'manual' || (state.intent === 'auto' && !motion.matches));

  if (mayPlay && video.paused) {
    video.muted = true;
    playFilm(video);
    if (!video.paused) state.pendingPlays++;
  } else if (!mayPlay && !video.paused) {
    state.pendingPauses++;
    video.pause();
  }
}

function hasSound(video) {
  return !video.muted && video.volume > 0;
}

function muteOtherFilms(video) {
  for (const other of videos) {
    if (other !== video) other.muted = true;
  }
}

for (const video of videos) {
  const state = filmStates.get(video);

  // Media events are queued even when a visibility change pauses or starts a film.
  video.addEventListener('play', () => {
    if (state.pendingPlays) state.pendingPlays--;
    else state.intent = 'manual';
    if (hasSound(video)) muteOtherFilms(video);
  });
  video.addEventListener('pause', () => {
    if (state.pendingPauses) state.pendingPauses--;
    else state.intent = 'paused';
  });
  video.addEventListener('volumechange', () => {
    if (hasSound(video)) muteOtherFilms(video);
  });
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const video = entry.target;
      const state = filmStates.get(video);
      state.inView = entry.isIntersecting && entry.intersectionRatio >= visibilityThreshold;
      updateFilm(video, state);
    }
  }, { threshold: visibilityThreshold });
  for (const video of videos) observer.observe(video);

  function updateFilms() {
    for (const [video, state] of filmStates) updateFilm(video, state);
  }

  document.addEventListener('visibilitychange', updateFilms);
  motion.addEventListener('change', updateFilms);
}

for (const button of document.querySelectorAll('[data-film-seek], [data-film-sound]')) {
  const video = document.getElementById(button.getAttribute('aria-controls'));
  const state = filmStates.get(video);
  if (!state) continue;

  if ('filmSound' in button.dataset) {
    const updateSound = () => {
      button.textContent = hasSound(video) ? 'Mute' : 'Sound on';
    };
    updateSound();
    video.addEventListener('volumechange', updateSound);
    button.addEventListener('click', () => {
      if (hasSound(video)) {
        video.muted = true;
        return;
      }
      muteOtherFilms(video);
      if (video.volume === 0) video.volume = 1;
      video.muted = false;
      state.intent = 'manual';
      playFilm(video);
    });
  } else {
    button.addEventListener('click', () => {
      revealFilm(video);
      video.currentTime = Number(button.dataset.filmSeek);
      state.intent = 'manual';
      playFilm(video);
    });
  }
  button.hidden = false;
}

function boxDistance(x, y) {
  const horizontal = Math.abs(x) - 20;
  const vertical = Math.abs(y) - 20;
  return Math.hypot(Math.max(horizontal, 0), Math.max(vertical, 0))
    + Math.min(Math.max(horizontal, vertical), 0);
}

function smoothMinimum(a, b, blend) {
  const hard = Math.min(a, b);
  if (blend === 0) return hard;
  const h = Math.max(1 - Math.abs(a - b) / blend, 0);
  return hard - blend * h * h / 4;
}

function cutDistance(x, y, blend) {
  const sphere = Math.hypot(x - 20, y) - 22.5;
  return -smoothMinimum(-boxDistance(x, y), sphere, blend);
}

function cutBoundary(blend) {
  const edge = [[-20, 20]];
  for (let step = 0; step <= 400; step++) {
    const y = 20 - step / 10;
    // On each row the solid extends from the untouched left wall to one cut edge.
    let inside = -20;
    let outside = 20;
    for (let search = 0; search < 23; search++) {
      const x = (inside + outside) / 2;
      if (cutDistance(x, y, blend) <= 0) inside = x;
      else outside = x;
    }
    edge.push([inside, y]);
  }
  edge.push([-20, -20]);
  return edge;
}

function sectionPath(points, originX, originY, scale) {
  return 'M' + points.map(([x, y]) => (
    `${(originX + x * scale).toFixed(3)},${(originY - y * scale).toFixed(3)}`
  )).join('L') + 'Z';
}

const diagram = document.querySelector('[data-cut]');
const cutControls = diagram.querySelector('[data-cut-controls]');
const cutButtons = [...cutControls.querySelectorAll('[data-cut-blend]')];
const cutMain = diagram.querySelector('[data-cut-main]');
const cutLip = diagram.querySelector('[data-cut-lip]');
const cutStatus = diagram.querySelector('[data-cut-status]');

for (const button of cutButtons) {
  button.addEventListener('click', () => {
    const blend = Number(button.dataset.cutBlend);
    const points = cutBoundary(blend);
    cutMain.setAttribute('d', sectionPath(points, 190, 158, 5.15));
    cutLip.setAttribute('d', sectionPath(points, 8, 563.6, 20.6));
    for (const other of cutButtons) other.setAttribute('aria-pressed', String(other === button));
    cutStatus.textContent = blend ? `Cut with ${blend} mm Blend` : 'Hard cut, 0 mm Blend';
  });
}
cutControls.hidden = false;
cutButtons.find(button => button.dataset.cutBlend === '2').click();

const atlas = document.querySelector('[data-node-atlas]');
const tabList = atlas.querySelector('[role="tablist"]');
const tabs = [...tabList.querySelectorAll('[role="tab"]')];
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

function showNode(index) {
  tabs.forEach((tab, position) => {
    const selected = position === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[position].hidden = !selected;
  });
}

tabs.forEach((tab, index) => {
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].removeAttribute('aria-label');
  panels[index].setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', () => showNode(index));
  tab.addEventListener('keydown', (event) => {
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showNode(next);
    tabs[next].focus();
  });
});
showNode(0);
tabList.hidden = false;

const dialog = document.querySelector('[data-meld-dialog]');

if (typeof dialog.showModal === 'function') {
  const image = dialog.querySelector('[data-zoom-image]');
  const view = image.parentElement;
  const zoom = dialog.querySelector('[data-zoom-size]');
  const close = dialog.querySelector('[data-zoom-close]');
  const title = dialog.querySelector('[data-zoom-title]');
  let opener;
  let pointer;

  function actualSize(enabled) {
    view.toggleAttribute('data-actual', enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    zoom.textContent = enabled ? 'Fit image' : 'Actual size';
    view.scrollTo(enabled ? (view.scrollWidth - view.clientWidth) / 2 : 0,
      enabled ? (view.scrollHeight - view.clientHeight) / 2 : 0);
  }

  for (const link of document.querySelectorAll('[data-meld-zoom]')) {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      opener = link;
      title.textContent = link.dataset.meldZoom;
      image.alt = link.closest('figure').querySelector('img').alt;
      image.src = link.href;
      dialog.showModal();
      actualSize(false);
      close.focus();
    });
  }

  zoom.addEventListener('click', () => {
    const enabled = !view.hasAttribute('data-actual');
    actualSize(enabled);
    if (enabled) view.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    pointer = undefined;
    image.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });

  image.draggable = false;
  view.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target !== image
        || !view.hasAttribute('data-actual')) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    view.scrollTo(pointer.left + pointer.x - event.clientX, pointer.top + pointer.y - event.clientY);
  });
  view.addEventListener('lostpointercapture', () => { pointer = undefined; });
}
