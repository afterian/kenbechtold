/* Dream City Studio — brand kit (colour edition).
   One source for the palette, the mark, the cut-paper alphabet and the lockups.
   Works in the browser (window.DC) and in Node (require) so logo/build.cjs can
   regenerate the static SVG files from the same geometry. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DC = factory();
})(this, function () {
  'use strict';

  /* Palette — lifted from the MotionDesign film's paper, type, light and glass shots. */
  var P = {
    ink: '#24143F',      // plum ink: type, trunks, the tower
    paper: '#F6EEDC',    // warm cut paper
    pink: '#FF5C9E',
    orange: '#FF7733',
    yellow: '#FFC72E',
    teal: '#17B2A4',
    green: '#2FA35A',
    cobalt: '#2A4BE6',   // the drop
    purple: '#6B3BD6',
    lilac: '#C9A2F2',
    night: '#1A1160'
  };

  /* ---------- the mark ----------
     A capital D built from two things: a paper tower (City) for the stem and a
     rising sun of nested paper arcs (Dream) for the bowl. Lay it on its back and
     it is a sunrise over a skyline. Drawn in a 200 x 200 box. */
  var CX = 74, CY = 100, RADII = [78, 60, 42, 24];
  var TOWER = { x: 30, y: 22, w: 44, h: 156 };
  var STAR = 'M160,12 Q162,28 178,30 Q162,32 160,48 Q158,32 142,30 Q158,28 160,12Z';

  function half(r) { return 'M' + CX + ',' + (CY - r) + ' A' + r + ',' + r + ' 0 0 1 ' + CX + ',' + (CY + r) + 'Z'; }
  function halfRing(r1, r0) {
    return 'M' + CX + ',' + (CY - r1) + ' A' + r1 + ',' + r1 + ' 0 0 1 ' + CX + ',' + (CY + r1) +
      ' V' + (CY + r0) + ' A' + r0 + ',' + r0 + ' 0 0 0 ' + CX + ',' + (CY - r0) + 'Z';
  }
  function windows() {
    var out = [];
    for (var r = 0; r < 6; r++) for (var c = 0; c < 2; c++) out.push({ x: 38 + c * 18, y: 34 + r * 24, i: r * 2 + c });
    return out;
  }

  /* variant: 'light' (for paper and bright grounds), 'dark' (for night grounds),
     'flat' (no paper shadows, small sizes), 'mono' (one colour). */
  function markInner(opts) {
    opts = opts || {};
    var v = opts.variant || 'light', s = '';
    if (v === 'mono') {
      var col = opts.color || P.ink;
      var d = 'M30,22 H74 V178 H30Z';
      windows().forEach(function (w) { d += ' M' + w.x + ',' + w.y + ' v12 h10 v-12Z'; });
      s += '<path class="dc-tower" fill-rule="evenodd" fill="' + col + '" d="' + d + '"/>';
      s += '<path class="dc-band dc-b0" fill="' + col + '" d="' + halfRing(78, 65) + '"/>';
      s += '<path class="dc-band dc-b1" fill="' + col + '" d="' + halfRing(54, 41) + '"/>';
      s += '<path class="dc-band dc-b2" fill="' + col + '" d="' + half(28) + '"/>';
      s += '<path class="dc-star" fill="' + col + '" d="' + STAR + '"/>';
      return s;
    }
    var dark = v === 'dark', shadow = v !== 'flat' && opts.shadow !== false;
    var bands = [P.pink, P.orange, P.yellow, P.teal];
    RADII.forEach(function (r, i) {
      s += '<g class="dc-band dc-b' + i + '">';
      if (shadow && i > 0) s += '<path d="' + half(r) + '" transform="translate(2.6 2.2)" fill="' + P.ink + '" opacity=".22"/>';
      s += '<path d="' + half(r) + '" fill="' + bands[i] + '"/></g>';
    });
    s += '<g class="dc-tower">';
    if (shadow) s += '<rect x="' + (TOWER.x + 4) + '" y="' + (TOWER.y + 3) + '" width="' + TOWER.w + '" height="' + (TOWER.h - 3) + '" rx="2" fill="' + P.ink + '" opacity=".24"/>';
    s += '<rect x="' + TOWER.x + '" y="' + TOWER.y + '" width="' + TOWER.w + '" height="' + TOWER.h + '" rx="2" fill="' + (dark ? P.paper : P.ink) + '"/>';
    windows().forEach(function (w) {
      var fill = dark ? P.ink : P.yellow, op = 1;
      if (w.i === 3) fill = P.pink;
      if (w.i === 6 || w.i === 9) op = dark ? 0.22 : 0.28;
      if (w.i === 10) fill = dark ? P.cobalt : P.teal;
      s += '<rect class="dc-win" x="' + w.x + '" y="' + w.y + '" width="10" height="12" rx="1" fill="' + fill + '" opacity="' + op + '"/>';
    });
    s += '</g>';
    s += '<path class="dc-star" d="' + STAR + '" fill="' + (opts.star || (dark ? P.paper : P.cobalt)) + '"/>';
    return s;
  }

  function markSVG(opts) {
    opts = opts || {};
    var size = opts.size || 200;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="' + size + '" height="' + size +
      '" role="img" aria-label="Dream City Studio mark"' + (opts.cls ? ' class="' + opts.cls + '"' : '') + '>' + markInner(opts) + '</svg>';
  }

  /* ---------- the cut-paper alphabet ----------
     Nine letters, scissor-cut from circles, bars and wedges. Cap height 100. */
  var L = {
    D: { w: 84, d: 'M0,0 H34 A50,50 0 0 1 34,100 H0Z M30,30 V70 H34 A20,20 0 0 0 34,30Z' },
    R: { w: 86, d: 'M0,0 H48 A31,31 0 0 1 48,62 H30 V100 H0Z M30,24 V38 H46 A7,7 0 0 0 46,24Z M28,54 H58 L86,100 H54Z' },
    E: { w: 66, d: 'M0,0 H66 V26 H30 V37 H58 V63 H30 V74 H66 V100 H0Z' },
    A: { w: 96, d: 'M33,0 H63 L96,100 H64 L58.5,82 H37.5 L32,100 H0Z M48,34 L42,58 H54Z' },
    M: { w: 112, d: 'M0,0 H31 L56,50 L81,0 H112 V100 H83 V50 L66,84 H46 L29,50 V100 H0Z' },
    C: { w: 92, d: 'M89.4,19.2 A50,50 0 1 0 89.4,80.8 L66.5,62.9 A21,21 0 1 1 66.5,37.1Z' },
    I: { w: 30, d: 'M0,0 H30 V100 H0Z' },
    T: { w: 80, d: 'M0,0 H80 V28 H55 V100 H25 V28 H0Z' },
    Y: { w: 92, d: 'M0,0 H34 L46,32 L58,0 H92 L61,62 V100 H31 V62Z' },
    S: { w: 68, d: 'M68,0 H31.5 A31.5,31.5 0 0 0 31.5,63 H36.5 A5.5,5.5 0 0 1 36.5,74 H0 V100 H36.5 A31.5,31.5 0 0 0 36.5,37 H31.5 A5.5,5.5 0 0 1 31.5,26 H68Z' },
    U: { w: 88, d: 'M0,0 H30 V56 A14,14 0 0 0 58,56 V0 H88 V56 A44,44 0 0 1 0,56Z' },
    O: { w: 100, d: 'M50,0 A50,50 0 1 1 50,100 A50,50 0 1 1 50,0Z M50,29 A21,21 0 1 0 50,71 A21,21 0 1 0 50,29Z' }
  };
  var MULTI = [P.pink, P.orange, P.yellow, P.teal, P.purple, P.cobalt, P.pink, P.green, P.orange];
  var GAP = 10, SPACE = 46;

  function layout(text) {
    var x = 0, out = [], n = 0;
    text.split('').forEach(function (ch) {
      if (ch === ' ') { x += SPACE - GAP; return; }
      var g = L[ch]; if (!g) return;
      out.push({ ch: ch, x: x, w: g.w, d: g.d, i: n++ });
      x += g.w + GAP;
    });
    return { glyphs: out, width: x - GAP };
  }

  /* color: a hex string, or 'multi' for one paper colour per letter. */
  function wordInner(text, opts) {
    opts = opts || {};
    var lay = layout(text), col = opts.color || P.ink, s = '';
    lay.glyphs.forEach(function (g) {
      var fill = col === 'multi' ? MULTI[g.i % MULTI.length] : col;
      s += '<g class="dc-letter" data-i="' + g.i + '" transform="translate(' + g.x + ' 0)">';
      if (opts.shadow) s += '<path d="' + g.d + '" transform="translate(3 3.5)" fill="' + P.ink + '" opacity=".2"/>';
      s += '<path d="' + g.d + '" fill="' + fill + '"/></g>';
    });
    return { markup: s, width: lay.width };
  }
  function wordSVG(text, opts) {
    opts = opts || {};
    var w = wordInner(text, opts), pad = opts.shadow ? 6 : 0;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (w.width + pad) + ' ' + (100 + pad) + '" role="img" aria-label="' + text +
      '"' + (opts.cls ? ' class="' + opts.cls + '"' : '') + '>' + w.markup + '</svg>';
  }

  var SERIF = "Fraunces, Georgia, 'Times New Roman', serif";

  /* Lockups: mark + DREAM CITY + (studio). variant 'light' | 'dark'; stacked true/false. */
  function lockupSVG(opts) {
    opts = opts || {};
    var dark = opts.variant === 'dark';
    var wordCol = opts.wordColor || (dark ? P.paper : P.ink);
    var note = dark ? P.yellow : P.pink;
    var w = wordInner('DREAM CITY', { color: wordCol });
    var mark = markInner({ variant: dark ? 'dark' : 'light' });
    var st = wordInner('STUDIO', { color: note });
    if (opts.stacked) {
      var sc = 0.56, ww = w.width * sc, W = Math.max(ww, 200) + 20;
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W.toFixed(1) + ' 340" role="img" aria-label="Dream City Studio">' +
        '<g transform="translate(' + ((W - 200) / 2).toFixed(1) + ' 0)">' + mark + '</g>' +
        '<g transform="translate(' + ((W - ww) / 2).toFixed(1) + ' 222) scale(' + sc + ')">' + w.markup + '</g>' +
        '<g transform="translate(' + ((W - st.width * 0.3) / 2).toFixed(1) + ' 296) scale(.3)">' + st.markup + '</g></svg>';
    }
    var s2 = 0.8, total = 222 + w.width * s2 + 4;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total.toFixed(1) + ' 200" role="img" aria-label="Dream City Studio">' +
      mark + '<g transform="translate(222 34) scale(' + s2 + ')">' + w.markup + '</g>' +
      '<g transform="translate(222 128) scale(.4)">' + st.markup + '</g>' +
      '<text x="' + (total - 4).toFixed(1) + '" y="164" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="15" letter-spacing="5" fill="' + wordCol + '">AI &amp; 3D — PORTLAND</text></svg>';
  }

  return { PALETTE: P, LETTERS: L, MULTI: MULTI, markInner: markInner, markSVG: markSVG, wordInner: wordInner, wordSVG: wordSVG, lockupSVG: lockupSVG, layout: layout };
});
