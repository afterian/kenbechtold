const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setupChapters() {
  const bar = document.querySelector('.rb-chapters');
  const article = document.querySelector('.rb-article');
  const links = [...bar.querySelectorAll('a')];
  const chapters = links.map((link) => document.querySelector(link.hash));
  let queued = false;
  let current;

  function paint() {
    queued = false;
    const line = Math.max(bar.getBoundingClientRect().bottom, 0) + 32;
    const { top, height } = article.getBoundingClientRect();
    const amount = Math.max(0, Math.min(1, (line - top) / Math.max(1, height - innerHeight + line)));
    bar.style.setProperty('--rb-progress', amount);

    let index = 0;
    chapters.forEach((section, position) => {
      if (section.getBoundingClientRect().top <= line) index = position;
    });
    if (links[index] === current) return;
    current?.removeAttribute('aria-current');
    current = links[index];
    current.setAttribute('aria-current', 'location');
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.fonts?.ready.then(schedule);
  paint();
}

function setupReveal() {
  if (motion.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('rb-revealed');
      observer.unobserve(target);
    }
  }, { threshold: .17 });
  document.querySelectorAll('[data-rb-reveal]').forEach((element) => observer.observe(element));
}

function setupCompare() {
  const figure = document.querySelector('[data-rb-compare]');
  const options = figure.querySelector('[data-rb-compare-options]');
  const stage = figure.querySelector('.rb-compare-stage');
  const range = stage.querySelector('input');
  const label = stage.querySelector('[data-rb-treatment-label]');
  const image = stage.querySelector('[data-rb-treatment]');
  const descriptions = {
    chalk: 'Black chalk treatment of Cameraman, with short marks across the dark sleeve',
    quill: 'Brown quill treatment of Cameraman, with a dark sleeve against an open field',
    pencil: 'Pencil treatment of Cameraman, with more emphasis on the outside contour',
  };

  function paintWipe() {
    stage.style.setProperty('--wipe', `${range.value}%`);
    range.setAttribute('aria-valuetext', `${range.value}% source, ${100 - Number(range.value)}% ${label.textContent.toLowerCase()}`);
  }

  const buttons = [...options.querySelectorAll('button')];
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const treatment = button.dataset.treatment;
      image.src = `media/camera-${treatment}.webp`;
      image.alt = descriptions[treatment];
      label.textContent = button.textContent;
      buttons.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)));
      paintWipe();
    });
  });
  range.addEventListener('input', paintWipe);
  range.hidden = false;
  options.hidden = false;
  figure.querySelector('[data-rb-compare-fallback]').hidden = true;
  paintWipe();
}

function setupParts(study) {
  const stage = study.querySelector('[data-rb-parts-stage]');
  const fallback = stage.querySelector('[data-rb-parts-fallback-image]');
  const svg = stage.querySelector('svg');
  const views = study.querySelector('[data-rb-parts-views]');
  const key = study.querySelector('[data-rb-parts-key]');
  const status = study.querySelector('[data-rb-parts-status]');
  const allLabel = status.textContent;
  const images = [...stage.querySelectorAll('[data-rb-parts-image]')];
  const viewButtons = [...views.querySelectorAll('button')];
  const partButtons = [...key.querySelectorAll('button')];
  const labels = new Map(partButtons.map((button) => [button.dataset.part, button.textContent.trim()]));
  let assembly;
  let paths;

  function stopAssembly() {
    assembly?.disconnect();
    stage.classList.remove('is-assembling');
  }

  function paint(view, part = 'all') {
    images.forEach((image) => image.toggleAttribute('hidden', image.dataset.rbPartsImage !== view));
    viewButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.partsView === view)));
    partButtons.forEach((button) => button.setAttribute('aria-pressed', String(view === 'masks' && button.dataset.part === part)));
    paths.forEach((path) => path.classList.toggle('is-muted', part !== 'all' && path.dataset.rbPart !== part));
    if (view === 'masks') {
      status.textContent = part === 'all' ? allLabel : `${labels.get(part)} isolated`;
    } else {
      status.textContent = view === 'photo' ? 'Source photograph' : 'Traced outlines';
    }
  }

  async function prepare() {
    try {
      const response = await fetch(fallback.src, { mode: 'same-origin' });
      if (!response.ok) return;
      const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
      const masks = [...source.querySelectorAll('svg > path')];
      const parts = partButtons.filter((button) => button.dataset.part !== 'all');
      if (masks.length !== parts.length || masks.some((mask, index) => mask.id !== parts[index].dataset.part)) return;

      // Copy the packaged geometry and color without sharing SVG ids between studies.
      paths = masks.map((mask, index) => {
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', mask.getAttribute('d'));
        path.setAttribute('fill', mask.getAttribute('fill'));
        path.dataset.rbPart = mask.id;
        path.style.setProperty('--rb-part-delay', `${index * 65}ms`);
        return path;
      });
    } catch {
      return;
    }

    svg.replaceChildren(...paths);
    if ('IntersectionObserver' in window && !motion.matches) {
      assembly = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        assembly.disconnect();
        if (!motion.matches) stage.classList.add('is-assembling');
      }, { threshold: .14 });
      assembly.observe(stage);
      paths.at(-1).addEventListener('animationend', stopAssembly, { once: true });
      motion.addEventListener('change', () => { if (motion.matches) stopAssembly(); });
    }

    viewButtons.forEach((button) => button.addEventListener('click', () => {
      stopAssembly();
      if (button.getAttribute('aria-pressed') === 'true') return;
      paint(button.dataset.partsView);
    }));
    partButtons.forEach((button) => button.addEventListener('click', () => {
      stopAssembly();
      paint('masks', button.dataset.part);
    }));
    svg.addEventListener('click', (event) => {
      const part = event.target.dataset.rbPart;
      if (!part) return;
      stopAssembly();
      paint('masks', part);
    });

    paint('masks');
    fallback.hidden = true;
    study.querySelector('[data-rb-parts-fallback]').hidden = true;
    views.hidden = false;
    key.hidden = false;
    status.hidden = false;
  }

  if (!('IntersectionObserver' in window)) {
    void prepare();
    return;
  }
  const prefetch = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    prefetch.disconnect();
    void prepare();
  }, { rootMargin: '700px 0px' });
  prefetch.observe(stage);
}

function setupHatching() {
  const figure = document.querySelector('[data-rb-hatch]');
  const options = figure.querySelector('[data-rb-hatch-options]');
  const buttons = [...options.querySelectorAll('button')];
  const plates = [...figure.querySelectorAll('[data-hatch-image]')];
  const note = figure.querySelector('.rb-hatch-note');
  const notes = {
    fixed: 'One diagonal runs through the leg and the ground.',
    along: 'The hatches swing down the leg and run along the folds.',
    wrap: 'Strokes turn across the folds and wrap around the knee.',
    normal: 'A change in color indicates a change in the direction the surface faces.',
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const choice = button.dataset.hatch;
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      plates.forEach((plate) => {
        plate.hidden = plate.dataset.hatchImage !== choice;
        plate.classList.toggle('rb-hatch-enter', !plate.hidden);
      });
      note.textContent = notes[choice];
    });
  });
  options.hidden = false;
  figure.querySelector('[data-rb-hatch-fallback]').hidden = true;
}

function setupScreenshots() {
  const dialog = document.querySelector('.rb-dialog');
  if (!dialog.showModal) return;
  const title = dialog.querySelector('h2');
  const full = dialog.querySelector('[data-rb-full]');
  const size = dialog.querySelector('[data-rb-zoom-size]');
  const view = dialog.querySelector('.rb-dialog-view');
  let trigger;

  function setSize(actual) {
    view.classList.toggle('is-actual', actual);
    size.setAttribute('aria-pressed', String(actual));
    size.textContent = actual ? 'Fit image' : 'Actual size';
    view.scrollTo(0, 0);
  }

  document.querySelectorAll('[data-rb-zoom]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      const preview = link.querySelector('img');
      const image = new Image();
      image.src = link.href;
      image.alt = preview.alt;
      image.width = Number(preview.getAttribute('width'));
      image.height = Number(preview.getAttribute('height'));
      view.replaceChildren(image);
      title.textContent = link.closest('figure').querySelector('figcaption > span').textContent;
      full.href = link.href;
      setSize(false);
      dialog.showModal();
    });
  });
  size.addEventListener('click', () => setSize(!view.classList.contains('is-actual')));
  dialog.querySelector('[data-rb-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    view.replaceChildren();
    trigger?.focus({ preventScroll: true });
  });
}

async function loadCarMarks(svg) {
  const response = await fetch('media/car-shading.svg');
  if (!response.ok) throw new Error('The editable SVG drawing was unavailable.');
  const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  const definition = source.querySelector('svg > defs');
  const fills = [...source.querySelectorAll('svg > path[data-role="fill"]')];
  const strokes = [...source.querySelectorAll('svg > path:not([data-role="fill"])')];
  if (!definition || fills.length !== 36 || strokes.length !== 80) throw new Error('The car drawing has an unexpected mark count.');

  // This packaged SVG is checked during asset preparation. Keep its fills below the centerlines.
  const imported = [...fills, ...strokes].map((mark) => document.importNode(mark, true));
  const layers = { fills: imported.slice(0, fills.length), strokes: imported.slice(fills.length) };
  layers.strokes.forEach((path) => {
    path.setAttribute('pathLength', '1');
    path.style.strokeDasharray = '1 1';
  });
  svg.replaceChildren(document.importNode(definition, true), ...imported);
  return layers;
}

function setupCar() {
  const figure = document.querySelector('[data-rb-car]');
  const svg = figure.querySelector('[data-rb-car-svg]');
  const stage = figure.querySelector('.rb-car-stage');
  const controls = figure.querySelector('.rb-car-controls');
  const run = figure.querySelector('[data-rb-car-play]');
  const count = figure.querySelector('[data-rb-car-count]');
  const range = controls.querySelector('input');
  const stops = [...controls.querySelectorAll('[data-car-stop]')];
  const timing = [[0, 0], [1320, 16], [1600, 16], [3970, 80], [4230, 80], [5480, 116]];
  let marks;
  let replay = 0;
  let startTime;
  let position = 116;
  let lastWhole = -1;
  let auto = true;
  let automaticReplay = false;
  let paused = false;

  function paint(progress) {
    position = progress;
    const whole = Math.floor(progress);
    marks.strokes.forEach((path, index) => {
      const amount = Math.max(0, Math.min(1, progress - index));
      path.style.visibility = amount > 0 && path.dataset.role !== 'flow' ? 'visible' : 'hidden';
      path.style.strokeDashoffset = String(1 - amount);
    });
    marks.fills.forEach((path, index) => {
      const amount = Math.max(0, Math.min(1, progress - 80 - index));
      path.style.opacity = String(amount);
    });
    stage.classList.toggle('is-finished', progress === 116);

    if (whole === lastWhole) return;
    lastWhole = whole;
    range.value = whole;
    range.setAttribute('aria-valuetext', whole === 116 ? '116 marks, finished graphite' : whole > 80 ? `80 strokes and ${whole - 80} fills` : `${whole} strokes`);
    count.textContent = whole > 80 ? `${whole} / 116 marks` : `${whole} / 80 strokes`;
    stops.forEach((button) => button.setAttribute('aria-pressed', String(whole === Number(button.dataset.carStop))));
  }

  function stop(resumable = false) {
    cancelAnimationFrame(replay);
    replay = 0;
    automaticReplay = false;
    paused = resumable;
    run.textContent = resumable ? 'Resume drawing' : 'Replay drawing ↻';
  }

  function tick(time) {
    startTime ??= time;
    const elapsed = time - startTime;
    const next = timing.findIndex(([when]) => elapsed < when);
    if (next < 0) {
      paint(116);
      stop();
      return;
    }
    const [before, from] = timing[next - 1];
    const [after, to] = timing[next];
    const progress = motion.matches ? from : from + (to - from) * ((elapsed - before) / (after - before));
    paint(progress);
    replay = requestAnimationFrame(tick);
  }

  function play(autoplay = false) {
    auto = false;
    automaticReplay = autoplay;
    startTime = undefined;
    paint(0);
    run.textContent = 'Pause drawing';
    replay = requestAnimationFrame(tick);
  }

  function resume() {
    const next = timing.findIndex(([, progress]) => progress > position);
    const [before, from] = timing[next - 1];
    const [after, to] = timing[next];
    startTime = performance.now() - before - (after - before) * (position - from) / (to - from);
    run.textContent = 'Pause drawing';
    replay = requestAnimationFrame(tick);
  }

  function scrub(progress) {
    auto = false;
    paint(progress);
    stop();
  }

  async function prepare() {
    try {
      marks = await loadCarMarks(svg);
    } catch {
      return;
    }
    svg.removeAttribute('hidden');
    paint(position);
    run.addEventListener('click', () => {
      if (replay) stop(true);
      else if (paused) resume();
      else play();
    });
    range.addEventListener('input', () => scrub(Number(range.value)));
    stops.forEach((button) => button.addEventListener('click', () => scrub(Number(button.dataset.carStop))));
    controls.hidden = false;
    figure.querySelector('[data-rb-car-fallback]').hidden = true;

    if (!('IntersectionObserver' in window)) return;
    const autoplay = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      autoplay.disconnect();
      if (auto && !motion.matches) play(true);
      auto = false;
    }, { threshold: .48 });
    autoplay.observe(stage);
  }

  motion.addEventListener('change', () => {
    if (motion.matches && automaticReplay) scrub(116);
  });

  if (!('IntersectionObserver' in window)) {
    void prepare();
    return;
  }
  const prefetch = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    prefetch.disconnect();
    void prepare();
  }, { rootMargin: '700px 0px' });
  prefetch.observe(stage);
}

function setupCadence() {
  const figure = document.querySelector('[data-rb-cadence]');
  const drawings = [...figure.querySelectorAll('[data-drawing]')];
  const frames = [...figure.querySelectorAll('.rb-exposures span')];
  const play = figure.querySelector('[data-rb-cadence-play]');
  const step = figure.querySelector('[data-rb-cadence-step]');
  const count = figure.querySelector('[data-rb-cadence-count]');
  let frame = 0;
  let timer;

  function paint() {
    const drawing = Math.floor(frame / 2);
    drawings.forEach((element, index) => element.toggleAttribute('hidden', index !== drawing));
    frames.forEach((element, index) => element.classList.toggle('is-current', index === frame));
    count.textContent = `Frame ${frame + 1} · Drawing ${drawing + 1}`;
  }

  function advance() {
    frame = (frame + 1) % frames.length;
    paint();
  }

  function pause() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = 'Play';
    count.setAttribute('aria-live', 'polite');
  }

  play.addEventListener('click', () => {
    if (timer) {
      pause();
      return;
    }
    count.setAttribute('aria-live', 'off');
    play.textContent = 'Pause';
    timer = setInterval(advance, 240);
  });
  step.addEventListener('click', () => {
    pause();
    advance();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && timer) pause();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) pause();
    play.hidden = motion.matches;
  });
  play.hidden = motion.matches;
  figure.querySelector('.rb-cadence-controls').hidden = false;
  paint();
}

setupChapters();
setupReveal();
setupCompare();
document.querySelectorAll('[data-rb-parts]').forEach(setupParts);
setupHatching();
setupScreenshots();
setupCar();
setupCadence();
