const strokeCount = 470;
const svgNamespace = 'http://www.w3.org/2000/svg';
const number = '-?\\d+(?:\\.\\d+)?';
const cubicPath = new RegExp(`^M ${number} ${number}(?: C(?: ${number}){6})+$`);

async function loadPencilPaths() {
  const response = await fetch(new URL('media/pencil-470.svg', import.meta.url), { mode: 'same-origin' });
  if (!response.ok) throw new Error('The pencil paths were unavailable.');
  const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
  if (source.namespaceURI !== svgNamespace || source.localName !== 'svg' ||
      source.getAttribute('viewBox') !== '0 0 512 498' || source.children.length !== strokeCount) {
    throw new Error('The pencil drawing has an unexpected view or mark count.');
  }

  // Keep the packaged stroke order and copy only the geometry and finish of each mark.
  return [...source.children].map((mark) => {
    const geometry = mark.getAttribute('d');
    const width = Number(mark.getAttribute('stroke-width'));
    const opacity = Number(mark.getAttribute('stroke-opacity'));
    if (mark.localName !== 'path' || mark.namespaceURI !== svgNamespace || mark.children.length ||
        !cubicPath.test(geometry) || !Number.isFinite(width) || width <= 0 ||
        !Number.isFinite(opacity) || opacity <= 0 || opacity > 1) {
      throw new Error('The pencil drawing contains an invalid stroke.');
    }
    const path = document.createElementNS(svgNamespace, 'path');
    path.setAttribute('d', geometry);
    path.setAttribute('stroke-width', width);
    path.setAttribute('stroke-opacity', opacity);
    path.setAttribute('pathLength', '1');
    path.setAttribute('stroke-dasharray', '1 1');
    path.setAttribute('stroke-dashoffset', '1');
    path.setAttribute('visibility', 'hidden');
    return path;
  });
}

function pencilTiming(lengths) {
  const firstStrokes = [580, 670, 810, 510, 420];
  const times = [0];
  lengths.forEach((length, index) => {
    // The early contours have room to breathe. Quicker pencil work collects as the drawing fills in.
    const beat = firstStrokes[index] ?? (index < 110 ? 95 : index < 290 ? 50 : 38);
    const weight = Math.max(.61, Math.min(1.48, Math.sqrt(length / 26)));
    times.push(times[index] + beat * weight);
  });
  return times;
}

async function setupPencil(study) {
  const stage = study.querySelector('[data-rb-pencil-stage]');
  const print = stage.querySelector('[data-rb-pencil-print]');
  const svg = stage.querySelector('[data-rb-pencil-svg]');
  const controls = study.querySelector('[data-rb-pencil-controls]');
  const playButton = controls.querySelector('[data-rb-pencil-play]');
  const action = playButton.querySelector('[data-rb-pencil-action]');
  const icon = playButton.querySelector('[data-rb-pencil-icon]');
  const speed = controls.querySelector('[data-rb-pencil-speed]');
  const range = controls.querySelector('[data-rb-pencil-scrub]');
  const counter = controls.querySelector('[data-rb-pencil-count]');
  const stops = [...controls.querySelectorAll('[data-pencil-stop]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tip = document.createElementNS(svgNamespace, 'circle');
  tip.setAttribute('fill', '#3b2a1b');
  tip.setAttribute('stroke', 'none');
  tip.setAttribute('r', '2.1');
  tip.setAttribute('visibility', 'hidden');

  let paths;
  let lengths;
  try {
    [paths] = await Promise.all([loadPencilPaths(), print.decode()]);
    svg.replaceChildren(...paths, tip);
    lengths = paths.map((path) => path.getTotalLength());
    if (lengths.some((length) => !Number.isFinite(length) || length <= 0)) return;
  } catch {
    return;
  }

  const times = pencilTiming(lengths);
  let completed = 0;
  let counted = strokeCount;
  let partial = false;
  let playing = false;
  let pendingAutoplay = !motion.matches;
  let guide = false;
  let inView = false;
  let rate = 1;
  let elapsed = times[strokeCount];
  let frame = 0;
  let lastTime;

  function drawStroke(index, amount) {
    const path = paths[index];
    path.setAttribute('visibility', amount > 0 ? 'visible' : 'hidden');
    path.setAttribute('stroke-dashoffset', 1 - amount);
  }

  function paint(position, finishing = false) {
    const whole = Math.floor(position);
    const fraction = position - whole;
    if (partial && (completed > whole || (completed === whole && !fraction))) drawStroke(completed, 0);
    for (let index = Math.min(completed, whole); index < Math.max(completed, whole); index++) {
      drawStroke(index, index < whole ? 1 : 0);
    }
    if (fraction) {
      drawStroke(whole, fraction);
      const point = paths[whole].getPointAtLength(lengths[whole] * fraction);
      tip.setAttribute('cx', point.x);
      tip.setAttribute('cy', point.y);
    }
    tip.setAttribute('visibility', fraction ? 'visible' : 'hidden');
    completed = whole;
    partial = Boolean(fraction);

    stage.style.setProperty('--rb-pencil-guide', guide ? String(.24 * Math.max(0, 1 - position / 60)) : '0');
    stage.classList.toggle('is-finishing', finishing);
    stage.classList.toggle('is-replaying', whole < strokeCount);

    if (whole === counted) return;
    counted = whole;
    range.value = whole;
    range.setAttribute('aria-valuetext', whole === strokeCount ? `${strokeCount} of ${strokeCount} strokes, finished pencil print` : `${whole} of ${strokeCount} strokes`);
    counter.value = `${String(whole).padStart(3, '0')} / ${strokeCount}`;
    stops.forEach((button) => button.setAttribute('aria-pressed', String(whole === Number(button.dataset.pencilStop))));
  }

  function labelPlayback() {
    const label = playing ? 'Pause' : elapsed === times[strokeCount] ? 'Replay' : elapsed === 0 ? 'Play' : 'Resume';
    const symbols = { Pause: 'Ⅱ', Replay: '↻', Play: '▸', Resume: '▸' };
    action.textContent = label;
    icon.textContent = symbols[label];
    playButton.setAttribute('aria-label', `${label} drawing`);
  }

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
  }

  function tick(time) {
    frame = 0;
    if (lastTime !== undefined) elapsed = Math.min(times[strokeCount], elapsed + Math.min(80, time - lastTime) * rate);
    lastTime = time;
    let index = completed;
    while (index < strokeCount && times[index + 1] <= elapsed) index++;
    if (index === strokeCount) {
      paint(strokeCount, !motion.matches);
      playing = false;
      labelPlayback();
      return;
    }
    const fraction = motion.matches ? 0 : (elapsed - times[index]) / (times[index + 1] - times[index]);
    paint(index + fraction);
    frame = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    if (!inView || document.hidden) {
      stopFrame();
      return;
    }
    if (pendingAutoplay) play(true);
    else if (playing && !frame) frame = requestAnimationFrame(tick);
  }

  function play(automatic = false) {
    pendingAutoplay = false;
    if (elapsed === times[strokeCount]) {
      elapsed = 0;
      guide = automatic;
      paint(0);
    }
    lastTime = undefined;
    playing = true;
    labelPlayback();
    updatePlayback();
  }

  function seek(index) {
    pendingAutoplay = false;
    playing = false;
    guide = false;
    elapsed = times[index];
    stopFrame();
    paint(index);
    labelPlayback();
  }

  playButton.addEventListener('click', () => {
    if (playing) {
      playing = false;
      stopFrame();
      labelPlayback();
    } else {
      play();
    }
  });
  speed.addEventListener('click', () => {
    rate = rate === 1 ? .5 : 1;
    speed.setAttribute('aria-pressed', String(rate === .5));
  });
  range.addEventListener('input', () => seek(Number(range.value)));
  range.addEventListener('pointerdown', () => seek(Number(range.value)));
  stops.forEach((button) => button.addEventListener('click', () => seek(Number(button.dataset.pencilStop))));
  document.addEventListener('visibilitychange', updatePlayback);
  motion.addEventListener('change', () => {
    if (motion.matches) seek(strokeCount);
  });
  controls.removeAttribute('inert');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .4;
      updatePlayback();
    }, { threshold: [.4] });
    observer.observe(stage);
  } else {
    function checkView() {
      const { top, bottom, height } = stage.getBoundingClientRect();
      inView = (Math.min(innerHeight, bottom) - Math.max(0, top)) >= .4 * height;
      updatePlayback();
    }
    window.addEventListener('scroll', checkView, { passive: true });
    window.addEventListener('resize', checkView);
    checkView();
  }
}

const study = document.querySelector('[data-rb-pencil]');
if (study) void setupPencil(study);
