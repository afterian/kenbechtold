/* Dream City Studio — page choreography: preloader, running header, reveals,
   parallax, the pinned work reel and the drop that follows the cursor. */
(function () {
  'use strict';
  var S = window.DCScenes, P = DC.PALETTE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- build ---------- */
  $('#loaderMark').innerHTML = DC.markSVG({ variant: 'light' });
  $('#runMark').innerHTML = DC.markSVG({ variant: 'flat' });
  S.buildHero($('#heroScene'));
  S.buildWord($('#heroWord'), 'DREAM CITY STUDIO', { seed: 7 });
  (function () {   // STUDIO sits on its own line, under the big DREAM CITY
    var w = $$('#heroWord svg'), brk = document.createElement('i');
    brk.className = 'brk'; w[2].classList.add('sub'); w[2].parentNode.insertBefore(brk, w[2]);
  })();
  S.buildPinwheel($('#pinwheel'));
  S.buildEdges();
  S.buildRose($('#rose'));
  var sky = S.buildSky($('#sky'));

  // footer wordmark, one multi-colour line
  (function () {
    var el = $('#footWord'), tmp = document.createElement('div');
    S.buildWord(tmp, 'DREAM CITY', { seed: 3, multi: true });
    var lay = DC.layout('DREAM CITY'), svgs = $$('svg', tmp), x2 = lay.glyphs[5].x;
    el.innerHTML = '<svg viewBox="0 0 ' + lay.width + ' 108"><g>' + svgs[0].innerHTML + '</g><g transform="translate(' + x2 + ' 0)">' + svgs[1].innerHTML + '</g></svg>';
    $$('.hl', el).forEach(function (l) { l.addEventListener('pointerenter', function () { l.classList.remove('hop'); void l.getBoundingClientRect(); l.classList.add('hop'); }); });
  })();

  // the work reel: stills and loops cut from the MotionDesign film
  var WORK = [['ink', 'a'], ['ribbon', 'b'], ['halftone', 'c'], ['felt', 'd'], ['type', 'e'], ['light', 'f'], ['paper', 'g'], ['glass', 'h']];
  var TAPES = ['rgba(255,199,46,.85)', 'rgba(255,92,158,.75)', 'rgba(23,178,164,.75)', 'rgba(107,59,214,.6)'];
  var reel = $('#reel');
  reel.innerHTML = WORK.map(function (w, i) {
    var n = '0' + (i + 1);
    return '<a class="card" href="#" data-cursor="play" style="--rot:' + ((i % 2 ? 1 : -1) * (0.8 + (i * 37 % 10) / 10)).toFixed(2) + 'deg;--tape:' + TAPES[i % 4] + ';--trot:' + ((i * 53 % 9) - 4) + 'deg">' +
      '<div class="card-in"><div class="card-media"><img src="../media/dc/s' + n + '.jpg" alt="Still from Almost There, shot ' + (i + 1) + '" loading="lazy">' +
      '<video muted loop playsinline preload="none" data-src="../media/dc/s' + n + '.mp4"></video></div>' +
      '<div class="card-meta"><span class="fig">fig. 3' + w[1] + ' — ' + w[0] + '</span><span class="serif">(in which everything is ' + w[0] + ')</span></div></div></a>';
  }).join('');
  $$('.card', reel).forEach(function (card) {
    var v = $('video', card), inner = $('.card-in', card);
    card.addEventListener('click', function (e) { e.preventDefault(); });
    card.addEventListener('pointerenter', function () {
      if (!v.src) v.src = v.dataset.src;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    v.addEventListener('playing', function () { card.classList.add('playing'); });
    card.addEventListener('pointerleave', function () { v.pause(); card.classList.remove('playing'); inner.style.transform = ''; });
    if (fine && !reduced) card.addEventListener('pointermove', function (e) {
      var b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      inner.style.transform = 'rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 9).toFixed(2) + 'deg) translateZ(14px)';
    });
  });

  /* ---------- words ---------- */
  $$('[data-words]').forEach(function (el) {
    var n = 0, out = '';
    Array.prototype.forEach.call(el.childNodes, function (node) {
      var em = node.nodeType === 1 && node.tagName === 'EM';
      (node.textContent || '').split(/\s+/).forEach(function (w) {
        if (!w) return;
        out += '<span class="w"><span style="--i:' + (n++) + '">' + (em ? '<em>' + w + '</em>' : w) + '</span></span> ';
      });
    });
    el.innerHTML = out;
  });

  /* ---------- reveals ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal],[data-words],.print,.glass,.foot-word').forEach(function (el) { io.observe(el); });
  $$('.crafts li').forEach(function (li, i) { li.style.setProperty('--rd', (i * 0.07) + 's'); });

  /* ---------- preloader ---------- */
  var loader = $('#loader');
  function ready() { document.body.classList.remove('is-loading'); document.body.classList.add('is-ready'); loader.classList.add('out'); setTimeout(function () { loader.remove(); }, 1300); }
  if (reduced) ready();
  else {
    setTimeout(function () { loader.classList.add('s1'); }, 120);
    setTimeout(function () { loader.classList.add('s2'); }, 1250);
    setTimeout(ready, 2350);
  }

  /* ---------- running header ---------- */
  var run = $('#run'), chapEl = $('#runChapter'), chapWrap = chapEl.parentNode, pageEl = $('#runPage');
  var sections = $$('main > section'), current = -1, lastY = 0, peek = 0;
  function setChapter(i) {
    if (i === current) return; current = i;
    var s = sections[i];
    run.dataset.tone = s.dataset.tone; peek = performance.now() + 2400;
    chapWrap.classList.add('swap');
    setTimeout(function () { chapEl.textContent = '— ' + s.dataset.chapter; pageEl.textContent = i + 1; chapWrap.classList.remove('swap'); }, 300);
  }

  /* ---------- scroll + pointer driven motion ---------- */
  var layers = $$('#heroScene .par').map(function (el) { return { el: el, d: +el.dataset.depth }; });
  var pin = $('.print'), pinInner = $('.print-pin'), bar = $('#reelBar'), idx = $('#reelIdx');
  var pinwheel = $('#pinwheel'), ghost = $('#ghost span'), typeSec = $('.type'), lightSec = $('.light');
  var travel = 0, pinned = false, reelX = 0, vw = innerWidth, vh = innerHeight;
  var mx = 0, my = 0, tx = 0, ty = 0, px = -100, py = -100, dx = -100, dy = -100;
  var drop = $('#drop'), dropLabel = $('span', drop);

  function measure() {
    vw = innerWidth; vh = innerHeight; pinned = vw > 760;
    if (pinned) { travel = Math.max(0, reel.scrollWidth - vw); pin.style.height = (vh + travel) + 'px'; }
    else { travel = 0; pin.style.height = ''; reel.style.transform = ''; }
  }
  measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  window.addEventListener('pointermove', function (e) {
    tx = e.clientX / vw * 2 - 1; ty = e.clientY / vh * 2 - 1; px = e.clientX; py = e.clientY;
    if (fine) drop.classList.add('on');
  }, { passive: true });
  document.addEventListener('pointerover', function (e) {
    var t = e.target.closest && e.target.closest('[data-cursor],a');
    drop.classList.remove('big', 'link');
    if (!t) return;
    if (t.dataset.cursor) { dropLabel.textContent = t.dataset.cursor; drop.classList.add('big'); } else drop.classList.add('link');
  });

  var t0 = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    var y = window.scrollY, T = (now - t0) / 1000;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    dx += (px - dx) * 0.2; dy += (py - dy) * 0.2;
    drop.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';

    // chapter
    var c = 0; for (var i = 0; i < sections.length; i++) if (sections[i].getBoundingClientRect().top <= 70) c = i;
    setChapter(c);
    // the header ducks away while reading down, returns on the way up and at each new chapter
    if (y > lastY + 2 && y > 240 && now > peek) run.classList.add('hide');
    else if (y < lastY - 2 || y <= 240 || now < peek) run.classList.remove('hide');
    lastY = y;

    // hero parallax (far layers trail the scroll, near layers lead the pointer)
    if (y < vh * 1.2 && !reduced) {
      for (var k = 0; k < layers.length; k++) {
        var L = layers[k];
        L.el.style.transform = 'translate3d(' + (-mx * L.d * 0.5).toFixed(2) + 'px,' + (-my * L.d * 0.22 + y * (0.42 - L.d * 0.0062)).toFixed(2) + 'px,0)';
      }
    }
    // type chapter
    var tr = typeSec.getBoundingClientRect();
    if (tr.top < vh && tr.bottom > 0 && !reduced) {
      var tp = (vh - tr.top) / (vh + tr.height);
      pinwheel.style.transform = 'rotate(' + (y * 0.09 + T * 5).toFixed(2) + 'deg)';
      ghost.style.transform = 'translate3d(' + (18 - tp * 70).toFixed(2) + 'vw,0,0)';
    }
    // pinned reel
    if (pinned && travel > 0) {
      var p = clamp(-pin.getBoundingClientRect().top / travel, 0, 1), target = -p * travel;
      reelX += (target - reelX) * (reduced ? 1 : 0.12);
      reel.style.transform = 'translate3d(' + reelX.toFixed(1) + 'px,0,0) skewX(' + clamp((target - reelX) * 0.012, -5, 5).toFixed(2) + 'deg)';
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      idx.textContent = Math.round(p * (WORK.length - 1)) + 1;
    }
    // constellation draws itself as the light chapter scrolls by
    var lr = lightSec.getBoundingClientRect();
    if (lr.top < vh && lr.bottom > 0) { sky.progress = clamp((vh * 0.75 - lr.top) / (lr.height * 0.55), 0, 1); sky.mx = mx; sky.my = my; }
  }
  requestAnimationFrame(tick);
})();
