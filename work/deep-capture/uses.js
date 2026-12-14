const unitProgress = value => Math.min(1, Math.max(0, value));

function easeOpticalProgress(value, target, elapsed) {
  if (value === null || Math.abs(target - value) < .0015) return target;
  return value + (target - value) * (1 - Math.exp(-elapsed / 43));
}

function fitOpticalStage(scene, stage) {
  const style = getComputedStyle(stage);
  const top = style.getPropertyValue('--optic-pin').trim() === '1' ? parseFloat(style.top) : NaN;
  const tooTall = Number.isFinite(top) && stage.offsetHeight + top + 12 > window.innerHeight;
  scene.classList.toggle('dc-optical-unpinned', tooTall);
  return tooTall ? NaN : top;
}

for (const scene of document.querySelectorAll('[data-optical-scene]')) {
  const stage = scene.querySelector('.dc-graphic-stage');
  const parts = [...scene.querySelectorAll('.dc-graphic-part')];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let visible = false;
  let active = false;
  let frame = 0;
  let progress = null;
  let target = 0;
  let lastTop = null;
  let time;
  let geometry;
  let needsTarget = true;

  function queue() {
    needsTarget = true;
    if (active && !frame) frame = requestAnimationFrame(paint);
  }

  function measure() {
    const pin = fitOpticalStage(scene, stage);
    const travel = Number.isFinite(pin) ? parseFloat(getComputedStyle(scene, '::after').height) || 0 : 0;
    const height = window.innerHeight;
    geometry = {
      inset: parseFloat(getComputedStyle(scene).paddingTop) + scene.clientTop,
      top: travel ? pin : height * .15,
      approach: height * (travel ? .14 : .60),
      travel,
    };
    queue();
  }

  function updateTarget() {
    const height = window.innerHeight;
    const { inset, top, approach, travel } = geometry;
    const naturalTop = scene.getBoundingClientRect().top + inset;
    if (lastTop === null || Math.abs(naturalTop - lastTop) > height * .65) progress = null;
    target = unitProgress((top + approach - naturalTop) / (approach + travel * .66));
    lastTop = naturalTop;
    needsTarget = false;
  }

  function paint(now) {
    frame = 0;
    if (!active) return;
    if (needsTarget) updateTarget();
    progress = easeOpticalProgress(progress, target, frameDuration(now));
    scene.style.setProperty('--optic-cursor', `${(progress * 100).toFixed(2)}%`);
    scene.style.setProperty('--optic-glow', Math.sin(progress * Math.PI).toFixed(3));
    parts.forEach((part, index) => {
      const entry = index / (parts.length - 1) * .63;
      part.style.setProperty('--optic-local', unitProgress((progress - entry) / .37).toFixed(3));
    });
    if (progress !== target) frame = requestAnimationFrame(paint);
  }

  function frameDuration(now) {
    const elapsed = Math.min(50, now - (time ?? now - 16));
    time = now;
    return elapsed;
  }

  function syncMotion() {
    active = visible && motion.matches && !document.hidden;
    scene.classList.toggle('dc-optical-live', active);
    measure();
    if (active) return;
    cancelAnimationFrame(frame);
    frame = 0;
    progress = null;
    lastTop = null;
    if (!motion.matches) {
      scene.style.removeProperty('--optic-cursor');
      scene.style.removeProperty('--optic-glow');
      parts.forEach(part => part.style.removeProperty('--optic-local'));
    }
  }

  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  });
  const dimensions = new ResizeObserver(measure);
  viewport.observe(scene);
  dimensions.observe(scene);
  dimensions.observe(stage);
  motion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  document.fonts?.ready.then(measure);
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  window.addEventListener('scroll', queue, { passive: true });
  measure();
}

(() => {
  const chapter = document.querySelector('#outcome');
  if (!chapter) return;

  const scroll = chapter.querySelector('.dc-use-scroll');
  const stage = chapter.querySelector('.dc-use-stage');
  const uses = chapter.querySelector('.dc-uses');
  const list = uses?.querySelector('.dc-use-list');
  const items = [...(list?.children ?? [])];
  if (!scroll || !stage || items.length !== 6) return;

  const symbols = [
    `<path d="M7 16V9h9m16 0h9v7M7 33v7h9m16 0h9v-7"/>
     <ellipse class="dc-use-icon-mark" cx="24" cy="24" rx="17" ry="8" transform="rotate(-22 24 24)"/>
     <path d="M19 28v-8l5-4 6 4v8l-6 4-5-4Zm0-8 5 4 6-4m-6 4v8"/>
     <path class="dc-use-icon-mark" d="m36 19 3 1-1 3"/>`,
    `<path d="M6 15h10l3-5h10l3 5h10v23H6z"/>
     <circle class="dc-use-icon-mark" cx="24" cy="26" r="8"/>
     <path d="M24 18l4 7-4 9m-7-5 7-1 7-6m-13-1 5 6 8 3m3-11h4"/>`,
    `<path d="M6 10h36v28H6zM6 16h36M6 32h36"/>
     <path class="dc-use-icon-mark" d="m20 19 10 5-10 5z"/>
     <path d="M13 10v6m11-6v6m11-6v6M13 32v6m11-6v6m11-6v6"/>`,
    `<path d="m24 6 16 9v18l-16 9-16-9V15zM8 15l16 9 16-9M24 24v18"/>
     <path class="dc-use-icon-mark" d="m16 10 16 10m-16 0 16-10m-16 10v17m16-17v17M8 24l16 9 16-9"/>`,
    `<path d="m8 13 12-7 12 7-12 7zm0 0v7l12 7 8-5m-8-2v7M8 26v7l12 7 8-5m-20-9 12 7 8-5m-8 5v7"/>
     <path class="dc-use-icon-mark" d="m30 24 11 4-5 3-2 6zM34 17v3m7 0-2 2m4 15-3-3"/>`,
    `<path d="M7 7h11v11H7zm23 0h11v11H30zM7 30h11v11H7zm23 0h11v11H30z"/>
     <path class="dc-use-icon-mark" d="M18 18l6 6 6-6m-12 12 6-6 6 6"/>
     <circle class="dc-use-icon-mark" cx="24" cy="24" r="3"/>
     <path d="M11 14l3-3m20 3 3-3M11 37l3-3m20 3 3-3"/>`,
  ];

  const chart = document.createElement('div');
  chart.className = 'dc-use-chart';
  chart.innerHTML = `
    <figure class="dc-use-source">
      <div class="dc-use-product">
        <svg class="dc-use-reticle" viewBox="0 0 520 352" fill="none" aria-hidden="true" focusable="false">
          <defs>
            <filter id="dc-use-wire-color" color-interpolation-filters="sRGB">
              <feColorMatrix type="matrix" values=".49 .2 0 0 0  1.2 .24 0 0 0  .78 .26 0 0 0  0 0 0 1 0"/>
            </filter>
          </defs>
          <g stroke="currentColor" stroke-width="1">
            <path d="M35 92V47h47m356 0h47v45M35 226v45h47m356 0h47v-45"/>
            <path opacity=".55" stroke-dasharray="2 6" d="M260 23v292M17 158h486"/>
            <path d="M250 47h20m-10-10v20M250 271h20m-10-10v20M25 158h20m-10-10v20m440-10h20m-10-10v20"/>
            <g opacity=".65">
              <ellipse cx="260" cy="265" rx="215" ry="63"/>
              <ellipse cx="260" cy="265" rx="176" ry="47"/>
              <ellipse cx="260" cy="265" rx="131" ry="31" stroke-dasharray="2 5"/>
              <path d="m89 303 31-9m311 9-31-9M107 221l23 9m283-9-23 9m-281 35H45m430 0h-64M260 313v16m0-126v16"/>
            </g>
            <path d="M111 47v7m12-7v4m12-4v4m12-4v4m12-4v7m12-7v4m12-4v4m12-4v4m12-4v7m106-7v7m12-7v4m12-4v4m12-4v4m12-4v7m12-7v4m12-4v4m12-4v4m12-4v7"/>
          </g>
        </svg>
        <div class="dc-use-mesh">
          <img src="media/capture-derived-wire.jpg" width="1920" height="1080" loading="lazy" decoding="async"
            alt="Wireframe of the captured Air Jordan shoe">
        </div>
      </div>
      <figcaption class="mono">Captured geometry</figcaption>
    </figure>
    <svg class="dc-use-routes" aria-hidden="true" focusable="false">
      ${items.map(() => `
        <g class="dc-use-route">
          <path class="dc-use-track"/>
          <path class="dc-use-trace" pathLength="100"/>
          <circle class="dc-use-route-end" r="2.75"/>
          <circle class="dc-use-packet" r="2.4" stroke="none"/>
          <circle class="dc-use-signal" r="2.2" stroke="none"/>
        </g>
      `).join('')}
    </svg>`;

  const product = chart.querySelector('.dc-use-product');
  const source = chart.querySelector('.dc-use-source');
  const routes = chart.querySelector('.dc-use-routes');
  let focused = null;
  let hovered = null;
  let spotlit = null;

  function spotlight() {
    const next = focused ?? hovered;
    if (next === spotlit) return;
    spotlit?.group.classList.remove('is-spotlit');
    next?.group.classList.add('is-spotlit');
    spotlit = next;
  }

  const branches = [...routes.children].map((group, index) => {
    const item = items[index];
    const label = document.createElement('div');
    label.append(...item.childNodes);
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', 'dc-use-icon');
    icon.setAttribute('viewBox', '0 0 48 48');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    icon.innerHTML = `
      <g class="dc-use-icon-tick" fill="none" stroke="currentColor" stroke-width=".8">
        <path d="M1 1h5M1 1v5m46-5h-5m5 0v5M1 47h5m-5 0v-5m46 5h-5m5 0v-5"/>
      </g>
      <g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"
        stroke-linecap="round">${symbols[index]}</g>`;
    const left = index < 3;
    item.append(...(left ? [label, icon] : [icon, label]));
    item.tabIndex = 0;

    const [track, trace, terminal, packet, signal] = group.children;
    const branch = { icon, group, track, trace, terminal, packet, signal, left, row: index % 3, length: 0 };
    item.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = branch;
      spotlight();
    });
    item.addEventListener('pointerleave', () => {
      if (hovered === branch) hovered = null;
      spotlight();
    });
    item.addEventListener('focus', () => {
      focused = branch;
      spotlight();
    });
    item.addEventListener('blur', () => {
      focused = null;
      spotlight();
    });
    return branch;
  });

  list.setAttribute('role', 'list');
  chart.append(list);
  uses.append(chart);

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const compact = matchMedia('(max-width: 850px)');
  let frame = 0;
  let visible = false;
  let needsMeasure = true;
  let stickyTop = 0;
  let travel = 0;
  let progress = null;
  let target = 0;
  let lastTop = null;
  let time;
  let needsTarget = true;

  function measure() {
    const box = chart.getBoundingClientRect();
    const body = product.getBoundingClientRect();
    const originX = box.left + chart.clientLeft;
    const originY = box.top + chart.clientTop;
    const center = body.left - originX + body.width / 2;
    const sourceBase = source.getBoundingClientRect().bottom - originY;
    routes.setAttribute('viewBox', `0 0 ${chart.clientWidth} ${chart.clientHeight}`);

    for (const branch of branches) {
      const icon = branch.icon.getBoundingClientRect();
      const sign = branch.left ? -1 : 1;
      const x = (branch.left ? icon.right : icon.left) - originX + 4 * -sign;
      const y = icon.top + icon.height / 2 - originY;
      let path;

      if (compact.matches) {
        const rail = center + 4.5 * sign;
        const shoulder = rail + (x - rail) * .72;
        path = `M ${center} ${sourceBase - 12} L ${rail} ${sourceBase - 6} V ${y - 7} L ${shoulder} ${y} H ${x}`;
      } else {
        const startX = center + body.width * .43 * sign;
        const startY = body.top - originY + body.height * (.22 + branch.row * .27);
        const distance = x - startX;
        path = `M ${startX} ${startY} H ${startX + distance * .22} L ${x - distance * .24} ${y} H ${x}`;
      }

      branch.track.setAttribute('d', path);
      branch.trace.setAttribute('d', path);
      branch.signal.style.offsetPath = `path("${path}")`;
      branch.terminal.setAttribute('cx', x);
      branch.terminal.setAttribute('cy', y);
      branch.length = branch.track.getTotalLength();
    }
  }

  function paint(now) {
    frame = 0;
    if (!visible) return;
    if (needsMeasure) {
      measure();
      needsMeasure = false;
    }
    if (!motion.matches) return;

    if (needsTarget) {
      const top = scroll.getBoundingClientRect().top;
      const height = window.innerHeight;
      const approach = travel > 0 ? height * .14 : height * .67;
      if (lastTop === null || Math.abs(top - lastTop) > height * .65) progress = null;
      target = unitProgress((stickyTop + approach - top) / (approach + (travel ? travel * .66 : height * .23)));
      lastTop = top;
      needsTarget = false;
    }
    progress = easeOpticalProgress(progress, target, Math.min(50, now - (time ?? now - 16)));
    time = now;
    chart.style.setProperty('--use-scan', `${(7 + progress * 82).toFixed(2)}%`);
    chart.style.setProperty('--use-scan-opacity', .78 * Math.sin(progress * Math.PI));

    for (const branch of branches) {
      const offset = branch.row * .105 + (branch.left ? 0 : .045);
      const routeProgress = unitProgress((progress - offset) / .72);
      branch.group.style.setProperty('--use-length', 9 + routeProgress * 91);
      branch.group.style.setProperty('--use-packet-opacity', Math.sin(routeProgress * Math.PI));
      if (routeProgress === 0 || routeProgress === 1) continue;
      const point = branch.track.getPointAtLength(branch.length * (.09 + routeProgress * .91));
      branch.packet.setAttribute('cx', point.x);
      branch.packet.setAttribute('cy', point.y);
    }
    if (progress !== target) frame = requestAnimationFrame(paint);
  }

  function requestPaint() {
    needsTarget = true;
    if (visible && !frame) frame = requestAnimationFrame(paint);
  }

  function remeasure() {
    stickyTop = fitOpticalStage(chapter, stage) || 0;
    travel = scroll.offsetHeight - stage.offsetHeight;
    needsMeasure = true;
    requestPaint();
  }

  function syncMotion() {
    chapter.classList.toggle('is-use-motion', motion.matches);
    chart.toggleAttribute('data-signals', visible && motion.matches);
    if (!motion.matches) {
      progress = null;
      chart.removeAttribute('style');
      branches.forEach(({ group }) => group.removeAttribute('style'));
    }
    remeasure();
  }

  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) progress = null;
    chart.toggleAttribute('data-signals', visible && motion.matches);
    requestPaint();
  });

  const dimensions = new ResizeObserver(remeasure);
  dimensions.observe(chart);
  dimensions.observe(stage);
  viewport.observe(chart);
  motion.addEventListener('change', syncMotion);
  compact.addEventListener('change', remeasure);
  document.fonts?.ready.then(remeasure);
  window.addEventListener('resize', remeasure);
  window.addEventListener('pageshow', remeasure);
  window.addEventListener('scroll', () => {
    if (motion.matches) requestPaint();
  }, { passive: true });
  syncMotion();
})();
