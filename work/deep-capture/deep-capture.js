const study = document.querySelector('body[data-project="deep-capture"] .cs');

function enhanceComparison(figure) {
  const slider = figure.querySelector('[data-split]');
  const control = figure.querySelector('[data-compare-control]');

  function updateSplit() {
    const value = Number(slider.value);
    figure.style.setProperty('--split', `${value}%`);
    slider.setAttribute('aria-valuetext', `${value}% color, ${100 - value}% surface relief`);
  }

  slider.addEventListener('input', updateSplit);
  updateSplit();

  return staticMode => {
    figure.classList.toggle('is-enhanced', !staticMode);
    control.hidden = staticMode;
  };
}

function bindScanCue(study, playManual) {
  const cue = study.querySelector('[data-scan-cue]');
  const scan = study.querySelector('#scan-video');
  if (!cue || !scan) return;

  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  cue.after(status);
  let attempt = 0;

  cue.addEventListener('click', async () => {
    const request = ++attempt;
    status.textContent = '';
    if (scan.error) scan.load();

    scan.scrollIntoView({ block: 'center', behavior: 'instant' });
    scan.focus({ preventScroll: true });

    try {
      // Setting currentTime before metadata is available sets the playback start position.
      // Keep play() in the click handler so browsers can use the user's activation.
      scan.currentTime = 72;
      await playManual(scan);
    } catch (error) {
      if (request !== attempt || error.name === 'AbortError') return;
      status.textContent = 'The scan could not start. Try the cue again or use the original film link.';
    }
  });

  cue.hidden = false;
}

function buildCoverOptics(opening) {
  for (const line of opening.querySelectorAll('.dc-title h1 > span')) {
    const ink = document.createElement('span');
    ink.className = 'dc-title-ink';
    ink.append(...line.childNodes);
    line.append(ink);
  }

  const optics = document.createElement('div');
  optics.className = 'dc-optics';
  optics.setAttribute('aria-hidden', 'true');
  optics.innerHTML = `
    <svg viewBox="0 0 1440 810" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <pattern id="dc-cover-graduations" width="14" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 .5H5" stroke="#33ff99" stroke-opacity=".38"/>
        </pattern>
        <linearGradient id="dc-cover-light">
          <stop offset="0" stop-color="#33ff99" stop-opacity="0"/>
          <stop offset=".54" stop-color="#33ff99" stop-opacity=".45"/>
          <stop offset="1" stop-color="#33ff99" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path stroke="#a4d0b8" stroke-opacity=".32" d="M742 62H1380V735H1297M733 745H63m0-12v24m-12-12h24"/>
      <path stroke="#33ff99" stroke-opacity=".44" d="M1366 112h14v12m-14 108h14m-14 120h14m-14 120h14m-14 120h14m-14 108h14v-12"/>
      <path fill="url(#dc-cover-graduations)" d="M1370 112h10v589h-10z"/>
      <path class="dc-optic-trace" pathLength="1" stroke="#33ff99" stroke-opacity=".59" d="M732 100v-20h29m565 0h27v20m0 566v20h-27m-565 0h-29v-20"/>
      <path class="dc-optic-trace" pathLength="1" stroke="#33ff99" stroke-opacity=".4" d="M795 214a273 273 0 0 1 130-96m271 474a273 273 0 0 1-173 77m-14-72h23m-11-11v23m243-252h34"/>
      <path stroke="#33ff99" stroke-opacity=".75" d="M73 74h18m-9-9v18m970 638h22m-11-11v22m270-634h10m-5-5v10"/>
      <path class="dc-optic-sweep" stroke="url(#dc-cover-light)" opacity="0" d="M755 346H1353"/>
      <path stroke="#33ff99" stroke-opacity=".5" d="M1064 721l68 14h31"/>
    </svg>
    <span class="dc-optic-label mono">Capture platform</span>`;
  opening.prepend(optics);
}

function clampUnit(value) {
  return Math.max(0, Math.min(1, value));
}

function easeRange(value, start, end) {
  const position = clampUnit((value - start) / (end - start));
  return position * position * (3 - 2 * position);
}

function resetFailedPlayer(video) {
  if (!video.error) return;
  // Drop the failed resource selection before returning to the idle native controls.
  const source = video.getAttribute('src');
  video.removeAttribute('src');
  video.load();
  video.setAttribute('src', source);
}

function bindRigPlayer(study, schedule) {
  const cover = study.querySelector('.dc-cover');
  const opening = cover.querySelector('.dc-opening');
  const watch = opening.querySelector('.dc-watch');
  const rig = cover.querySelector('#explainer');
  const screen = cover.querySelector('.dc-screen');
  const caption = rig.querySelector('figcaption');
  const video = study.querySelector('#rig-video');
  const replay = study.querySelector('[data-rig-replay]');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const desktop = matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const coarse = matchMedia('(any-pointer: coarse)');
  const titleEntry = ['', '#studio', '#top', '#main'].includes(location.hash);
  // The next cut replaces the machine with a white shoe.
  const introStop = 3.333;
  let cinematic;
  let introState = titleEntry ? 'idle' : 'skipped';
  let introFrame = 0;
  let introTimer = 0;
  let progress;
  let target = 0;
  let travel;
  let updatedAt = 0;

  buildCoverOptics(opening);
  if (titleEntry && motion.matches && scrollY < 24) {
    cover.setAttribute('data-dc-entrance', '');
  }

  function drawCover(now, view) {
    const stage = opening.offsetHeight;
    const restingTop = parseFloat(getComputedStyle(screen).top);
    const rect = rig.getBoundingClientRect();
    const distance = Math.max(1, view.top + stage - restingTop);
    const next = clampUnit((view.top - rect.top) / (distance - .8));
    const immediate = progress === undefined || distance !== travel || Math.abs(next - target) * distance > 255;
    target = next;
    travel = distance;

    // Change only the horizontal position and scale. CSS keeps the visual plane pinned
    // while the compositor scrolls, and releases it where the caption begins.
    const elapsed = Math.max(0, Math.min(24, now - updatedAt));
    const easing = 1 - Math.exp(-elapsed / 45);
    progress = immediate ? target : progress + (target - progress) * easing;
    if (Math.abs(progress - target) * distance < .8) progress = target;
    updatedAt = now;
    if (progress !== target) schedule();

    screen.inert = progress !== 1;
    watch.inert = progress >= .55 && document.activeElement !== watch;
    if (rect.bottom < view.top || rect.top > view.height) return;

    const frameWidth = screen.offsetWidth;
    const width = document.documentElement.clientWidth;
    const move = easeRange(progress, 0, 1);
    const sourceWidth = Math.max((stage + 14) * 16 / 9, width * .90);
    const shift = (width * .744 - rect.left - frameWidth / 2) * (1 - move);
    const scale = 1 + (sourceWidth / frameWidth - 1) * (1 - move);
    const set = (name, value) => cover.style.setProperty('--dc-' + name, value);

    set('project', progress === 1 ? 'none' : 'translateX(' + shift + 'px) scale(' + scale + ')');
    set('veil', 1 - easeRange(progress, .48, .99));
    set('veil-stop', (31 * (1 - easeRange(progress, .48, .98))) + '%');
    const liveIntro = introState === 'running' || introState === 'held';
    set('poster', liveIntro ? 0 : 1 - easeRange(progress, .70, .98));
    set('deep-retreat', easeRange(progress, .08, .61));
    set('capture-retreat', easeRange(progress, .16, .73));
    set('copy-retreat', easeRange(progress, .19, .63));
    set('link-retreat', easeRange(progress, .22, .55));
    set('kicker-retreat', easeRange(progress, .10, .48));
    set('optics', .78 * (1 - easeRange(progress, .12, .78)));
  }

  function clearIntroClock() {
    if (introFrame) video.cancelVideoFrameCallback(introFrame);
    clearTimeout(introTimer);
    introFrame = 0;
    introTimer = 0;
  }

  function isPlayingIntro() {
    return introState === 'pending' || introState === 'running';
  }

  function holdIntro(time) {
    if (!isPlayingIntro()) return;
    clearIntroClock();
    introState = video.readyState >= 2 ? 'held' : 'skipped';
    video.pause();
    if (time > 3.42) video.currentTime = introStop;
    schedule();
  }

  function trackIntroFrame(_, frame) {
    introFrame = 0;
    if (frame.mediaTime >= introStop) holdIntro(frame.mediaTime);
    if (introState === 'running') introFrame = video.requestVideoFrameCallback(trackIntroFrame);
  }

  function trackIntroTime() {
    if (video.currentTime >= introStop) holdIntro(video.currentTime);
    if (introState === 'running') introTimer = setTimeout(trackIntroTime, 35);
  }

  function startIntro() {
    introState = 'pending';
    video.play().then(() => {
      if (introState !== 'pending') return;
      introState = 'running';
      if (video.requestVideoFrameCallback) introFrame = video.requestVideoFrameCallback(trackIntroFrame);
      trackIntroTime();
      schedule();
    }).catch(() => {
      if (introState !== 'pending') return;
      introState = 'skipped';
      resetFailedPlayer(video);
      schedule();
    });
  }

  function update(now, view, settled, allowAuto) {
    if (cinematic) drawCover(now, view);
    if ((!cinematic || !allowAuto || rig.getBoundingClientRect().bottom < view.top) && isPlayingIntro()) {
      holdIntro(video.currentTime);
    }
    if (!settled || introState !== 'idle') return;
    if (cinematic && allowAuto && target < .015 && video.muted) startIntro();
    else introState = 'skipped';
  }

  function beginFilm() {
    clearIntroClock();
    introState = 'finished';
    replay.textContent = 'Replay from start';
    schedule();
  }

  function settingsChanged() {
    cinematic = desktop.matches && !coarse.matches && navigator.maxTouchPoints === 0;
    cover.classList.toggle('is-cinematic', cinematic);
    progress = undefined;
    if (!cinematic) {
      screen.inert = false;
      watch.inert = false;
    }
    if (!motion.matches) cover.removeAttribute('data-dc-entrance');
    schedule();
  }

  settingsChanged();
  new ResizeObserver(([entry]) => {
    cover.style.setProperty('--dc-rig-caption', `${entry.borderBoxSize[0].blockSize}px`);
  }).observe(caption);
  desktop.addEventListener('change', settingsChanged);
  coarse.addEventListener('change', settingsChanged);
  motion.addEventListener('change', settingsChanged);
  return {
    update, beginFilm, isPlayingIntro, video, replay,
    isFilmReady: () => !cinematic || progress === 1,
    reveal: () => rig.scrollIntoView({ block: 'start', behavior: 'instant' }),
  };
}

function bindViewportFilms(study, videos, rig, schedule) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const connection = navigator.connection;
  const scan = study.querySelector('#scan-video');
  const films = new Map(videos.map(video => [video, {
    mode: null, blocked: false, dwell: null, started: false,
  }]));
  const dwellTime = 320;
  const setLoop = allowed => {
    for (const video of videos) {
      if (video !== rig.video && video !== scan) video.loop = allowed;
    }
  };
  let manual = null;

  function mayAutoplay() {
    return motion.matches && !connection?.saveData && !document.hidden;
  }

  function stop(video, state) {
    state.mode = null;
    if (manual === video) {
      manual = null;
      schedule();
    }
    video.pause();
  }

  function beginManual(video) {
    const state = films.get(video);
    state.mode = 'manual';
    manual = video;
    state.blocked = true;
    if (video === rig.video) rig.beginFilm();
    for (const [other, otherState] of films) {
      if (other === video || other.paused) continue;
      if (other === rig.video && rig.isPlayingIntro()) rig.beginFilm();
      stop(other, otherState);
    }
    schedule();
  }

  function playManual(video) {
    beginManual(video);
    return video.play().catch(error => {
      if (films.get(video).mode === 'manual' && video.paused) stop(video, films.get(video));
      throw error;
    });
  }

  function start(video, state) {
    state.mode = 'automatic';
    if (video === rig.video) rig.beginFilm();
    if (video === scan && !state.started && video.currentTime === 0) video.currentTime = 72;
    video.play().then(() => {
      state.started = true;
      schedule();
    }).catch(error => {
      if (state.mode !== 'automatic') return;
      state.mode = null;
      if (error.name === 'AbortError') return;
      state.blocked = true;
      // Recover the native player's idle controls if an automatic network request failed.
      resetFailedPlayer(video);
    });
  }

  function visibility(video, view) {
    if (video === document.pictureInPictureElement || video === document.fullscreenElement || video.webkitDisplayingFullscreen) return 1;
    const rect = video.getBoundingClientRect();
    const height = Math.min(rect.bottom, view.height) - Math.max(rect.top, view.top);
    const capacity = Math.min(rect.height, view.height - view.top);
    return capacity > 0 && rect.right > 0 && rect.left < view.width ? clampUnit(height / capacity) : 0;
  }

  function update(view, settled) {
    const allowAuto = settled && mayAutoplay() && !manual;
    const now = performance.now();
    for (const [video, state] of films) {
      const ready = video !== rig.video || rig.isFilmReady();
      const visible = !document.hidden && ready ? visibility(video, view) : 0;
      if (state.mode && (visible < .25 || (state.mode === 'automatic' && !allowAuto))) {
        stop(video, state);
      }
      const candidate = allowAuto && visible >= .54 && !state.mode && !state.blocked
        && video.muted && !video.ended && (video.paused || (video === rig.video && rig.isPlayingIntro()));
      if (!candidate) {
        state.dwell = null;
      } else if (state.dwell === null) {
        state.dwell = now;
      } else if (now - state.dwell >= dwellTime) {
        state.dwell = null;
        start(video, state);
      }
    }
    clearTimeout(dwellTimer);
    const pending = [...films.values()].flatMap(state => state.dwell === null ? [] : [state.dwell]);
    if (pending.length) dwellTimer = setTimeout(schedule, dwellTime - (now - Math.min(...pending)));
  }

  let dwellTimer;
  for (const [video, state] of films) {
    video.addEventListener('play', () => {
      if (video.paused || (video === rig.video && rig.isPlayingIntro())) return;
      if (state.mode !== 'automatic') beginManual(video);
    });
    video.addEventListener('pause', () => {
      if (!video.paused || !state.mode) return;
      state.blocked = true;
      if (manual === video) manual = null;
      state.mode = null;
      schedule();
    });
    video.addEventListener('volumechange', () => {
      if (!video.muted && !video.paused) beginManual(video);
      schedule();
    });
  }

  rig.replay.addEventListener('click', () => {
    rig.reveal();
    if (rig.video.error) rig.video.load();
    rig.video.currentTime = 0;
    playManual(rig.video).catch(() => {});
  });
  rig.replay.hidden = false;

  function settingsChanged() {
    setLoop(motion.matches && !connection?.saveData);
    schedule();
  }

  settingsChanged();
  motion.addEventListener('change', settingsChanged);
  connection?.addEventListener('change', settingsChanged);
  const observer = new IntersectionObserver(schedule, { threshold: [0, .25, .54, 1] });
  for (const video of videos) observer.observe(video);

  return { mayAutoplay, update, playManual };
}
if (study) {
  const root = document.documentElement;
  const nav = study.querySelector('.dc-nav');
  const reading = nav.querySelector('[data-reading-progress]');
  const links = [...nav.querySelectorAll('[data-jump]')];
  const chapters = [...study.querySelectorAll('[data-chapter]')];
  const videos = [...study.querySelectorAll('[data-chapter] video')];
  const comparisons = [...study.querySelectorAll('[data-compare]')].map(enhanceComparison);
  const staticView = matchMedia('(max-width: 760px), (prefers-reduced-motion: reduce)');
  let active;
  let scheduled = false;
  let settled = false;

  function update(now) {
    scheduled = false;
    const height = window.innerHeight;
    const offset = Math.max(0, nav.getBoundingClientRect().bottom);
    const view = { height, top: offset, width: document.documentElement.clientWidth };
    rig.update(now, view, settled, films.mayAutoplay());
    films.update(view, settled);
    const scanline = offset + Math.min(96, Math.max(0, height - offset) * 0.18);
    const chapter = chapters.findLast(element => element.getBoundingClientRect().top <= scanline)?.dataset.chapter;

    if (chapter !== active) {
      for (const link of links) {
        if (link.dataset.jump === chapter) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
      active = chapter;
    }

    if (reading) {
      const rect = study.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - height)));
      reading.style.setProperty('--reading-progress', progress.toFixed(4));
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }

  function settingsChanged() {
    root.classList.toggle('dc-static', staticView.matches);
    comparisons.forEach(setStatic => setStatic(staticView.matches));
    schedule();
  }

  async function settle() {
    // Wait for initial fragment navigation and font-driven layout before starting a dwell.
    await document.fonts.ready;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      settled = true;
      schedule();
    }));
  }

  const rig = bindRigPlayer(study, schedule);
  const films = bindViewportFilms(study, videos, rig, schedule);
  bindScanCue(study, films.playManual);
  settingsChanged();
  root.classList.add('dc-ready');
  if (document.readyState === 'complete') settle();
  else window.addEventListener('load', settle, { once: true });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('pageshow', schedule);
  document.addEventListener('visibilitychange', () => update(performance.now()));
  staticView.addEventListener('change', settingsChanged);
  new ResizeObserver(schedule).observe(study);
}
