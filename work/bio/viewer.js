// Bio — one shared 3D stage for the three footwear models.
// Surface (gunmetal on black), Edges (Volt source edges over the surface) and Wireframe (ink on paper).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const HOME = new THREE.Vector3(3.4, 2.2, 6).normalize();
const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createShowcase(host, models, { onState = () => {} } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Interactive 3D footwear model. Drag to rotate.');
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minPolarAngle = .1; controls.maxPolarAngle = Math.PI - .1; controls.rotateSpeed = .9;

  const room = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, .04).texture; room.dispose(); pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#ffffff', '#20242c', 1.2));
  for (const [c, i, p] of [['#fff6ea', 3.6, [1, 4, 4]], ['#d6e4ff', 2.6, [-3, 2, -4]], ['#cdff00', .7, [-4, -1, 2]]]) {
    const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l);
  }

  const mat = {
    metal: new THREE.MeshStandardMaterial({ color: '#676b75', metalness: 1, roughness: .25, envMapIntensity: 1.7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    paper: new THREE.MeshBasicMaterial({ color: '#f4f4f0', polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    volt: new THREE.LineBasicMaterial({ color: '#cdff00', transparent: true, opacity: .42, depthWrite: false, toneMapped: false }),
    ink: new THREE.LineBasicMaterial({ color: '#0a0a0b', transparent: true, opacity: .62, depthWrite: false, toneMapped: false }),
  };
  const rig = new THREE.Group(); scene.add(rig);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);

  const slots = models.map(m => ({ m, surface: null, wire: null, norm: null, loadingSurface: null, loadingWire: null, failed: false, pct: { surface: 0, wire: 0 } }));
  let current = -1, mode = 'surface', spinning = !reduced, wantSpin = !reduced, visible = false, disposed = false;
  let raf = 0, last = 0, dirtyUntil = 0, tween = null, baseDist = 8, focusName = 'full';

  function report() {
    if (current < 0) return;
    const s = slots[current];
    let text = '', state = 'ready';
    if (s.failed) { state = 'error'; text = '3D view unavailable. Showing the render.'; }
    else if (!s.surface) { state = 'loading'; text = `Loading model ${s.pct.surface}%`; }
    else if (mode !== 'surface' && !s.wire) { text = `Loading wireframe ${s.pct.wire}%`; }
    onState({ index: current, state, text, mode, spinning, focus: focusName });
  }

  async function download(url, expected, onPct) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get('Content-Length')) || expected || 0;
    let buf;
    if (res.body && total) {
      const reader = res.body.getReader(), chunks = []; let n = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); n += value.byteLength; onPct(Math.min(99, Math.round(n / total * 100))); }
      const all = new Uint8Array(n); let o = 0; for (const c of chunks) { all.set(c, o); o += c.byteLength; }
      buf = all.buffer;
    } else buf = await res.arrayBuffer();
    const sig = new Uint8Array(buf, 0, 2);
    if (sig[0] === 0x1f && sig[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const gltf = await loader.parseAsync(buf, new URL('.', new URL(url, location.href)).href);
    onPct(100);
    return gltf.scene;
  }
  function swapMaterials(root, material) {
    const old = new Set();
    root.traverse(o => { if (!o.material) return; [].concat(o.material).forEach(v => old.add(v)); o.material = material; });
    old.forEach(v => { Object.values(v).forEach(t => t?.isTexture && t.dispose()); v.dispose(); });
  }
  function wrap(root, norm) {
    const g = new THREE.Group(); g.scale.setScalar(norm.scale); g.position.copy(norm.center).multiplyScalar(-norm.scale);
    g.add(root); const holder = new THREE.Group(); holder.add(g); holder.visible = false; rig.add(holder);
    return holder;
  }
  function loadSurface(i) {
    const s = slots[i];
    if (s.surface || s.loadingSurface) return s.loadingSurface || Promise.resolve();
    s.loadingSurface = (async () => {
      try {
        const root = await download(s.m.model, s.m.modelBytes, p => { s.pct.surface = p; if (i === current) report(); });
        root.updateWorldMatrix(true, true);
        const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
        s.norm = { center: box.getCenter(new THREE.Vector3()), scale: 3 / Math.max(size.x, size.y, size.z), size };
        swapMaterials(root, mat.metal);
        s.surface = wrap(root, s.norm);
        apply();
      } catch (err) { s.failed = true; console.warn('Model unavailable:', s.m.id, err); }
      finally { s.loadingSurface = null; if (i === current) report(); }
    })();
    return s.loadingSurface;
  }
  function loadWire(i) {
    const s = slots[i];
    if (s.wire || s.loadingWire) return s.loadingWire || Promise.resolve();
    s.loadingWire = (async () => {
      try {
        await loadSurface(i); if (!s.surface) return;
        const root = await download(s.m.wire, s.m.wireBytes, p => { s.pct.wire = p; if (i === current) report(); });
        swapMaterials(root, mat.volt);
        root.traverse(o => { o.renderOrder = 1; });
        s.wire = wrap(root, s.norm);
        apply();
      } catch (err) { console.warn('Wireframe unavailable:', s.m.id, err); }
      finally { s.loadingWire = null; if (i === current) report(); }
    })();
    return s.loadingWire;
  }

  function apply() {
    slots.forEach((s, i) => {
      const on = i === current;
      if (s.surface) {
        s.surface.visible = on;
        if (on) s.surface.traverse(o => { if (o.isMesh) o.material = mode === 'wire' && s.wire ? mat.paper : mat.metal; });
      }
      if (s.wire) {
        s.wire.visible = on && mode !== 'surface';
        if (on) s.wire.traverse(o => { if (o.isLine || o.isLineSegments) o.material = mode === 'wire' ? mat.ink : mat.volt; });
      }
    });
    invalidate(); report();
  }

  /* ---- camera ---- */
  function frameDistance() {
    const aspect = camera.aspect, v = THREE.MathUtils.degToRad(camera.fov) / 2, h = Math.atan(Math.tan(v) * aspect);
    return Math.max(1.02 / Math.tan(v), 1.72 / Math.tan(h)) * 1.42;
  }
  function pose(name) {
    const s = slots[current], m = s?.m || {}, toe = m.toe ?? 1;
    const L = new THREE.Vector3(m.axis === 'z' ? 0 : 1, 0, m.axis === 'z' ? 1 : 0).multiplyScalar(toe);   // heel -> toe
    const S = new THREE.Vector3(m.axis === 'z' ? 1 : 0, 0, m.axis === 'z' ? 0 : 1).multiplyScalar(m.side ?? 1);   // toward the lateral side
    const U = new THREE.Vector3(0, 1, 0), d = baseDist;
    const mk = (target, dir, k) => ({ target, position: target.clone().add(dir.normalize().multiplyScalar(d * k)) });
    if (name === 'toe') return mk(L.clone().multiplyScalar(.95).addScaledVector(U, -.12), L.clone().multiplyScalar(.95).addScaledVector(S, .85).addScaledVector(U, .5), .4);
    if (name === 'heel') return mk(L.clone().multiplyScalar(-.95).addScaledVector(U, -.05), L.clone().multiplyScalar(-.9).addScaledVector(S, .9).addScaledVector(U, .38), .42);
    if (name === 'sole') return mk(new THREE.Vector3(0, -.2, 0), U.clone().multiplyScalar(-1).addScaledVector(S, .5).addScaledVector(L, .22), .82);
    const home = (m.home ? new THREE.Vector3(...m.home) : HOME.clone());
    return mk(new THREE.Vector3(0, m.lift ?? 0, 0), home, 1);
  }
  function moveTo(p, ms = 1150) {
    if (reduced) ms = 0;
    tween = { t0: performance.now(), ms, p0: camera.position.clone(), q0: controls.target.clone(), p1: p.position, q1: p.target };
    if (!ms) stepTween(performance.now());
    invalidate();
  }
  function stepTween(now) {
    if (!tween) return;
    const k = tween.ms ? Math.min(1, (now - tween.t0) / tween.ms) : 1, e = easeIO(k);
    // swing around the target rather than cutting through the model
    const a = tween.p0.clone().sub(tween.q0), b = tween.p1.clone().sub(tween.q1);
    const r = THREE.MathUtils.lerp(a.length(), b.length(), e);
    const dir = a.normalize().lerp(b.normalize(), e).normalize();
    controls.target.lerpVectors(tween.q0, tween.q1, e);
    camera.position.copy(controls.target).addScaledVector(dir, r);
    if (k >= 1) tween = null;
  }
  function focus(name) {
    focusName = name;
    if (name !== 'full') { spinning = false; rig.rotation.y = nearestTurn(rig.rotation.y); }
    else spinning = wantSpin;
    if (name !== 'full') settleRig();
    moveTo(pose(name)); report();
  }
  function nearestTurn(a) { return Math.round(a / (Math.PI * 2)) * Math.PI * 2; }
  let rigTween = null;
  function settleRig() { rigTween = { t0: performance.now(), a0: rig.rotation.y % (Math.PI * 2), ms: 700 }; if (rigTween.a0 > Math.PI) rigTween.a0 -= Math.PI * 2; if (rigTween.a0 < -Math.PI) rigTween.a0 += Math.PI * 2; }
  function zoom(f) {
    const v = camera.position.clone().sub(controls.target), r = THREE.MathUtils.clamp(v.length() * f, 1.1, baseDist * 1.5);
    moveTo({ target: controls.target.clone(), position: controls.target.clone().addScaledVector(v.normalize(), r) }, 380);
  }
  function reset() { rigTween = { t0: performance.now(), a0: ((rig.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI, ms: 700 }; focusName = 'full'; spinning = wantSpin; moveTo(pose('full'), 900); report(); }

  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (w > 820) camera.setViewOffset(w, h, -w * .045, -h * .03, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const before = baseDist; baseDist = frameDistance();
    if (!tween && focusName === 'full' && Math.abs(before - baseDist) > .01) {
      const v = camera.position.clone().sub(controls.target); if (v.lengthSq() < .01) v.copy(HOME);
      camera.position.copy(controls.target).addScaledVector(v.normalize(), baseDist);
    }
    invalidate();
  }

  function tick(now) {
    raf = 0;
    if (disposed || !visible || document.hidden) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    if (rigTween) {
      const k = Math.min(1, (now - rigTween.t0) / rigTween.ms); rig.rotation.y = rigTween.a0 * (1 - easeIO(k));
      if (k >= 1) rigTween = null;
    } else if (spinning && !tween) rig.rotation.y += dt * .22;
    stepTween(now);
    controls.update();
    renderer.render(scene, camera);
    if (spinning || tween || rigTween || now < dirtyUntil) raf = requestAnimationFrame(tick); else last = 0;
  }
  function invalidate() { dirtyUntil = performance.now() + 900; if (!raf && visible && !disposed) raf = requestAnimationFrame(tick); }

  controls.addEventListener('start', () => { spinning = false; tween = null; invalidate(); report(); });
  controls.addEventListener('change', () => { if (!raf) invalidate(); });
  controls.addEventListener('end', () => { dirtyUntil = performance.now() + 1500; });
  const ro = new ResizeObserver(resize); ro.observe(host);
  document.addEventListener('visibilitychange', invalidate);

  const api = {
    show(i) {
      if (i === current) return;
      current = i; focusName = 'full'; spinning = wantSpin; rig.rotation.y = 0; rigTween = null;
      const p = pose('full'); camera.position.copy(p.position); controls.target.copy(p.target); controls.update();
      apply();
      loadSurface(i).then(() => { if (mode !== 'surface' && i === current) loadWire(i); });
    },
    setMode(v) { mode = v; apply(); if (v !== 'surface' && current >= 0) loadWire(current); },
    focus, zoom, reset,
    setSpin(v) { wantSpin = v; spinning = v; if (v) { focusName === 'full' || focus('full'); } invalidate(); report(); },
    setVisible(v) { if (v === visible) return; visible = v; if (v) { resize(); invalidate(); } },
    async preload(order) { for (const [i, what] of order) { if (disposed) return; await (what === 'wire' ? loadWire(i) : loadSurface(i)); } },
    get state() { return { current, mode, spinning, focus: focusName }; },
    debug: { camera, controls, rig, slots, THREE },
    dispose() { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); canvas.remove(); },
  };
  resize();
  return api;
}
