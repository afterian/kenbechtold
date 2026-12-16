// Bio — 3D Designer, Innovation. Page choreography.
// Every sheet edge and window on this page is a traced Nike footwear line (curves.js).
import { EDGES, WINDOWS, SPLIT, LINES } from './curves.js';
import { CLIENTS, WALL } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROOT = '../../';

/* ================= builders ================= */
function edgeSVG(name, cls = '', style = '', extend = 0) {
  const e = EDGES[name], H = e.h + 2, B = H + extend;
  const d = `${e.d}L1004,${B}L-4,${B}Z`;
  return `<svg class="edge ${cls}" viewBox="0 0 1000 ${H}" preserveAspectRatio="none" style="aspect-ratio:1000/${H};${style}" aria-hidden="true">` +
    `<path class="shade" d="${d}" transform="translate(0 -9)"/><path class="fill" d="${d}"/><path class="hair" d="${e.d}"/></svg>`;
}
function bandsHTML(spec) {
  if (!spec) return '';
  return spec.split(',').map((b, i, all) => {
    const [name, tone] = b.split(':');
    return edgeSVG(name, 'edge--band', `--band:var(--${tone});--lift:${(all.length - i) * 2.4}`, 160);
  }).reverse().reverse().join('');
}
function buildSheets() {
  $$('.sheet').forEach(el => {
    const kids = [...el.childNodes];
    const bands = bandsHTML(el.dataset.bands);
    el.style.background = 'none';
    el.innerHTML = `${bands}<div class="sheet__bg" style="position:absolute;inset:0;background:var(--bg)"></div>${edgeSVG(el.dataset.edge)}`;
    const body = document.createElement('div'); body.className = 'sheet__body'; body.style.cssText = 'position:absolute;inset:0';
    kids.forEach(k => body.appendChild(k)); el.appendChild(body);
  });
  $$('.scene[data-lip]').forEach(el => {
    const lip = document.createElement('div'); lip.className = 'lip';
    if (el.dataset.lipScale) { lip.classList.add('lip--part'); lip.style.setProperty('--lipw', `${el.dataset.lipScale * 100}%`); }
    if (el.hasAttribute('data-lip-flip')) lip.classList.add('lip--flip');
    lip.innerHTML = bandsHTML(el.dataset.lipBands) + edgeSVG(el.dataset.lip);
    el.insertBefore(lip, el.firstChild);
    if (el.dataset.lipFin) {            // a second, narrower edge riding on the first: the hook as a fin
      const [name, w, tone] = el.dataset.lipFin.split(':'), fin = document.createElement('div');
      if (tone) fin.style.setProperty('--bg', `var(--${tone})`);
      fin.className = 'lip lip--part' + (el.hasAttribute('data-lip-flip') ? ' lip--flip' : ''); fin.style.setProperty('--lipw', `${w * 100}%`);
      fin.innerHTML = edgeSVG(name); el.insertBefore(fin, lip.nextSibling);
    }
  });
}
// the same traced edges turned on their side: a panel whose inner boundary is the curve
function vedgeSVG(name, cls = '', style = '', extend = 0) {
  const e = EDGES[name], H = e.h + 2, B = H + extend;
  const d = `${e.d}L1004,${B}L-4,${B}Z`;
  return `<svg class="vedge ${cls}" viewBox="0 0 ${H} 1000" preserveAspectRatio="none" style="aspect-ratio:${H}/1000;${style}" aria-hidden="true"><g transform="matrix(0 1 -1 0 ${H} 0)">` +
    `<path class="shade" d="${d}" transform="translate(0 -9)"/><path class="fill" d="${d}"/><path class="hair" d="${e.d}"/></g></svg>`;
}
function buildPanels() {
  $$('.vpanel').forEach(el => {
    const kids = [...el.childNodes];
    const bands = (el.dataset.vbands || '').split(',').filter(Boolean).map((b, i, all) => {
      const [name, tone] = b.split(':');
      return vedgeSVG(name, 'vedge--band', `--band:var(--${tone});--lift:${all.length - i}`, 260);
    }).join('');
    el.innerHTML = `${bands}<div class="vpanel__bg"></div>${vedgeSVG(el.dataset.vedge)}`;
    const body = document.createElement('div'); body.className = 'vpanel__body';
    kids.forEach(k => body.appendChild(k)); el.appendChild(body);
  });
  // a screen with a traced crest riding on its top edge
  $$('[data-screen-edge]').forEach(el => el.insertAdjacentHTML('afterbegin', edgeSVG(el.dataset.screenEdge, 'edge--screen')));
}
const clips = new Set();
function makeWin(el) {
  const name = el.dataset.win, w = WINDOWS[name];
  if (!clips.has(name)) { $('#clipDefs').insertAdjacentHTML('beforeend', `<clipPath id="clip-${name}" clipPathUnits="objectBoundingBox"><path d="${w.d}"/></clipPath>`); clips.add(name); }
  el.style.aspectRatio = w.ar;
  const inner = document.createElement('div'); inner.className = 'win__in'; inner.style.clipPath = `url(#clip-${name})`;
  while (el.firstChild) inner.appendChild(el.firstChild);
  const vb = `0 0 1000 ${w.vh}`;
  el.insertAdjacentHTML('beforeend', `<svg class="win__cast" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true"><path d="${w.v}"/></svg>`);
  el.appendChild(inner);
  el.insertAdjacentHTML('beforeend', `<svg class="win__rim" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true"><path d="${w.v}"/></svg>`);
}
function buildLines(el, name = el.dataset.lines, fit = 'xMidYMid slice') {
  const L = LINES[name];
  el.innerHTML = `<svg viewBox="0 0 1000 ${L.h}" preserveAspectRatio="${fit}">${L.paths.map((p, i) => `<path d="${p.d}" pathLength="1" style="--i:${i}"/>`).join('')}</svg>`;
}
const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${id}"/></svg>`;

// a measuring path per edge, used to move things along the traced curves
const measure = {};
function edgePath(name) {
  if (!measure[name]) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', EDGES[name].d);
    $('.defs').appendChild(p); measure[name] = { p, len: p.getTotalLength() };
  }
  return measure[name];
}

/* cut-paper sky inside the fin */
function buildSky(el) {
  let rays = '';
  for (let i = 0; i < 18; i++) rays += `<path transform="rotate(${i * 20})" d="M-9,-66 L0,${i % 2 ? -112 : -94} L9,-66Z" fill="#fff"/>`;
  const cloud = (x, y, s, f) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="drift ${f === '#fff' ? '' : 'b'}"><circle cx="-26" cy="0" r="20" fill="${f}"/><circle cx="2" cy="-12" r="28" fill="${f}"/><circle cx="32" cy="0" r="21" fill="${f}"/><rect x="-48" y="-2" width="102" height="22" rx="11" fill="${f}"/></g></g>`;
  let stripes = '';
  for (let i = 0; i < 6; i++) stripes += `<rect x="-60" y="${-50 + i * 18}" width="120" height="9" fill="#cdff00"/>`;
  el.innerHTML = `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
    <defs><clipPath id="discClip"><circle r="46"/></clipPath></defs>
    <rect width="400" height="400" fill="#141416"/>
    <g transform="translate(158 196)"><g class="spin">${rays}</g><circle r="58" fill="#fff"/><circle r="36" fill="none" stroke="#cdff00" stroke-width="9"/></g>
    ${cloud(92, 300, .8, '#fff')}${cloud(300, 236, 1.05, '#3a3b40')}${cloud(250, 262, .7, '#8b8c90')}
    <g transform="translate(206 318)" clip-path="url(#discClip)"><g class="spin rev">${stripes}</g></g>
    <path d="M0,356 C90,318 150,372 250,330 S360,300 400,318 V400 H0Z" fill="#cdff00"/>
    <path d="M0,380 C110,350 190,392 290,362 S370,350 400,356 V400 H0Z" fill="#fff"/>
  </svg>`;
}

/* ================= content data ================= */
const SLIDES = {
  creative: [
    { src: '../almost-there/media/still-02.webp', video: '../almost-there/media/preview.mp4', label: 'Almost There', sub: 'Short film', href: '../almost-there/', hold: 6500 },
    { src: '../air-liquid-max/media/hero.webp', video: '../air-liquid-max/media/preview.mp4', label: 'Acid / Quilt', sub: 'Air Liquid Max film', href: '../air-liquid-max/', hold: 6500 },
    { src: '../scout/media/film-poster.webp', video: '../scout/media/scout-v2-copper-trail.mp4', label: 'Scout Traveler', sub: 'Animated intro + VFX', href: '../scout/', hold: 12000, restart: true },
    // the Dream City home page itself, live: the paper city follows the mouse
    { frame: 'dc/', mark: ['../../assets/brand/dream-city-mark.svg', '#27aea6'], label: 'Dream City Studio', sub: 'The site, live. Move the mouse.', href: 'https://dream-city-studio.com/', hold: 12000 },
    { src: '../nikeskims/media/film-poster.webp', video: '../nikeskims/media/nikeskims-rhythm-in-bone-v3.mp4', label: 'Rhythm in Bone', sub: 'NikeSKIMS product film', href: '../nikeskims/', hold: 10000, restart: true },
  ],
  technical: [
    { src: '../deep-capture/media/capture-derived-wire.jpg', label: 'Deep Capture', sub: 'Capture-derived mesh', href: '../deep-capture/', hold: 4500 },
    { src: '../deep-capture/media/dc-20261213/rig-explainer.webp', video: '../deep-capture/media/dc-20261213/rig-explainer.mp4', label: 'Deep Capture', sub: 'The rig', href: '../deep-capture/', hold: 13000, restart: true },
    // the research report itself, live, stepping through its plates
    { frame: '../mesh-research/', thumb: '../mesh-research/assets/img/thumbs/bear_supernormal.png', label: 'Mesh Research', href: '../mesh-research/', hold: 6500, css: '.bar,.guide,.portfolio-return{display:none!important}',
      plates: [['p-cover', 'Ongoing agentic research'], ['p-summary', 'Executive summary'], ['p-normals', 'Reading a normal map'], ['p-bear', 'Surface vs scan'], ['p-lego', 'Seven engines'], ['p-swarm', 'Agent architecture'], ['p-timeline', 'The run log']] },
    { src: '../ink/media/tools.webp', label: 'INK', sub: 'Agentic from the ground up', href: '../ink/', fit: true, hold: 5000 },
  ],
};
const COLORWAYS = ['kb-04', 'kb-06', 'warp-03', 'warp-08', 'kb-23'];
const frag = (id, sha) => `https://raw.githubusercontent.com/afterian/kenbechtold/${sha}/fragments/${id}/media/`;
const MODELS = [
  { id: 'air-jordan-1-low-ultra-light', title: 'Air Jordan 1 Low<br><em>Ultra Light</em>', short: 'Air Jordan 1 Low / Ultra Light', tris: '697,542', sha: '1bbee6d97e806cf60a3eeba03162e0fac5d6e439', modelBytes: 9778445, wireBytes: 3317838 },
  { id: 'dysonsphere', title: 'Dyson<em>sphere</em>', short: 'Dysonsphere', tris: '1,538,324', sha: '06404d65326ee0b7bd22e1b62df2645096e7c989', modelBytes: 20974639, wireBytes: 10160582 },
  { id: 'air-max-racer-pt', title: 'Air Max<br><em>Racer PT</em>', short: 'Air Max Racer PT', tris: '1,580,069', sha: '06404d65326ee0b7bd22e1b62df2645096e7c989', modelBytes: 22073962, wireBytes: 12007849 },
].map(m => ({ ...m, model: frag(m.id, m.sha) + 'model.meshopt.glb.gz', wire: frag(m.id, m.sha) + 'wire.meshopt.glb.gz', poster: `${ROOT}fragments/${m.id}/media/poster.webp`, href: `${ROOT}fragments/${m.id}/`, axis: 'x', toe: 1, side: 1 }));
const INK = [
  { video: '../ink/media/ink-demo.mp4?v=2', alt: 'https://afterian.github.io/kenbechtold/work/ink/media/ink-demo.mp4', img: '../ink/media/poster.webp', cap: 'Product demo' },
  { img: '../ink/media/tools.webp', cap: 'Eleven tools around one MCP hub' },
  { img: '../ink/media/groups.webp', cap: 'The agent sorts the shoe into groups' },
  { img: '../ink/media/callouts.webp', cap: 'Exploded view with callouts' },
  { img: '../ink/media/formats.webp', cap: 'One model, five looks' },
  { img: '../ink/media/workspace.webp', cap: 'The workspace' },
];

/* ================= static build ================= */
buildSky($('#finSky'));
buildPanels();
buildSheets();
$$('.win').forEach(makeWin);
$$('[data-lines]').forEach(el => buildLines(el));
buildLines($('#loaderLines'), 'hook', 'xMidYMid meet');
$$('.ln > span').forEach(el => { const p = el.parentNode; el.style.setProperty('--i', [...p.parentNode.children].filter(c => c.classList.contains('ln')).indexOf(p)); });

/* ---- slides (creative / technical): stills, films and two live pages ---- */
const NAV_KEYS = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'ArrowLeft', 'ArrowUp', 'PageUp', 'Home', 'End'];
// A live page keeps its own pointer interactions; the wheel and the presenter keys still drive this page.
function wireFrame(f, deck, css) {
  f.addEventListener('load', () => {
    let win, doc;
    try { win = f.contentWindow; doc = f.contentDocument; if (!doc || !doc.head || win.location.href === 'about:blank') return; } catch { return; }
    const st = doc.createElement('style');
    st.textContent = `html{scrollbar-width:none}html::-webkit-scrollbar{display:none}${css || ''}`;
    doc.head.appendChild(st);
    win.addEventListener('wheel', e => {
      e.preventDefault(); e.stopImmediatePropagation(); cancelAnim();
      scrollBy(0, e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY);
    }, { passive: false, capture: true });
    win.addEventListener('keydown', e => {
      if (!NAV_KEYS.includes(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault(); e.stopImmediatePropagation(); navKey(e.key, e.shiftKey);
    }, true);
    // a click inside must not take the keyboard: the embedded page has arrow-key handlers of its own
    win.addEventListener('mousedown', e => { if (!e.target.closest?.('input, select, textarea')) e.preventDefault(); }, true);
    win.addEventListener('pointermove', () => { deck.next = Math.max(deck.next, performance.now() + 6000); }, { passive: true });   // hold the slide while it is being used
    f.dataset.ready = '1';
    if (f.dataset.plate) jumpPlate(f, f.dataset.plate, true);
  });
}
function jumpPlate(f, id, instant) {
  f.dataset.plate = id;
  if (!f.dataset.ready) return;
  const el = f.contentDocument && f.contentDocument.getElementById(id);
  if (!el) return;
  const win = f.contentWindow;
  const jump = () => { win.scrollTo({ top: win.scrollY + el.getBoundingClientRect().top, behavior: 'instant' }); f.classList.remove('is-cut'); };
  if (instant || reduced) { jump(); return; }
  f.classList.add('is-cut'); setTimeout(jump, 280);
}
const decks = {};
for (const side of ['creative', 'technical']) {
  const host = $(`[data-slides="${side}"]`), thumbs = $(side === 'creative' ? '#thumbsCreative' : '#thumbsTechnical'), now = $(side === 'creative' ? '#nowCreative' : '#nowTechnical');
  const list = SLIDES[side].filter(s => !s.frame || innerWidth >= 820);      // phones get the films and stills, not the live pages
  host.innerHTML = list.map(s => s.frame
    ? `<div class="slide slide--frame"><iframe title="${s.label}" data-src="${s.frame}"></iframe></div>`
    : `<div class="slide${s.fit ? ' slide--fit' : ''}${s.video ? ' slide--screen' : ''}"><img src="${s.src}" alt="${s.label}: ${s.sub}" decoding="async">${s.video ? `<video muted loop playsinline preload="none" data-src="${s.video}"></video>` : ''}</div>`).join('');
  thumbs.innerHTML = list.map((s, i) => `<button type="button" aria-label="Show ${s.label}" data-i="${i}">${s.mark ? `<span class="thumbs__mark" style="background:${s.mark[1]}"><img src="${s.mark[0]}" alt=""></span>` : `<img src="${s.thumb || s.src}" alt="" loading="lazy">`}</button>`).join('');
  const deck = { els: $$('.slide', host), tb: $$('button', thumbs), i: -1, sub: 0, next: 0, active: false };
  const frames = deck.els.map(e => $('iframe', e));
  frames.forEach((f, k) => { if (f) wireFrame(f, deck, list[k].css); });
  deck.loadFrames = () => frames.forEach(f => { if (f && !f.getAttribute('src')) f.src = f.dataset.src; });
  deck.go = (i, manual, sub = 0) => {
    i = (i + list.length) % list.length;
    const s = list[i], changed = i !== deck.i;
    deck.els.forEach((e, k) => {
      e.classList.toggle('is-on', k === i);
      const v = $('video', e); if (!v) return;
      if (k === i && deck.active && !reduced) {
        if (!v.getAttribute('src')) v.src = v.dataset.src; else if (changed && list[k].restart) v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
    if (s.plates && frames[i]) jumpPlate(frames[i], s.plates[sub][0], changed);
    host.parentNode.classList.toggle('is-frame', !!s.frame);          // a live page: its label steps aside under the pointer
    deck.tb.forEach((b, k) => b.classList.toggle('is-on', k === i));
    $('b', now).textContent = `${s.label} — ${s.plates ? s.plates[sub][1] : s.sub}`; now.href = s.href;
    deck.i = i; deck.sub = sub; deck.next = performance.now() + (s.hold || 4500) + (manual ? 6000 : 0);
  };
  deck.advance = () => { const s = list[deck.i]; if (s.plates && deck.sub < s.plates.length - 1) deck.go(deck.i, false, deck.sub + 1); else deck.go(deck.i + 1); };
  thumbs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) deck.go(+b.dataset.i, true); });
  deck.go(0); decks[side] = deck;
}

/* ---- split border ---- */
const split = (() => {
  const stage = $('#splitStage'), g = $('#splitG'), knob = $('#splitKnob');
  const tail = SPLIT.d.replace(/^M[^C]*/, '');
  const [sx, sy] = SPLIT.start, [fx, fy] = SPLIT.first, [ex, ey] = SPLIT.end;
  const open = `M${sx},${sy}L${fx},${fy}${tail}L${ex},${ey}`;
  $('#clipDefs').insertAdjacentHTML('beforeend', `<clipPath id="splitClip" clipPathUnits="userSpaceOnUse"><path id="splitClipPath" d="${open}L${ex},${ey + 16000}L${sx},${sy + 16000}Z"/></clipPath>`);
  const clipPath = $('#splitClipPath');
  $$('path', g).forEach(p => p.setAttribute('d', open));
  const ROT = -40, rad = ROT * Math.PI / 180, PX = 500, PY = 760;
  const cn = [.582, .813], n = [cn[0] * Math.cos(rad) - cn[1] * Math.sin(rad), cn[0] * Math.sin(rad) + cn[1] * Math.cos(rad)];
  let W = 1, H = 1, R = 1, user = 0, userTo = 0, userT = 0, drag = null, s = 1.2, pressed = 0;
  // the line only ever travels one way: creative, both, technical
  const keys = [[-1, 1.25], [.12, 1.25], [.8, 0], [1.1, 0], [1.55, -.46], [9, -.46]];
  const fromScroll = t => { for (let i = 0; i < keys.length - 1; i++) { const [a, va] = keys[i], [b, vb] = keys[i + 1]; if (t <= b) return lerp(va, vb, smooth((t - a) / (b - a))); } return keys[keys.length - 1][1]; };
  const buttons = $$('.split__ctl button');
  function size() { W = stage.clientWidth; H = stage.clientHeight; R = .7 * W + .25 * H; }
  function setUser(v, t) { userTo = v; userT = t; }
  buttons.forEach(b => b.addEventListener('click', () => { pressed = +b.dataset.split; setUser(pressed * 1.25 - fromScroll(split.t), split.t); }));
  // the handle follows the pointer one to one across the screen
  knob.addEventListener('pointerdown', e => { if (e.button) return; knob.setPointerCapture(e.pointerId); drag = { x: e.clientX, u: userTo }; });
  knob.addEventListener('pointermove', e => {
    if (!drag) return;
    const base = fromScroll(split.t);
    userTo = user = clamp(drag.u + (e.clientX - drag.x) / (n[0] * R), -1.3 - base, 1.3 - base); userT = split.t;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) knob.addEventListener(name, () => { if (drag) { drag = null; knob.blur(); } });
  return {
    t: 0, size,
    frame(t, time) {
      this.t = t;
      if (!drag && Math.abs(t - userT) > .3) userTo = 0;           // scrolling on hands the line back to the story
      user += (userTo - user) * .12;
      const base = fromScroll(t);
      s = clamp(base + user, -1.3, 1.3) + (reduced || drag ? 0 : Math.sin(time * .7) * .012);
      const k = H / 1180 * (W / H < 1.2 ? .8 : 1), off = s * R, cx = W * .57 + n[0] * off, cy = H * .5 + n[1] * off;
      const tr = `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${ROT + (reduced ? 0 : Math.sin(time * .45) * .6)}) scale(${k.toFixed(4)}) translate(${-PX} ${-PY})`;
      clipPath.setAttribute('transform', tr); g.setAttribute('transform', tr);
      // `translate`, not `transform`: the hover scale must not multiply the position
      knob.style.translate = `${clamp(cx, 40, W - 40).toFixed(1)}px ${clamp(cy + H * .12, 60, H - 90).toFixed(1)}px`;
      const sideNow = s > .45 ? 1 : s < -.3 ? -1 : 0;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.split === sideNow)));
      decks.creative.els[0].parentNode.style.transform = `translate3d(${(-12 * (1 - clamp(s, 0, 1))).toFixed(2)}vw,0,0)`;
      decks.technical.els[0].parentNode.style.transform = `translate3d(${(14 * (1 - clamp(-s / .46, 0, 1))).toFixed(2)}vw,0,0)`;
    },
  };
})();

/* ---- 1997 type demo ---- */
const typeplay = (() => {
  const host = $('#typeplay'), smoke = $('.typeplay__smoke', host), hand = $('.typeplay__hand', host);
  const disp = $('feDisplacementMap', smoke), blur = $('feGaussianBlur', smoke), turb = $('feTurbulence', smoke);
  return (time) => {
    const T = 7.2, u = time % T;
    const a = clamp(u / .5) * (1 - clamp((u - 2.6) / .8));                          // SMOKE: in, hold, dissolve
    const d = smooth((u - 1.1) / 2.2);
    smoke.style.opacity = a.toFixed(3);
    disp.setAttribute('scale', (d * 90).toFixed(1)); blur.setAttribute('stdDeviation', (d * 5).toFixed(2));
    turb.setAttribute('baseFrequency', `${(.012 + d * .006).toFixed(4)} ${(.03 + Math.sin(time) * .004).toFixed(4)}`);
    smoke.style.transform = `translate3d(0,${(-d * 9).toFixed(2)}%,0)`;
    const w = clamp((u - 3.5) / 1.7), out = 1 - clamp((u - 6.5) / .6);               // handwriting: draw, fill, underline
    hand.style.opacity = (u > 3.4 ? out : 0).toFixed(3);
    hand.style.setProperty('--dash', (420 * (1 - easeOut(w))).toFixed(1));
    hand.style.setProperty('--fill', clamp((u - 4.6) / .6).toFixed(3));
    hand.style.setProperty('--ul', (1 - easeOut(clamp((u - 5) / .7))).toFixed(3));
    hand.firstElementChild.style.clipPath = `inset(0 ${((1 - easeOut(w)) * 100).toFixed(1)}% 0 0)`;
  };
})();

/* ---- swimmers: things that travel along the traced curves ---- */
function makeSwim(host, items, lanes, hold) {
  const els = items.map((html, i) => { const el = document.createElement('div'); el.innerHTML = html; const node = el.firstElementChild; host.appendChild(node); return node; });
  const per = Math.ceil(els.length / lanes.length);
  const data = els.map((el, i) => { const lane = lanes[i % lanes.length], slot = Math.floor(i / lanes.length); return { el, lane, base: (slot + (i % lanes.length) * .37) / per, w: 0, h: 0 }; });
  els.forEach((el, i) => { const sc = data[i].lane.scale || 1; el.style.setProperty('--lh', `${(lanes.base || 44) * sc}px`); });
  let W = 1, H = 1, clock = 0, last = -1, rate = 1, over = null, held = null, moved = -1e9;
  if (hold) {                         // a chip under a moving pointer stops the stream so it can be read
    host.addEventListener('pointerover', e => { over = e.target.closest('.logo'); });
    host.addEventListener('pointerout', e => { if (over && !over.contains(e.relatedTarget)) over = null; });
    addEventListener('pointermove', () => { moved = performance.now(); }, { passive: true });
  }
  return {
    size() { W = host.clientWidth; H = host.clientHeight; data.forEach(d => { d.w = d.el.offsetWidth; d.h = d.el.offsetHeight; }); },
    frame(time, phase = 0) {
      const want = over && performance.now() - moved < 2600 ? over : null;
      if (want !== held) { held?.classList.remove('is-held'); want?.classList.add('is-held'); held = want; }
      rate += ((held ? 0 : 1) - rate) * .3;
      if (last >= 0) clock += Math.min(.05, Math.max(0, time - last)) * rate; last = time;
      for (const d of data) {
        const L = d.lane, m = edgePath(L.edge);
        let u = (d.base + clock * L.speed + phase * (L.speed > 0 ? 1 : -1)) % 1; if (u < 0) u += 1;
        const v = u * 1.3 - .15, c = clamp(v), pt = m.p.getPointAtLength(c * m.len), pt2 = m.p.getPointAtLength(clamp(c + .01) * m.len);
        const x = v * W, y = L.top * H + (pt.y / 1000) * W * L.amp + Math.sin(clock * 1.1 + d.base * 40) * 5;
        const rot = Math.atan2((pt2.y - pt.y) * L.amp, pt2.x - pt.x) * 180 / Math.PI * .55;
        // `translate` + `rotate`, not `transform`: a hover scale must not multiply the position
        d.el.style.translate = `${(x - d.w / 2).toFixed(1)}px ${(y - d.h / 2).toFixed(1)}px`;
        d.el.style.rotate = `${rot.toFixed(2)}deg`;
      }
    },
  };
}
const clientSwim = makeSwim($('#clientSwim'),
  CLIENTS.map(c => `<span class="logo${c.photo ? ' logo--photo' : ''}" title="${c.id.replace(/-/g, ' ')}"><img src="media/clients/${c.id}.webp" alt="${c.id.replace(/-/g, ' ')}"></span>`),
  Object.assign([
    { edge: 'wave2', top: .2, amp: .62, speed: .016, scale: .82 },
    { edge: 'wave4', top: .35, amp: .62, speed: -.013, scale: 1.05 },
    { edge: 'wave5', top: .5, amp: .62, speed: .02, scale: 1.2 },
    { edge: 'wave8', top: .66, amp: .5, speed: -.016, scale: .95 },
  ], { base: Math.max(30, Math.min(52, innerWidth / 38)) }), true);
$('#clientCount').textContent = CLIENTS.length;
const toolSwim = makeSwim($('#toolSwim'), ['agent', 'node', 'code', 'cube', 'wire', 'pen', 'spark', 'layers', 'cam', 'shoe', 'eye', 'idea'].map(i => `<span>${icon(i)}</span>`),
  [{ edge: 'sole2', top: .86, amp: .7, speed: .022 }]);

/* ---- studio reel + nike colorways ---- */
const reel = $$('#dcReel video'); let reelI = -1, reelAt = 0;
function reelStep(now, active) {
  if (!active) { if (reelI >= 0) reel[reelI].pause(); return; }
  if (now < reelAt && reelI >= 0) { if (reel[reelI].paused && !reduced) reel[reelI].play().catch(() => {}); return; }
  reelI = (reelI + 1) % reel.length; reelAt = now + 4200;
  reel.forEach((v, k) => { v.classList.toggle('is-on', k === reelI); if (k === reelI && !reduced) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); });
}
const cw = $('#colorways'); cw.innerHTML = COLORWAYS.map(c => `<img src="${ROOT}assets/media/footwear-renders/${c}.webp" alt="Footwear colorway render" loading="lazy">`).join('');
const cwImgs = $$('img', cw); let cwI = -1, cwAt = 0;
function colorStep(now) { if (now < cwAt) return; cwI = (cwI + 1) % cwImgs.length; cwAt = now + 1100; cwImgs.forEach((e, k) => e.classList.toggle('is-on', k === cwI)); $('#colorwayName').textContent = `Colorway ${String(cwI + 1).padStart(2, '0')} / ${String(cwImgs.length).padStart(2, '0')}`; }

/* ---- process rail: put each step on the line ---- */
function placeFlow() {
  const path = $('.flow__rail path'), len = path.getTotalLength(), steps = $$('.flow__steps li');
  steps.forEach((li, i) => { const pt = path.getPointAtLength(len * (i + .5) / steps.length); li.style.setProperty('--fx', `${pt.x / 10}%`); li.style.setProperty('--fy', `${pt.y / 120 * 100}%`); });
}

/* ---- wall ---- */
const heroIds = new Set(MODELS.map(m => m.id));
const wallTiles = WALL.filter(w => !heroIds.has(w.id));
$('#wallGrid').innerHTML = wallTiles.map(w => `<a class="tile" data-fx="tile" href="${ROOT}fragments/${w.id}/" target="_blank" rel="noopener" title="${w.title}"><img src="media/wall/${w.id}.webp" alt="${w.title}" loading="lazy"><img src="media/wall/${w.id}-w.webp" alt="" loading="lazy"></a>`).join('');
$('#wallGrid').dataset.seq = '3.3 3.45 0.004';
$('#wallCount').textContent = wallTiles.length;
const tiles = $$('#wallGrid .tile'); let litAt = 0;

/* ---- models ---- */
const modelStage = $('#modelStage'), viewerEl = $('#viewer'), wipe = $('#modelWipe');
const picker = $('#modelPicker');
picker.innerHTML = MODELS.map((m, i) => `<button class="pick" type="button" role="tab" data-i="${i}" aria-label="${m.short}"><div class="win" data-win="pod${i % 2 + 1}"><img src="media/wall/${m.id}.webp" alt=""></div><span class="mono">0${i + 1}<br>${m.short}</span></button>`).join('');
$$('.win', picker).forEach(makeWin);
let showcase = null, modelI = -1, modelLoading = null, wipeTimer = 0;
function loadShowcase() {
  if (!modelLoading) modelLoading = import('./viewer.js').then(({ createShowcase }) => {
    showcase = createShowcase($('#viewerCanvas'), MODELS, {
      onState(st) {
        if (st.index !== modelI) return;
        viewerEl.dataset.state = st.state; $('#viewerStatus').textContent = st.text;
        $$('[data-act="spin"]').forEach(b => b.setAttribute('aria-pressed', String(st.spinning)));
        $$('[data-focus]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.focus === st.focus)));
      },
    });
    if (location.search.includes('debug')) window.__bioViewer = showcase;
    if (modelI >= 0) showcase.show(modelI);
    const light = navigator.connection?.saveData || innerWidth < 820;
    showcase.preload(light ? [[0, 'surface']] : [[0, 'surface'], [0, 'wire'], [1, 'surface'], [2, 'surface'], [1, 'wire'], [2, 'wire']]);
    return showcase;
  }).catch(err => { console.warn('3D viewer unavailable', err); $('#viewerStatus').textContent = '3D view unavailable. Showing the render.'; });
  return modelLoading;
}
function setModelText(i) {
  const m = MODELS[i];
  $('#modelTitle').innerHTML = m.title; $('#modelTris').textContent = m.tris; $('#modelIndex').textContent = `0${i + 1}`; $('#modelGhost').textContent = `0${i + 1}`;
  $('#modelLink').href = m.href; $('#viewerPoster').src = m.poster;
  $$('.pick', picker).forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', String(k === i)); });
}
function setModel(i, instant) {
  if (i === modelI) return;
  const first = modelI < 0; modelI = i;
  const swap = () => { setModelText(i); viewerEl.dataset.state = 'loading'; showcase?.show(i); };
  clearTimeout(wipeTimer);
  if (first || instant || reduced) { swap(); return; }
  wipe.classList.remove('is-go'); void wipe.offsetWidth; wipe.classList.add('is-go');
  wipeTimer = setTimeout(swap, 520);
}
function setMode(mode) {
  modelStage.dataset.mode = mode;
  $$('[data-mode]', $('#modelCtl')).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  $('#modelMode').textContent = { surface: 'Surface', edges: 'Surface + source edges', wire: 'Wireframe' }[mode];
  showcase?.setMode(mode);
}
$('#modelCtl').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mode) setMode(b.dataset.mode);
  else if (b.dataset.focus) showcase?.focus(b.dataset.focus);
  else if (b.dataset.act === 'spin') showcase?.setSpin(b.getAttribute('aria-pressed') !== 'true');
  else if (b.dataset.act === 'in') showcase?.zoom(.78);
  else if (b.dataset.act === 'out') showcase?.zoom(1.28);
  else if (b.dataset.act === 'reset') showcase?.reset();
});

/* ---- AI: loop graph pulses, the Meld film and live field, Rotoboss strokes, INK ---- */
const wires = $$('.loopgraph__wires path'); wires.forEach((p, i) => p.style.setProperty('--w', i));
const lgNodes = $$('.lgnode'); lgNodes.forEach(n => n.style.setProperty('--n', n.dataset.n));
const pulseSvg = $('.loopgraph__wires'), pulses = wires.map(() => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 7); pulseSvg.appendChild(c); return c; });
const wireLens = wires.map(p => p.getTotalLength());
function pulseStep(time, k) {
  const u = (time * .42) % wires.length, i = Math.floor(u), f = u - i;
  pulses.forEach((c, j) => { if (j !== i || k < .95) { c.style.opacity = 0; return; } const pt = wires[j].getPointAtLength(wireLens[j] * easeIO(f)); c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.style.opacity = Math.sin(f * Math.PI).toFixed(2); });
  lgNodes.forEach((n, j) => n.classList.toggle('is-hit', k >= .95 && ((j === (i + 1) % 4 && f > .85) || (j === i && f < .12))));
}
// a film plays only while its window is on screen
function playWhen(v, want) {
  if (!v || v.error) return;
  if (want && !reduced) { if (!v.getAttribute('src')) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); }
  else if (!v.paused) v.pause();
}
const meldFilm = $('#meldFilm');
// The Field Atlas from the MeldSDF case study: its renderer, with this page's own controls.
const FIELDS = [
  ['gyroid', 'Gyroid', [-1, 1]], ['diamond', 'Schwarz Diamond', [-.6, .6]], ['primitive', 'Schwarz Primitive', [-1.2, 1.2]],
  ['neovius', 'Neovius', [-2, 2]], ['iwp', 'I-WP', [-2, 2]], ['double', 'Double Gyroid', [-.5, 2]], ['menger', 'Menger sponge', null],
];
const atlas = (() => {
  const host = $('#atlas'), canvas = $('#atlasCanvas'), poster = $('#atlasPoster'), picker = $('#atlasPicker'), hint = $('#atlasHint'), cuts = $('#atlasCuts');
  const inputs = Object.fromEntries($$('[data-param]', host).map(i => [i.dataset.param, i]));
  const outs = { pitch: $('[data-range="pitch"] output'), wall: $('[data-range="wall"] output'), level: $('[data-range="level"] output'), depth: $('[data-range="depth"] output'), cut: $('#atlasCutOut') };
  const fmt = {
    pitch: v => `${v.toFixed(1)} mm`, wall: v => `${v.toFixed(1)} mm`, level: v => v.toFixed(2),
    depth: v => `${v} · ${(20 ** v).toLocaleString('en-US')} cells`, cut: v => (v ? `${v}%` : 'Whole'),
  };
  picker.innerHTML = FIELDS.map(([key, name], i) => `<button type="button" data-i="${i}" aria-pressed="${!i}"><img src="../meldsdf/media/atlas/${key}.webp" alt="" loading="lazy"><span class="mono">${name}</span></button>`).join('');
  const picks = $$('button', picker), chips = $$('button', cuts);
  let fi = 0, set, renderer = null, loading = null, failed = false;
  const base = () => ({ key: FIELDS[fi][0], pitch: 9, wall: 1.2, level: FIELDS[fi][0] === 'double' ? .95 : 0, depth: 2, cut: set ? set.cut : 0 });
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function show() {
    const menger = FIELDS[fi][0] === 'menger';
    if (!menger) [inputs.level.min, inputs.level.max] = FIELDS[fi][2];
    for (const [k, input] of Object.entries(inputs)) {
      if (k !== 'cut') input.parentElement.hidden = k === 'depth' ? !menger : menger;
      input.value = set[k]; outs[k].textContent = fmt[k](set[k]);
    }
    chips.forEach(c => c.setAttribute('aria-pressed', String(+c.dataset.cut === set.cut)));
    picks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === fi)));
    $('#atlasIndex').textContent = `0${fi + 1} / 0${FIELDS.length}`; $('#atlasName').textContent = FIELDS[fi][1];
  }
  function draw(resetView) {
    show();
    if (!renderer || failed) return;
    try { renderer.set({ ...set }, resetView); } catch { fail(); }
  }
  function fail() {
    failed = true; canvas.hidden = true; poster.hidden = false; host.classList.add('is-flat');
    hint.textContent = '3D is unavailable here. Showing the studio renders.';
  }
  function select(i) {
    fi = i; set = base(); poster.src = `../meldsdf/media/atlas/${FIELDS[fi][0]}.webp`;
    draw(true);
  }
  picker.addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(+b.dataset.i); });
  for (const [k, input] of Object.entries(inputs)) {
    input.addEventListener('input', () => { set[k] = input.valueAsNumber; draw(false); });
    input.addEventListener('change', () => input.blur());             // hand the arrow keys back to the talk
  }
  cuts.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { set.cut = +b.dataset.cut; draw(false); } });
  $('#atlasReset').addEventListener('click', () => { set = { ...base(), cut: 0 }; draw(true); });
  $('#atlasShuffle').addEventListener('click', () => {
    if (FIELDS[fi][0] === 'menger') set.depth = pick([1, 2, 3].filter(v => v !== set.depth));
    else {
      const [lo, hi] = FIELDS[fi][2], off = Math.round((hi - lo) * 3) / 20;
      set.pitch = pick([7, 7.5, 9, 10.5, 11, 12.5].filter(v => Math.abs(v - set.pitch) >= 1.5));
      set.wall = pick([.9, 1, 1.3, 1.5]);
      set.level = +(base().level + off * pick([-1, 0, 1])).toFixed(2);
    }
    set.cut = pick([0, 15, 30, 45].filter(v => Math.abs(v - set.cut) >= 10));
    draw(true);
  });
  set = base(); show();
  return {
    load() {
      if (loading) return; loading = true;
      import('../meldsdf/atlas-renderer.js').then(({ createAtlasRenderer }) => {
        canvas.hidden = false;
        // this stage is far larger than the case study's, so it renders more pixels
        renderer = createAtlasRenderer(canvas, fail, () => { host.classList.add('is-live'); hint.textContent = 'Drag to rotate'; }, { livePixels: 600, sharpPixels: 1100 });
        draw(true);
      }).catch(err => { console.warn('Field Atlas unavailable', err); fail(); });
    },
  };
})();

const rotoMedia = $('#rotoMedia'), rotoCount = $('#rotoCount');
let strokes = null, strokeT0 = 0, rotoLoading = false, rotoSeen = false;
function loadRoto() {
  if (rotoLoading) return; rotoLoading = true;
  fetch('../rotoboss/media/pencil-470.svg').then(r => r.text()).then(txt => {
    const svg = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement;
    if (svg.nodeName !== 'svg') throw new Error('not an svg');
    $$('script,foreignObject', svg).forEach(n => n.remove());
    svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    rotoMedia.appendChild(document.importNode(svg, true));
    const paths = $$('path', rotoMedia).map(p => { const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; return { p, len }; });
    strokes = { paths, done: 0 }; strokeT0 = performance.now();
  }).catch(() => { rotoMedia.innerHTML = `<img src="../rotoboss/media/pencil-470.webp" alt="Rotoboss pencil drawing">`; });
}
function strokeStep(now) {
  if (!strokes) return;
  const dur = 11000, hold = 3500, u = (now - strokeT0) % (dur + hold), n = strokes.paths.length;
  const f = clamp(u / dur) * n, upto = Math.floor(f);
  if (upto < strokes.done) { strokes.paths.forEach(s => { s.p.style.strokeDashoffset = s.len; }); strokes.done = 0; }
  for (let k = strokes.done; k < Math.min(upto, n); k++) strokes.paths[k].p.style.strokeDashoffset = 0;
  if (strokes.done !== Math.min(upto, n)) { strokes.done = Math.min(upto, n); rotoCount.textContent = strokes.done; }
  if (upto < n) strokes.paths[upto].p.style.strokeDashoffset = strokes.paths[upto].len * (1 - (f - upto));
}

const inkMedia = $('#inkMedia'), inkThumbs = $('#inkThumbs');
inkMedia.innerHTML = INK.map(s => s.video
  ? `<video class="layer" muted loop playsinline preload="none" poster="${s.img}" data-src="${s.video}" data-alt="${s.alt}" aria-label="Visualization Studio INK product demo"></video>`
  : `<img class="layer" src="${s.img}" alt="INK: ${s.cap}" loading="lazy">`).join('');
inkThumbs.innerHTML = INK.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.cap}"><img src="${s.img}" alt="" loading="lazy">${s.video ? '<i>▶</i>' : ''}</button>`).join('');
const inkLayers = $$('.layer', inkMedia), inkFilm = $('video', inkMedia); let inkI = -1;
function setInk(i) {
  inkI = i;
  inkLayers.forEach((e, k) => e.classList.toggle('is-on', k === i));
  $$('button', inkThumbs).forEach((b, k) => b.classList.toggle('is-on', k === i));
  $('#inkCap').textContent = INK[i].cap;
}
inkThumbs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { inkAuto = false; setInk(+b.dataset.i); } });
setInk(0);
// if the film cannot be read here, try the published copy; failing that, turn the stills
let inkAuto = false, inkAt = 0;
inkFilm.addEventListener('error', () => {
  if (inkFilm.getAttribute('src') !== inkFilm.dataset.alt) inkFilm.src = inkFilm.dataset.alt; else inkAuto = true;
});

/* ================= scroll engine ================= */
const sceneEls = $$('.scene');
const scenes = sceneEls.map((el, i) => {
  const hold = +el.dataset.hold; el.style.setProperty('--hold', hold); el.style.setProperty('--z', i + 1);
  return { el, i, id: el.id, hold, last: el.hasAttribute('data-last'), top: 0, t: -9, items: [], beats: (el.dataset.beats || '').split(',').filter(Boolean).map(Number) };
});
// expand data-seq into per-child ranges
$$('[data-seq]').forEach(p => {
  const [a, b, step] = p.dataset.seq.split(' ').map(Number);
  [...p.children].forEach((c, i) => { if (c.dataset.fx) c.dataset.at = `${(a + i * step).toFixed(3)} ${(b + i * step).toFixed(3)}`; });
});
scenes.forEach(s => {
  s.items = $$('[data-at]', s.el).map(el => {
    const [a, b] = el.dataset.at.split(' ').map(Number), fx = el.dataset.fx;
    return { el, a, b, k: -1, sheet: fx === 'sheet', linear: fx === 'sheet' || fx === 'draw' || fx === 'lines' || fx === 'quote' || fx === 'graph', counters: $$('[data-count]', el).map(c => ({ c, to: +c.dataset.count, v: -1 })) };
  });
});

// every reveal is finished by the stop it belongs to, so a key press never lands on a half-built slide
scenes.forEach(s => s.items.forEach(it => {
  const stop = s.beats.find(b => b > it.a + 1e-6);
  if (stop !== undefined && it.b > stop) { it.a -= it.b - stop; it.b = stop; }
}));

let vh = innerHeight, docH = 1, ys = scrollY, beats = [], beatI = 0;
const rail = $('#rail'), chapterEl = $('#hudChapter'), bar = $('#progressBar');
function measureAll() {
  vh = innerHeight;
  scenes.forEach(s => { s.top = s.el.offsetTop; });
  docH = document.documentElement.scrollHeight - vh;
  beats = scenes.flatMap(s => s.beats.map((b, k) => ({ y: Math.round(s.top + b * vh), scene: s, first: k === 0 })));
  if (rail.children.length !== beats.length) {
    rail.innerHTML = beats.map((b, i) => `<button type="button" class="${b.first ? 'is-first' : ''}" data-i="${i}" aria-label="Beat ${i + 1}: ${b.scene.el.dataset.chapter}"><i></i></button>`).join('');
  }
  split.size(); clientSwim.size(); toolSwim.size(); placeFlow();
  const yr = $$('.years span'); years = yr.map(e => e.offsetLeft + e.offsetWidth / 2);
}
let years = [];
rail.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { startTimer(); scrollToY(beats[+b.dataset.i].y); } });

/* animated scroll between beats */
let anim = null;
function scrollToY(y, ms) {
  const from = scrollY, dist = Math.abs(y - from);
  if (dist < 2) return;
  if (reduced) { scrollTo(0, y); return; }
  anim = { from, to: y, t0: performance.now(), ms: ms || clamp(700 + dist / vh * 620, 900, 2600) };
}
const cancelAnim = () => { anim = null; };
addEventListener('wheel', cancelAnim, { passive: true }); addEventListener('touchstart', cancelAnim, { passive: true });
function step(dir) {
  const y = anim ? anim.to : scrollY;
  let target = null;
  if (dir > 0) target = beats.find(b => b.y > y + 6); else target = [...beats].reverse().find(b => b.y < y - 6);
  if (target) scrollToY(target.y); else if (dir > 0) scrollToY(docH);
  document.body.classList.add('has-advanced'); startTimer();
}
function navKey(key, shift) {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(key)) step(shift && key === ' ' ? -1 : 1);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(key)) step(-1);
  else if (key === 'Home') scrollToY(0, 1600);
  else if (key === 'End') scrollToY(docH, 1600);
  else return false;
  return true;
}
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const inControl = e.target.closest && e.target.closest('button, a, input, canvas');
  if ((e.key === ' ' || e.key === 'Enter') && inControl) return;
  if (e.target.tagName === 'CANVAS') return;
  if (navKey(e.key, e.shiftKey)) e.preventDefault();
});
// A live page that is clicked takes the keyboard, and may have key handlers of its own. Take it straight back.
const reclaimKeys = () => { const a = document.activeElement; if (a && a.tagName === 'IFRAME') { a.blur(); focus(); } };
addEventListener('blur', () => { reclaimKeys(); setTimeout(reclaimKeys, 0); requestAnimationFrame(reclaimKeys); });
// a button pressed with the mouse hands the keyboard back, so Space and the arrows keep stepping the talk
addEventListener('click', e => { if (e.detail > 0) e.target.closest?.('button')?.blur(); });
$('#replay').addEventListener('click', () => { scrollToY(0, 2200); resetTimer(); });

/* talk timer */
const timerEl = $('#hudTimer'); let timer0 = 0, timerOn = false;
function startTimer() { if (timerOn) return; timerOn = true; timer0 = performance.now(); timerEl.classList.add('is-running'); }
function resetTimer() { timerOn = false; timerEl.classList.remove('is-running'); timerEl.textContent = '00:00'; }
timerEl.addEventListener('click', () => { if (timerOn) resetTimer(); else startTimer(); });

/* frame */
let chapter = '', lastSecond = -1, t0 = performance.now();
const S = Object.fromEntries(scenes.map(s => [s.id, s]));
function frame(now) { requestAnimationFrame(frame); update(now); }
function update(now, snap) {
  const time = (now - t0) / 1000;
  if (anim) { const k = clamp((now - anim.t0) / anim.ms); scrollTo(0, lerp(anim.from, anim.to, easeIO(k))); if (k >= 1) anim = null; }
  const y = scrollY;
  ys += (y - ys) * (reduced || snap ? 1 : .2); if (Math.abs(y - ys) < .1) ys = y;
  document.body.classList.toggle('is-scrolled', y > 2);
  bar.style.transform = `scaleX(${clamp(y / docH).toFixed(4)})`;
  if (timerOn) { const sec = Math.floor((now - timer0) / 1000); if (sec !== lastSecond) { lastSecond = sec; timerEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; } }

  let active = scenes[0];
  for (const s of scenes) {
    const t = (ys - s.top) / vh; s.t = t;
    if (t >= -.5) active = s;
    const live = t > -1.35 && t < s.hold + 1.35;
    if (!live && !s.live) continue;
    s.live = live;
    s.el.style.setProperty('--t', clamp(t, -1, s.hold + 1).toFixed(4));
    s.el.style.setProperty('--enter', clamp(t + 1).toFixed(4));
    s.el.style.setProperty('--cover', s.last ? 0 : clamp(t - s.hold).toFixed(4));
    for (const it of s.items) {
      let k = clamp((t - it.a) / (it.b - it.a)); if (!it.linear) k = easeOut(k);
      k = Math.round(k * 1000) / 1000;
      if (k !== it.k) { it.k = k; it.el.style.setProperty('--k', k); for (const c of it.counters) { const v = Math.round(c.to * k); if (v !== c.v) { c.v = v; c.c.textContent = v; } } }
    }
  }
  if (active.el.dataset.chapter !== chapter) { chapter = active.el.dataset.chapter; chapterEl.textContent = chapter; }
  // the HUD reads against whatever surface is under it: the scene, or a sheet that has risen over it
  let top = scenes[0]; for (const s of scenes) if (s.t >= -.05) top = s;
  let tone = top.el.dataset.tone;
  for (const it of top.items) if (it.sheet && it.k > .9) tone = it.el.dataset.tone;
  if (top.id === 'models' && modelStage.dataset.mode === 'wire' && top.t < 3.5) tone = 'paper';
  let toneL = tone, toneR = tone;
  // side panels only sit beside the work on wide screens; on a phone they drop below it
  if (innerWidth >= 820) for (const it of top.items) if (it.sheet && it.k > .9) { toneL = it.el.dataset.toneLeft || it.el.dataset.tone; toneR = it.el.dataset.toneRight || it.el.dataset.tone; }
  const hudOf = v => (v === 'ink' || v === 'g2' ? 'dark' : 'light');
  const hud = hudOf(tone), hudL = hudOf(toneL), hudR = hudOf(toneR), bd = document.body.dataset;
  if (bd.hud !== hud) bd.hud = hud;
  if (bd.hudL !== hudL) bd.hudL = hudL;
  if (bd.hudR !== hudR) bd.hudR = hudR;
  let bi = 0; for (let i = 0; i < beats.length; i++) if (beats[i].y <= y + vh * .25) bi = i;
  if (bi !== beatI || !rail.querySelector('.is-on')) { beatI = bi; [...rail.children].forEach((b, i) => b.classList.toggle('is-on', i === bi)); }

  // scene-specific motion, only while each one is on screen
  const on = s => s.t > -1 && s.t < s.hold + 1;
  if (on(S.split)) {
    split.frame(S.split.t, time);
    if (!decks.creative.active) {
      S.split.el.classList.add('is-live');
      for (const d of Object.values(decks)) { d.active = true; d.loadFrames(); d.go(d.i, false, d.sub); }
      decks.technical.next += 2200;                                  // the two sides change out of step
    }
    for (const d of Object.values(decks)) if (now > d.next) d.advance();
  } else if (decks.creative.active) {
    S.split.el.classList.remove('is-live');
    for (const d of Object.values(decks)) { d.active = false; d.go(d.i, false, d.sub); }
  }
  if (on(S.early)) {
    if (S.early.t < 1.1 && !reduced) typeplay(time);
    const m = smooth((S.early.t - .8) / .6), yx = lerp(years[0] || 0, years[1] || 0, m);
    $('#yearMark').style.setProperty('--yx', `${yx.toFixed(1)}px`);
    $$('.years span').forEach((e, i) => e.classList.toggle('is-on', m < .5 ? i === 0 : i === 1 || i === 2));
  }
  reelStep(now, on(S.studio) && S.studio.t < 1.3);
  if (on(S.studio) && S.studio.t > .7) clientSwim.frame(reduced ? 0 : time, S.studio.t * .12);
  if (on(S.nike) && S.nike.t < 1.4) colorStep(now);
  if (S.models.t > -2.4 && !modelLoading) loadShowcase();
  if (on(S.models)) {
    const t = S.models.t;
    setModel(t < .85 ? 0 : t < 2.0 ? 1 : 2, t < -.6);
    showcase?.setVisible(t > -.95 && t < 3.8);
    if (t > 3.3 && now > litAt && !reduced) { litAt = now + 420; tiles.forEach(e => e.classList.remove('is-lit')); for (let i = 0; i < 4; i++) tiles[Math.floor(Math.random() * tiles.length)].classList.add('is-lit'); }
  } else showcase?.setVisible(false);
  if (on(S.ai)) {
    const t = S.ai.t;
    if (!reduced && t < 1.5) pulseStep(time, parseFloat($('#loopgraph').style.getPropertyValue('--k')) || 0);
    if (t > .55 && t < 2.4) toolSwim.frame(reduced ? 0 : time, 0);
    if (t > 1) atlas.load();
    if (t > 2.6) loadRoto();
    playWhen(meldFilm, t > 1.85 && t < 3.4);
    const rotoOn = t > 4.1; if (rotoOn && !rotoSeen) strokeT0 = now; rotoSeen = rotoOn;
    if (rotoOn) strokeStep(now);
  } else playWhen(meldFilm, false);
  playWhen(inkFilm, on(S.ink) && S.ink.t > -.6 && inkI === 0);
  if (inkAuto && on(S.ink) && now > inkAt) { inkAt = now + 3600; setInk(inkI % (INK.length - 1) + 1); }
}

/* ================= boot ================= */
picker.addEventListener('click', e => { const b = e.target.closest('.pick'); if (!b) return; const s = scenes.find(x => x.id === 'models'); scrollToY(Math.round(s.top + s.beats[+b.dataset.i] * vh)); });
addEventListener('resize', measureAll);
measureAll();
setModelText(0);
requestAnimationFrame(frame);
if (location.search.includes('debug')) window.__bio = { snap(id, t) { const s = S[id]; scrollTo(0, s.top + t * vh); for (let i = 0; i < 3; i++) update(performance.now(), true); return scrollY; }, scenes, decks, tick(n = 3) { for (let i = 0; i < n; i++) update(performance.now(), true); } };
const ready = () => { measureAll(); document.body.classList.remove('is-loading'); document.body.classList.add('is-ready'); };
Promise.race([Promise.all([document.fonts ? document.fonts.ready : 0, new Promise(r => addEventListener('load', r, { once: true }))]), new Promise(r => setTimeout(r, 2600))]).then(() => setTimeout(ready, reduced ? 0 : 900));
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
