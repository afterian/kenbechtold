const study = document.querySelector('body[data-project="deep-capture"] .cs');

if (study) {
  const root = document.documentElement;
  const nav = study.querySelector('.dc-nav');
  const bar = document.querySelector('body > .bar');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const desktop = matchMedia('(min-width: 761px) and (min-height: 650px) and (pointer: fine)');
  const reel = study.querySelector('#footwear .dc-reel');
  const track = reel.querySelector('.dc-reel-stage');
  const reelHeading = reel.previousElementSibling;
  const handoff = study.querySelector('.dc-studio-detail');
  const frames = [track.querySelector('.dc-lineup'), ...track.querySelectorAll('.dc-kobe > figure')];
  const labels = frames.map(frame => frame.querySelector('figcaption').textContent.trim());
  const number = position => String(position + 1).padStart(2, '0');
  const view = document.createElement('div');
  const rail = document.createElement('div');
  const count = document.createElement('span');
  const title = document.createElement('span');
  const ticks = document.createElement('span');

  view.className = 'dc-reel-window';
  rail.className = 'dc-reel-rail mono';
  rail.setAttribute('aria-hidden', 'true');
  count.className = 'dc-reel-count';
  ticks.className = 'dc-reel-ticks';
  labels.forEach(() => ticks.append(document.createElement('i')));
  rail.append(count, title, ticks);
  reel.prepend(view);
  view.append(reelHeading, rail, track);

  const ribbon = document.createElement('div');
  const ribbonText = document.createElement('span');
  ribbon.className = 'dc-handoff-ribbon';
  ribbon.setAttribute('aria-hidden', 'true');
  ribbonText.textContent = 'Deep Capture';
  ribbon.append(ribbonText);
  handoff.append(ribbon);

  function decoration(className, contents = '') {
    const element = document.createElement('div');
    element.className = className;
    element.setAttribute('aria-hidden', 'true');
    element.innerHTML = contents;
    return element;
  }

  const seams = [];
  for (const scene of study.querySelectorAll('#apparel, #creative')) {
    const seam = decoration('dc-scene-seam');
    const exit = decoration('dc-scene-seam dc-scene-seam-exit');
    scene.prepend(seam);
    scene.append(exit);
    seams.push(seam, exit);
  }

  // Build the stages before load and fragment restoration. Resizing never moves the media.
  function makeBeat(name, selector, members, railContents = '') {
    const scene = study.querySelector(selector);
    const nodes = [...scene.children].filter(node => node.matches(members));
    if (!nodes.length) return null;
    const stage = document.createElement('div');
    const runway = document.createElement('div');
    stage.className = 'dc-beat-stage';
    runway.className = `dc-beat-track dc-beat-${name}`;
    runway.append(stage);
    nodes[0].before(runway);
    const rail = railContents ? decoration('dc-beat-rail', railContents) : null;
    for (const node of nodes) {
      if (rail && !rail.parentNode && !node.matches('.dc-scene-head')) stage.append(rail);
      if (stage.moveBefore) stage.moveBefore(node, null);
      else stage.append(node);
    }
    return { runway, stage, pin: NaN, distance: 0 };
  }

  const registration = '<i></i><i></i><i></i><i></i>';
  const directions = '<i></i>'.repeat(6);
  const aiViews = `
    <svg viewBox="0 0 960 120" preserveAspectRatio="none" focusable="false">
      <path class="dc-ai-grid" d="M0 60H960M320 12v96m320-96v96M160 5v110M480 5v110M800 5v110"/>
      <path class="dc-ai-signal" pathLength="100" d="M0 92h67l23-14h140l23 14h134l23-14h140l23 14h134l23-14h140l23 14h67"/>
      <g class="dc-ai-view" transform="translate(160 43)">
        <path d="M-42 21h84v-7L21 6 11-16h-24L-22 0l-20 9zM-42 14h84M-16-12l23 9-16 6 24 5"/>
        <path class="dc-ai-frame" d="M-65-17v-12h17m96 0h17v12m0 33v12H48m-96 0h-17V16"/>
      </g>
      <g class="dc-ai-view" transform="translate(480 43)">
        <path d="M-36 20l63 2 13-10-15-17-31-12-21 8-11 17zm-2-12 28 7 50-3M-22-11-5 3l28-7m-2 8-22 6"/>
        <path class="dc-ai-frame" d="M-65-17v-12h17m96 0h17v12m0 33v12H48m-96 0h-17V16"/>
      </g>
      <g class="dc-ai-view" transform="translate(800 43)">
        <path d="m-12-17-11 16-4 16 11 8h32l11-8-4-16-11-16zM-13-8h26m-29 8h32m-33 9h34m-44 7h54"/>
        <path class="dc-ai-frame" d="M-65-17v-12h17m96 0h17v12m0 33v12H48m-96 0h-17V16"/>
      </g>
    </svg>`;

  const heading = '.dc-scene-head';
  const inspection = makeBeat('inspection', '#inspection', `${heading}, .dc-inspection-grid`);
  const workflowLines = `
    <svg viewBox="0 0 100 180" preserveAspectRatio="none" focusable="false">
      <path class="dc-workflow-route" pathLength="100" d="M0 90H27L58 18h42"/>
      <path class="dc-workflow-route" pathLength="100" d="M0 90h100"/>
      <path class="dc-workflow-route" pathLength="100" d="M0 90H27l31 72h42"/>
      <path class="dc-workflow-guide" d="M0 90H27L58 18h42M27 90h73M27 90l31 72h42"/>
      <path class="dc-workflow-nodes" d="M97 15h3v6h-3zm0 72h3v6h-3zm0 72h3v6h-3z"/>
    </svg>`;
  const beats = [
    inspection,
    makeBeat('studies', '#studies', `${heading}, .dc-footwear-studies`, registration),
    makeBeat('apparel', '#apparel .dc-wrap', `${heading}, .dc-pair`, registration),
    makeBeat('creative', '#creative', `${heading}, .dc-pair`, registration),
    makeBeat('workflows', '.dc-workflows', '*'),
    makeBeat('materials', '#materials', `${heading}, .dc-material-layout`, registration),
    makeBeat('lights', '#materials .dc-subscene', `${heading}, .dc-photometric, .dc-relief-scales`, directions),
    makeBeat('resolution', '#resolution', `${heading}, .dc-resolution-pair`, registration),
    makeBeat('ai', '#ai', `${heading}, .dc-ai-uses`, aiViews),
    makeBeat('segmentation', '#segmentation', `${heading}, figure`),
  ].filter(Boolean);

  const workflow = beats.find(beat => beat.runway.classList.contains('dc-beat-workflows'));
  const lastBeat = beats.find(beat => beat.runway.classList.contains('dc-beat-segmentation'));
  workflow.stage.append(decoration('dc-workflow-traces', workflowLines));
  inspection.stage.querySelector('.dc-compare-frame').append(decoration('dc-beat-scan', '<i></i>'));

  const stills = new Set();
  for (const image of study.querySelectorAll('#studies .dc-footwear-studies img, .dc-workflow-still img')) {
    const mat = document.createElement('div');
    mat.className = 'dc-beat-still';
    image.before(mat);
    mat.append(image);
    stills.add(mat);
  }
  const visible = new Set();
  const targets = new Map();
  const applied = new WeakMap();
  let frame = 0;
  let needsMeasure = true;
  let immediate = true;
  let previousFrame;
  let previousScroll = window.scrollY;
  let activePanel = -1;
  let reelPin = NaN;
  let reelDistance = 0;

  function clamp(value) {
    return Math.max(0, Math.min(1, value));
  }

  function ease(value) {
    const p = clamp(value);
    return p * p * (3 - 2 * p);
  }

  function setProgress(element, name, value) {
    if (!applied.has(element)) applied.set(element, {});
    const values = applied.get(element);
    const precision = Math.round(value * 1000) / 1000;
    if (values[name] === precision) return;
    values[name] = precision;
    element.style.setProperty(name, precision);
  }

  function updatePanel(position) {
    const next = Math.round(position);
    if (next === activePanel) return;
    activePanel = next;
    count.textContent = `${number(activePanel)} / ${number(frames.length - 1)}`;
    title.textContent = labels[activePanel];
    [...ticks.children].forEach((tick, index) => tick.classList.toggle('is-current', index === activePanel));
  }

  function travel(element, render, read) {
    targets.set(element, { read, render, value: NaN, goal: 0 });
  }

  function sceneProgress(element, space, height) {
    return clamp((height - element.getBoundingClientRect().top - space * .05) / (space * .66));
  }

  function passage(element, top, space) {
    const rect = element.getBoundingClientRect();
    return clamp((top + space - rect.top) / (space + rect.height));
  }

  travel(reel, progress => {
    const position = ease((progress - .10) / .33) + ease((progress - .54) / .34);
    setProgress(track, '--dc-reel-position', position);
    updatePanel(position);
  }, () => reelDistance ? clamp((reelPin - reel.getBoundingClientRect().top) / reelDistance) : 0);
  // Restore the correct panel on the first scroll frame, including jumps into the released stage.
  visible.add(targets.get(reel));

  function beatProgress(beat, top, space, height) {
    if (!beat.distance) return sceneProgress(beat.runway, space, height);
    return clamp((beat.pin - beat.runway.getBoundingClientRect().top) / beat.distance);
  }

  for (const beat of beats) {
    travel(beat.runway, progress => {
      setProgress(beat.runway, '--dc-beat', progress);
      setProgress(beat.runway, '--dc-move', ease((progress - .08) / .58));
      setProgress(beat.runway, '--dc-second', ease((progress - .20) / .49));
    }, (...dimensions) => beatProgress(beat, ...dimensions));
  }

  for (const element of stills) {
    travel(element, progress => {
      setProgress(element, '--dc-enter', ease(progress / .54));
      setProgress(element, '--dc-leave', ease((progress - .72) / .27));
    }, (top, space) => passage(element, top, space));
  }

  for (const element of [ribbon, ...seams, study.querySelector('.dc-pipeline')]) {
    travel(element, progress => setProgress(element, '--dc-move', ease((progress - .06) / .64)),
      (top, space, height) => sceneProgress(element, space, height));
  }

  function update(now) {
    frame = 0;
    if (!motion.matches) return;
    if (needsMeasure) {
      const height = window.innerHeight;
      const top = Math.max(0, nav.getBoundingClientRect().bottom);
      const space = Math.max(1, height - top);
      const scroll = window.scrollY;
      immediate ||= Math.abs(scroll - previousScroll) > Math.max(370, space * .65);
      previousScroll = scroll;
      for (const target of visible) target.goal = target.read(top, space, height);
      needsMeasure = false;
    }

    const elapsed = previousFrame === undefined ? 1000 / 60 : now - previousFrame;
    const influence = 1 - Math.exp(-elapsed / 31);
    let moving = false;
    for (const target of visible) {
      const { value, goal } = target;
      if (value === goal) continue;
      const next = immediate || !Number.isFinite(value) || Math.abs(goal - value) < .003
        ? goal : value + (goal - value) * influence;
      target.value = next;
      target.render(next);
      moving ||= next !== goal;
    }
    immediate = false;
    previousFrame = moving ? now : undefined;
    if (moving) frame = requestAnimationFrame(update);
  }

  function schedule() {
    needsMeasure = true;
    if (!frame && motion.matches) frame = requestAnimationFrame(update);
  }

  function sizeStages() {
    const top = nav.offsetHeight + bar.offsetHeight;
    const available = window.innerHeight - top;
    const canPin = motion.matches && desktop.matches;
    study.style.setProperty('--dc-pin-top', `${top}px`);
    const gap = parseFloat(getComputedStyle(study).getPropertyValue('--dc-pin-gap'));
    const reelStyle = getComputedStyle(reel);
    const reelChrome = parseFloat(reelStyle.getPropertyValue('--dc-reel-rail-size')) +
      parseFloat(reelStyle.getPropertyValue('--dc-reel-caption-size'));
    // Read all sizes first so changing one runway cannot invalidate later measurements.
    const heights = beats.map(beat => beat.stage.offsetHeight);
    const reelFits = canPin && available - 2 * gap - reelHeading.offsetHeight - reelChrome >= 150;
    reel.classList.toggle('is-pinned', reelFits);
    beats.forEach(({ runway }, index) => {
      runway.style.setProperty('--dc-beat-height', `${heights[index]}px`);
      runway.classList.toggle('is-pinned', canPin && heights[index] <= available - 2 * gap);
    });
    // Allow the final stage to clear the reading area even when the remaining footer is short.
    const lastBox = lastBeat.runway.getBoundingClientRect();
    const trailingSpace = root.scrollHeight - lastBox.bottom - window.scrollY;
    const lastStageSpace = window.innerHeight - lastBeat.stage.offsetHeight;
    const releaseTop = Math.max(0, Math.min(lastStageSpace - gap, lastStageSpace - trailingSpace + 64));
    lastBeat.runway.style.setProperty('--dc-final-release-top', `${releaseTop}px`);

    const viewStyle = getComputedStyle(view);
    const reelPins = motion.matches && viewStyle.position === 'sticky';
    reelPin = reelPins ? parseFloat(viewStyle.top) : NaN;
    reelDistance = reelPins ? Math.max(0, reel.clientHeight - view.offsetHeight) : 0;
    for (const beat of beats) {
      const pinned = beat.runway.classList.contains('is-pinned');
      beat.pin = pinned ? parseFloat(getComputedStyle(beat.stage).top) : NaN;
      beat.distance = pinned ? beat.runway.clientHeight - beat.stage.offsetHeight : 0;
    }
    schedule();
  }

  function configureMotion() {
    root.classList.toggle('dc-sequence', motion.matches);
    immediate = true;
    sizeStages();
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const target = targets.get(entry.target);
      if (entry.isIntersecting) visible.add(target);
      else {
        visible.delete(target);
        target.value = NaN;
      }
    }
    schedule();
  }, { rootMargin: '160px 0px' });

  for (const element of targets.keys()) {
    if (element !== reel) visibility.observe(element);
  }

  const geometry = new ResizeObserver(sizeStages);
  for (const beat of beats) geometry.observe(beat.stage);
  geometry.observe(reelHeading);
  geometry.observe(nav);
  geometry.observe(bar);
  geometry.observe(study);
  const jump = () => {
    immediate = true;
    schedule();
  };

  updatePanel(0);
  configureMotion();
  motion.addEventListener('change', configureMotion);
  desktop.addEventListener('change', sizeStages);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', sizeStages);
  window.addEventListener('pageshow', jump);
  window.addEventListener('hashchange', jump);
}
