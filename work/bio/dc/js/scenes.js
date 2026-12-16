/* Dream City Studio — procedural scenes.
   Everything on the page is drawn by code, the way the film was: a cut-paper city,
   a pinwheel sun, paper waves, a starlit constellation and a stained-glass rose window. */
(function () {
  'use strict';
  var P = DC.PALETTE, INK = P.ink, PAPER = P.paper;

  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function f(n) { return (Math.round(n * 10) / 10).toString(); }
  function rect(x, y, w, h, fill, op, extra) {
    return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '"' + (op != null && op !== 1 ? ' opacity="' + op + '"' : '') + (extra || '') + '/>';
  }
  function circ(x, y, r, fill, op) {
    return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '"' + (op != null ? ' opacity="' + op + '"' : '') + '/>';
  }
  function wavePath(amp, periods, top) {
    var d = 'M0,' + top;
    for (var i = 0; i < periods; i++) d += (i ? ' t50,0 t50,0' : ' q25,' + (-amp) + ' 50,0 t50,0');
    return d + ' V100 H0Z';
  }
  function scallop(n, w, h, down) {
    var step = w / n, d = 'M0,' + (down ? 0 : h);
    for (var i = 0; i < n; i++) d += ' q' + f(step / 2) + ',' + f(down ? h * 1.15 : -h * 1.15) + ' ' + f(step) + ',0';
    return d + 'Z';
  }

  /* ================= hero: the paper city ================= */
  var BODY = [P.pink, P.orange, P.yellow, P.teal, P.cobalt, P.purple, PAPER, INK, P.green, P.lilac, '#FF3D6E', '#39C6D6'];
  var LEAF = [P.pink, P.orange, P.yellow, P.teal, P.green, P.cobalt, P.purple, '#B8E23A', '#FF3D6E', P.lilac];

  function building(r, sc, avoid) {
    var w = (26 + r() * 24) * sc, h = (56 + r() * r() * 190) * sc, k = Math.floor(r() * 5), s = '';
    var c = BODY[Math.floor(r() * BODY.length)]; if (c === avoid) c = INK;
    var c2 = LEAF[Math.floor(r() * LEAF.length)]; if (c2 === c) c2 = PAPER;
    var lightBody = c === P.yellow || c === PAPER || c === P.lilac || c === '#39C6D6';
    s += rect(-w / 2 + 5, -h + 5, w, h - 5, INK, 0.2) + rect(-w / 2, -h, w, h, c);
    if (k === 4) {
      for (var y = -h + 10; y < -8; y += 18) s += rect(-w / 2, y, w, 7, c2, 0.92);
    } else {
      var cols = Math.max(1, Math.floor((w - 8) / 11)), rows = Math.floor((h - 14) / 16), x0 = -(cols * 11 - 5) / 2;
      for (var i = 0; i < rows; i++) for (var j = 0; j < cols; j++) {
        if (r() < 0.2) continue;
        var wf = lightBody ? INK : (r() < 0.22 ? P.yellow : PAPER);
        var tw = r() < 0.16 ? ' class="tw" style="--sd:-' + f(r() * 3.2) + 's"' : '';
        s += rect(x0 + j * 11, -h + 9 + i * 16, 6, 9, wf, lightBody ? 0.8 : 0.95, tw);
      }
    }
    if (k === 0) s += rect(-1.5, -h - 22, 3, 22, INK) + circ(0, -h - 24, 4.5, c2);
    else if (k === 1) s += '<path d="M' + f(-w / 2) + ',' + f(-h) + ' A' + f(w / 2) + ',' + f(w / 2) + ' 0 0 1 ' + f(w / 2) + ',' + f(-h) + 'Z" fill="' + c2 + '"/>';
    else if (k === 2) s += '<path d="M' + f(-w / 2) + ',' + f(-h) + ' L0,' + f(-h - w * 0.95) + ' L' + f(w / 2) + ',' + f(-h) + 'Z" fill="' + c2 + '"/>';
    else if (k === 3) s += rect(-w * 0.3, -h - 13, w * 0.6, 13, c2) + rect(-w * 0.14, -h - 24, w * 0.28, 11, c);
    return s;
  }

  function tree(r, sc) {
    var th = (34 + r() * 62) * sc, R = (16 + r() * 17) * sc, k = Math.floor(r() * 4), s = '';
    var a = LEAF[Math.floor(r() * LEAF.length)], b = LEAF[Math.floor(r() * LEAF.length)], c = LEAF[Math.floor(r() * LEAF.length)];
    if (b === a) b = PAPER;
    s += rect(-2.5 * sc, -th, 5 * sc, th, INK);
    if (k === 0) {
      s += circ(4, -th + 3, R, INK, 0.2) + circ(0, -th, R, a) + circ(0, -th, R * 0.64, b) + circ(0, -th, R * 0.3, c);
    } else if (k === 1) {
      for (var j = 0; j < 3; j++) {
        var by = -th * 0.5 - j * R * 0.72, hw = R * (1 - j * 0.2), col = j === 1 ? b : a;
        s += '<path d="M' + f(-hw) + ',' + f(by) + ' L0,' + f(by - R * 1.15) + ' L' + f(hw) + ',' + f(by) + 'Z" fill="' + col + '"/>';
      }
    } else if (k === 2) {
      s += circ(4, -th + 3, R, INK, 0.2) + circ(0, -th, R, a) +
        '<path d="M0,' + f(-th - R) + ' A' + f(R) + ',' + f(R) + ' 0 0 1 0,' + f(-th + R) + 'Z" fill="' + INK + '" opacity=".16"/>' + circ(-R * 0.35, -th - R * 0.3, R * 0.16, PAPER, 0.7);
    } else {
      s += '<path d="M' + f(-R * 1.2) + ',' + f(-th) + ' A' + f(R * 1.2) + ',' + f(R * 1.2) + ' 0 0 1 ' + f(R * 1.2) + ',' + f(-th) + 'Z" fill="' + a + '"/>';
      for (var q = 1; q < 6; q++) {
        var an = Math.PI * q / 6;
        s += '<line x1="0" y1="' + f(-th) + '" x2="' + f(-Math.cos(an) * R * 1.05) + '" y2="' + f(-th - Math.sin(an) * R * 1.05) + '" stroke="' + b + '" stroke-width="' + f(2.6 * sc) + '" stroke-linecap="round"/>';
      }
    }
    return s;
  }

  function hillLayer(hills, seed, sc, delay) {
    var r = rng(seed), s = '';
    hills.forEach(function (h, hi) {
      var d = 'M' + (h.cx - h.rx) + ',' + h.base + ' A' + h.rx + ',' + h.ry + ' 0 0 1 ' + (h.cx + h.rx) + ',' + h.base + ' V1100 H' + (h.cx - h.rx) + 'Z';
      var hd = delay + hi * 0.07;
      s += '<g class="hillin" style="--d:' + f(hd) + 's">';
      s += '<path d="' + d + '" transform="translate(7 -6)" fill="' + INK + '" opacity=".16"/><path d="' + d + '" fill="' + h.c + '"/>';
      [0.74, 0.5].forEach(function (k) {
        s += '<path d="M' + f(h.cx - h.rx * k) + ',' + h.base + ' A' + f(h.rx * k) + ',' + f(h.ry * k) + ' 0 0 1 ' + f(h.cx + h.rx * k) + ',' + h.base + '" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="' + f(9 * sc) + '"/>';
      });
      var n = Math.round(h.rx / 33);
      for (var i = 0; i < n; i++) {
        var th = (26 + (128 * (i + 0.5 + (r() - 0.5) * 0.7)) / n) * Math.PI / 180;
        var x = h.cx + h.rx * Math.cos(th), y = h.base - h.ry * Math.sin(th) + 5;
        var isB = r() < 0.56, dl = hd + 0.55 + r() * 0.7;
        s += '<g transform="translate(' + f(x) + ' ' + f(y) + ')"><g class="rise" style="--d:' + f(dl) + 's">';
        if (isB) s += building(r, sc, h.c);
        else s += '<g class="sway" style="--sd:-' + f(r() * 4) + 's;--sp:' + f(3 + r() * 3) + 's">' + tree(r, sc) + '</g>';
        s += '</g></g>';
      }
      s += '</g>';
    });
    return s;
  }

  function cloud(x, y, sc, sd) {
    return '<line x1="' + x + '" y1="-80" x2="' + x + '" y2="' + (y - 20) + '" stroke="' + INK + '" stroke-width="1.5" opacity=".45"/>' +
      '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')"><g class="hang" style="--sd:-' + sd + 's">' +
      rect(-66, 16, 136, 14, '#DCD3BC', 1, ' rx="3"') + circ(-30, -2, 27, PAPER) + circ(4, -14, 37, PAPER) + circ(38, -2, 28, PAPER) + rect(-68, -4, 140, 24, PAPER, 1, ' rx="10"') +
      '</g></g>';
  }

  function sky() {
    var s = '';
    [[130, 0], [520, 0], [1060, 0], [1450, 0], [300, 0]].forEach(function (p) { s += '<line x1="' + p[0] + '" y1="-80" x2="' + p[0] + '" y2="900" stroke="' + INK + '" stroke-width="1" opacity=".1"/>'; });
    // the sun
    s += '<g transform="translate(250 430)"><g class="rise" style="--d:.5s"><g class="spin">';
    for (var i = 0; i < 16; i++) s += '<path transform="rotate(' + (i * 22.5) + ')" d="M-17,-84 L0,' + (i % 2 ? -150 : -128) + ' L17,-84Z" fill="' + (i % 2 ? P.orange : '#FF9A3D') + '"/>';
    s += '</g>' + circ(5, 5, 78, INK, 0.18) + circ(0, 0, 78, P.yellow) + '<g class="spin back"><path fill="none" stroke="' + P.orange + '" stroke-width="6" stroke-linecap="round" d="';
    for (var t = 0; t <= 60; t++) { var a = t / 60 * Math.PI * 5.4, rr = 6 + t * 0.78; s += (t ? 'L' : 'M') + f(Math.cos(a) * rr) + ',' + f(Math.sin(a) * rr); }
    s += '"/></g></g></g>';
    s += cloud(560, 470, 1, 1) + cloud(1120, 440, 1.25, 3) + cloud(1440, 520, 0.9, 5) + cloud(40, 500, 0.8, 2);
    for (var b = 0; b < 3; b++) s += '<g transform="translate(0 ' + (360 + b * 40) + ')"><g class="bird" style="--sd:-' + (b * 9) + 's"><path d="M0,0 L26,8 L4,14Z" fill="' + PAPER + '"/><path d="M4,14 L26,8 L15,21Z" fill="' + P.orange + '"/></g></g>';
    return s;
  }

  function svgLayer(depth, inner) {
    return '<svg class="par" data-depth="' + depth + '" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">' + inner + '</svg>';
  }

  function buildHero(el) {
    if (!el) return;
    var far = [
      { cx: 150, base: 800, rx: 330, ry: 250, c: P.pink }, { cx: 590, base: 800, rx: 360, ry: 290, c: P.green },
      { cx: 1030, base: 800, rx: 350, ry: 300, c: P.purple }, { cx: 1470, base: 800, rx: 340, ry: 330, c: P.night }
    ];
    var mid = [
      { cx: -10, base: 850, rx: 300, ry: 190, c: P.yellow }, { cx: 380, base: 850, rx: 320, ry: 215, c: P.orange },
      { cx: 800, base: 850, rx: 300, ry: 185, c: '#12807F' }, { cx: 1210, base: 850, rx: 330, ry: 225, c: '#8A4BE8' },
      { cx: 1610, base: 850, rx: 300, ry: 200, c: P.pink }
    ];
    var near = [
      { cx: 200, base: 900, rx: 340, ry: 130, c: '#FF8A3D' }, { cx: 780, base: 900, rx: 320, ry: 118, c: P.green },
      { cx: 1330, base: 900, rx: 360, ry: 136, c: '#F0428C' }, { cx: 1720, base: 900, rx: 240, ry: 120, c: '#B8E23A' }
    ];
    var html = svgLayer(8, sky()) + svgLayer(18, hillLayer(far, 11, 0.82, 0.1)) + svgLayer(30, hillLayer(mid, 23, 1, 0.22)) + svgLayer(46, hillLayer(near, 37, 1.16, 0.34));
    var cols = ['#35C2B9', '#2A6FD6', '#2648C4', '#1E9F9A'];
    html += '<div class="waves par" data-depth="62">';
    cols.forEach(function (c, i) {
      html += '<svg viewBox="0 0 2500 100" preserveAspectRatio="none"><path d="' + wavePath(16, 25, 22) + '" transform="translate(0 -7)" fill="' + INK + '" opacity=".16"/><path d="' + wavePath(16, 25, 22) + '" fill="' + c + '"/></svg>';
    });
    html += '</div>';
    el.innerHTML = html;
  }

  /* ---------- cut-paper words ---------- */
  function buildWord(el, text, opts) {
    if (!el) return;
    opts = opts || {};
    var r = rng(opts.seed || 5), n = 0, html = '';
    text.split(' ').forEach(function (word) {
      var lay = DC.layout(word);
      html += '<svg viewBox="0 0 ' + lay.width + ' 100" aria-hidden="true">';
      lay.glyphs.forEach(function (g) {
        var col = DC.MULTI[n % DC.MULTI.length], rot = f((r() - 0.5) * 34);
        html += '<g transform="translate(' + g.x + ' 0)"><g class="hl" style="--i:' + n + ';--r:' + rot + 'deg;--c:' + col + '"><g class="hl-f"><g class="hl-j">' +
          '<path d="' + g.d + '" transform="translate(4 5)" fill="' + INK + '" opacity=".22"/>' +
          '<path class="face" d="' + g.d + '" fill="' + (opts.multi ? col : PAPER) + '"/></g></g></g></g>';
        n++;
      });
      html += '</svg>';
    });
    el.innerHTML = html;
    el.querySelectorAll('.hl').forEach(function (l) {
      l.addEventListener('pointerenter', function () { l.classList.remove('hop'); void l.getBoundingClientRect(); l.classList.add('hop'); });
    });
  }

  function buildPinwheel(el) {
    if (!el) return;
    var s = '';
    for (var k = 0; k < 6; k++) s += '<path transform="rotate(' + (k * 60 + 12) + ')" d="M-20,-52 L-62,-196 L60,-196 L20,-52Z" fill="#FFD83A"/>';
    el.innerHTML = s + '<circle r="56" fill="none" stroke="#FFD83A" stroke-width="20"/>';
  }

  function buildEdges() {
    document.querySelectorAll('[data-scallop]').forEach(function (p) { p.setAttribute('d', scallop(40, 1600, 34, false)); });
    var le = document.getElementById('loaderEdge'); if (le) le.setAttribute('d', scallop(40, 1600, 34, true));
    document.querySelectorAll('.band').forEach(function (b) {
      var track = b.querySelector('.track'), clip = document.createElement('div');
      clip.className = 'clip'; b.insertBefore(clip, track); clip.appendChild(track);
      b.insertAdjacentHTML('afterbegin', '<svg class="wavetop" viewBox="0 0 2500 100" preserveAspectRatio="none"><path d="' + wavePath(60, 25, 62) + '"/></svg>');
    });
  }

  /* ================= stained-glass rose window ================= */
  var GLASS = ['#FF5C9E', '#FF7733', '#FFC72E', '#B8E23A', '#17B2A4', '#2A4BE6', '#6B3BD6', '#FF3D6E', '#39C6D6', '#F6A5FF'];
  var LEAD = '#170B40';
  function sector(r0, r1, a0, a1) {
    function p(r, a) { return f(r * Math.cos(a)) + ',' + f(r * Math.sin(a)); }
    return 'M' + p(r1, a0) + ' A' + r1 + ',' + r1 + ' 0 0 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ',' + r0 + ' 0 0 0 ' + p(r0, a0) + 'Z';
  }
  function buildRose(el) {
    if (!el) return;
    var r = rng(88), TAU = Math.PI * 2, open = '<svg viewBox="-500 -500 1000 1000" class="';
    // outer frame with medallions
    var c = open + 'ring-c">' + '<circle r="494" fill="#2B1B7C" stroke="' + LEAD + '" stroke-width="10"/><circle r="352" fill="' + LEAD + '"/>';
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * TAU, x = Math.cos(a) * 422, y = Math.sin(a) * 422;
      c += '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(a * 180 / Math.PI) + ')"><circle r="60" fill="' + LEAD + '"/>';
      for (var k = 0; k < 6; k++) c += '<path class="' + (r() < 0.3 ? 'cell' : '') + '" style="--sd:-' + f(r() * 5) + 's" d="' + sector(12, 50, k / 6 * TAU + 0.05, (k + 1) / 6 * TAU - 0.05) + '" fill="' + GLASS[(k * 3 + i % 3 * 2 + 3) % GLASS.length] + '"/>';
      c += '<circle r="9" fill="' + P.yellow + '"/></g>';
      var a2 = (i + 0.5) / 12 * TAU;
      c += '<circle cx="' + f(Math.cos(a2) * 428) + '" cy="' + f(Math.sin(a2) * 428) + '" r="24" fill="' + LEAD + '"/><circle class="cell" style="--sd:-' + f(r() * 5) + 's" cx="' + f(Math.cos(a2) * 428) + '" cy="' + f(Math.sin(a2) * 428) + '" r="16" fill="#FFB24A"/>';
    }
    c += '</svg>';
    // middle glass, three bands with petal symmetry
    var b = open + 'ring-b">', bands = [[152, 214, 24], [220, 282, 36], [288, 344, 48]];
    bands.forEach(function (bd, bi) {
      var pat = []; for (var q = 0; q < 6; q++) pat.push(Math.floor(r() * GLASS.length));
      for (var j = 0; j < bd[2]; j++) {
        var m = j % 6, mm = m < 3 ? m : 5 - m, col = GLASS[(pat[mm] + bi * 2) % GLASS.length], gap = 3.2 / bd[0];
        b += '<path class="' + (r() < 0.22 ? 'cell' : '') + '" style="--sd:-' + f(r() * 5) + 's" d="' + sector(bd[0], bd[1], j / bd[2] * TAU + gap, (j + 1) / bd[2] * TAU - gap) + '" fill="' + col + '"/>';
      }
    });
    b += '</svg>';
    // inner petals
    var a3 = open + 'ring-a">';
    for (var n = 0; n < 12; n++) a3 += '<path d="' + sector(110, 146, n / 12 * TAU + 0.03, (n + 1) / 12 * TAU - 0.03) + '" fill="' + (n % 2 ? '#FF3D6E' : P.yellow) + '"/>';
    a3 += '</svg>';
    // the heart: night sky and the mark
    var h = open + 'heart"><circle r="104" fill="' + P.night + '" stroke="' + LEAD + '" stroke-width="6"/>';
    for (var st = 0; st < 26; st++) { var sa = r() * TAU, sr = Math.sqrt(r()) * 96; h += circ(Math.cos(sa) * sr, Math.sin(sa) * sr, 0.8 + r() * 1.4, '#fff', f(0.3 + r() * 0.6)); }
    h += '<g transform="translate(-66 -68) scale(.68)">' + DC.markInner({ variant: 'dark', shadow: false }) + '</g></svg>';
    el.innerHTML = c + b + a3 + h + '<div class="glow"></div>';
    el.addEventListener('pointermove', function (e) {
      var bb = el.getBoundingClientRect();
      el.style.setProperty('--gx', ((e.clientX - bb.left) / bb.width * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', ((e.clientY - bb.top) / bb.height * 100).toFixed(1) + '%');
    });
  }

  /* ================= starlight: canvas sky + constellation ================= */
  function buildSky(canvas) {
    if (!canvas) return { progress: 0 };
    var ctx = canvas.getContext('2d'), W = 0, H = 0, dpr = 1, stars = [], api = { progress: 0, mx: 0, my: 0 }, r = rng(404), visible = false, shoot = null;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the mark, as a constellation (200-box coordinates)
    var pts = [[30, 178], [30, 22], [74, 22], [74, 178]], segs = [[0, 1], [1, 2], [2, 3], [3, 0]], i, a;
    var o0 = pts.length; for (i = 0; i <= 5; i++) { a = (-90 + i * 36) * Math.PI / 180; pts.push([74 + 78 * Math.cos(a), 100 + 78 * Math.sin(a)]); if (i) segs.push([o0 + i - 1, o0 + i]); }
    var o1 = pts.length; for (i = 0; i <= 3; i++) { a = (-90 + i * 60) * Math.PI / 180; pts.push([74 + 40 * Math.cos(a), 100 + 40 * Math.sin(a)]); if (i) segs.push([o1 + i - 1, o1 + i]); }
    pts.push([164, 26]); var star = pts.length - 1;
    var total = 0, lens = segs.map(function (s) { var l = Math.hypot(pts[s[0]][0] - pts[s[1]][0], pts[s[0]][1] - pts[s[1]][1]); total += l; return l; });

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      stars = []; var n = Math.round(W * H / 5200);
      for (var k = 0; k < n; k++) stars.push({ x: r(), y: r() * 0.92, z: 0.2 + r() * 0.8, p: r() * 6.28, s: 0.5 + r() * 2.4, c: r() < 0.12 ? '#FF9BD0' : (r() < 0.14 ? '#9FE8FF' : '#FFF6DC') });
    }
    function glint(x, y, rad, alpha) {
      ctx.globalAlpha = alpha; ctx.beginPath();
      ctx.moveTo(x, y - rad); ctx.quadraticCurveTo(x + rad * 0.12, y - rad * 0.12, x + rad, y); ctx.quadraticCurveTo(x + rad * 0.12, y + rad * 0.12, x, y + rad);
      ctx.quadraticCurveTo(x - rad * 0.12, y + rad * 0.12, x - rad, y); ctx.quadraticCurveTo(x - rad * 0.12, y - rad * 0.12, x, y - rad); ctx.fill();
    }
    function frame(t) {
      if (visible) requestAnimationFrame(frame);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var T = t / 1000;
      for (var k = 0; k < stars.length; k++) {
        var s = stars[k], tw = 0.55 + 0.45 * Math.sin(T * (0.6 + s.z * 1.6) + s.p);
        var x = s.x * W + api.mx * s.z * 26, y = s.y * H + api.my * s.z * 16;
        ctx.fillStyle = s.c;
        if (s.s > 2.3) glint(x, y, s.s * 3.2 * tw, 0.9); else { ctx.globalAlpha = tw * (0.35 + s.z * 0.6); ctx.beginPath(); ctx.arc(x, y, s.s * 0.62, 0, 6.28); ctx.fill(); }
      }
      // shooting star
      if (!shoot && !reduced && Math.random() < 0.004) shoot = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.3, t: 0 };
      if (shoot) {
        shoot.t += 0.022; var sx = shoot.x + shoot.t * 520, sy = shoot.y + shoot.t * 190, g = ctx.createLinearGradient(sx, sy, sx - 150, sy - 55);
        g.addColorStop(0, 'rgba(255,255,255,' + (1 - shoot.t) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 150, sy - 55); ctx.stroke();
        if (shoot.t >= 1) shoot = null;
      }
      // constellation
      if (W >= 900) {
        var S = Math.min(W * 0.3, H * 0.48) / 200, ox = W * 0.79 - 100 * S + api.mx * 18, oy = H * 0.44 - 100 * S + api.my * 12;
        var X = function (p) { return ox + p[0] * S; }, Y = function (p) { return oy + p[1] * S; };
        var left = api.progress * total;
        ctx.globalAlpha = 0.9; ctx.strokeStyle = '#F6EEDC'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.shadowColor = '#B48CFF'; ctx.shadowBlur = 14;
        var lit = {};
        for (var q = 0; q < segs.length && left > 0; q++) {
          var A = pts[segs[q][0]], B = pts[segs[q][1]], kf = Math.min(1, left / lens[q]);
          ctx.beginPath(); ctx.moveTo(X(A), Y(A)); ctx.lineTo(X(A) + (X(B) - X(A)) * kf, Y(A) + (Y(B) - Y(A)) * kf); ctx.stroke();
          lit[segs[q][0]] = 1; if (kf >= 1) lit[segs[q][1]] = 1; left -= lens[q];
        }
        ctx.fillStyle = '#FFF6DC';
        for (var v = 0; v < pts.length; v++) {
          var on = lit[v] || (v === star && api.progress > 0.96), pulse = 0.75 + 0.25 * Math.sin(T * 2 + v);
          if (v === star) { if (on) { ctx.fillStyle = '#FFC72E'; glint(X(pts[v]), Y(pts[v]), 26 * S * pulse + 6, 1); ctx.fillStyle = '#FFF6DC'; } continue; }
          ctx.globalAlpha = on ? 1 : 0.35; ctx.beginPath(); ctx.arc(X(pts[v]), Y(pts[v]), on ? 4.2 * pulse : 2, 0, 6.28); ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.globalAlpha = Math.max(0, (api.progress - 0.8) * 5); ctx.font = '800 11px "Bricolage Grotesque", Arial, sans-serif';
        if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '3px';
        ctx.fillText('FIG. 4G — THERE', ox + 96 * S, oy + 214 * S);
      }
      ctx.globalAlpha = 1;
    }
    size(); window.addEventListener('resize', size);
    new IntersectionObserver(function (es) {
      var was = visible; visible = es[0].isIntersecting;
      if (visible && !was) requestAnimationFrame(frame);
    }).observe(canvas);
    return api;
  }

  window.DCScenes = { buildHero: buildHero, buildWord: buildWord, buildPinwheel: buildPinwheel, buildEdges: buildEdges, buildRose: buildRose, buildSky: buildSky };
})();
