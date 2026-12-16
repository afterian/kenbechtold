const studies = ['gyroid', 'diamond', 'primitive', 'neovius', 'iwp', 'double', 'menger'];
const studioYaw = (32 - 90) * Math.PI / 180;
const studioElevation = 27 * Math.PI / 180;

const vertex = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 resolution;
uniform mat3 view;
uniform float span;
uniform float frequency;
uniform float halfWall;
uniform float level;
uniform float cutY;
uniform bool cutEnabled;
uniform int study;
uniform int depth;
uniform int samples;
uniform int normalTaps;
uniform int ambientTaps;
uniform int crossingSteps;
out vec4 color;

const float epsilon = 0.004;

float roundIntersection(float a, float b, float radius) {
  vec2 d = vec2(a, b) + radius;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - radius;
}

float envelope(vec3 p) {
  if (study == 6) {
    vec3 q = abs(p) - 10.82;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.18;
  }
  vec2 q = abs(p.xy) - 9.0;
  float outline = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 2.0;
  return roundIntersection(outline, abs(p.z) - 8.0, 0.7);
}

float sheet(vec3 p) {
  vec3 q = p * frequency;
  vec3 s = sin(q);
  vec3 c = cos(q);
  float value;
  vec3 gradient;
  if (study == 0) {
    value = dot(s, c.yzx);
    gradient = c * c.yzx - s * s.zxy;
  } else if (study == 1) {
    value = c.x * c.y * c.z - s.x * s.y * s.z;
    gradient = -s * c.yzx * c.zxy - c * s.yzx * s.zxy;
  } else if (study == 2) {
    value = c.x + c.y + c.z;
    gradient = -s;
  } else if (study == 3) {
    value = 3.0 * (c.x + c.y + c.z) + 4.0 * c.x * c.y * c.z;
    gradient = -s * (3.0 + 4.0 * c.yzx * c.zxy);
  } else {
    vec3 s2 = 2.0 * s * c;
    vec3 c2 = c * c - s * s;
    if (study == 4) {
      value = 2.0 * dot(c, c.yzx) - (c2.x + c2.y + c2.z);
      gradient = 2.0 * (s2 - s * (c.yzx + c.zxy));
    } else {
      value = 2.75 * dot(s2, s.zxy * c.yzx) - dot(c2, c2.yzx);
      gradient = 2.75 * (2.0 * c2 * s.zxy * c.yzx + s2.yzx * c * c.zxy
        - s2.zxy * s.yzx * s) + 2.0 * s2 * (c2.yzx + c2.zxy);
    }
  }
  return abs(value - level) / (frequency * max(length(gradient), 0.25)) - halfWall;
}

float tunnel(vec2 q, float radius) {
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

float solid(vec3 p, float outside) {
  if (study != 6) return roundIntersection(outside, sheet(p), 0.18);

  // At each scale the union of three square tunnels removes the seven central cells.
  const vec3 radii = vec3(0.12, 0.07, 0.04);
  const vec3 lips = vec3(0.10, 0.055, 0.025);
  float size = 22.0;
  float distance = outside;
  for (int i = 0; i < depth; i++) {
    vec3 local = p - floor(p / size + 0.5) * size;
    vec3 q = abs(local) - (size / 6.0 - radii[i]);
    float voids = min(tunnel(q.xy, radii[i]), min(tunnel(q.yz, radii[i]), tunnel(q.zx, radii[i])));
    distance = roundIntersection(distance, -voids, lips[i]);
    size /= 3.0;
  }
  return distance;
}

float cutDistance(vec3 p) {
  return cutEnabled ? cutY - p.y : -100.0;
}

float scene(vec3 p) {
  return max(solid(p, envelope(p)), cutDistance(p));
}

vec2 bounds(vec3 origin, vec3 ray) {
  vec3 lower = vec3(-11.02, cutEnabled ? cutY - 0.02 : -11.02, study == 6 ? -11.02 : -8.02);
  vec3 upper = vec3(11.02, 11.02, -lower.z);
  vec3 safeRay = mix(vec3(1e-6), ray, greaterThan(abs(ray), vec3(1e-6)));
  vec3 a = (lower - origin) / safeRay;
  vec3 b = (upper - origin) / safeRay;
  vec3 first = min(a, b);
  vec3 last = max(a, b);
  return vec2(max(first.x, max(first.y, first.z)), min(last.x, min(last.y, last.z)));
}

float trace(vec3 origin, vec3 ray, out bool section) {
  vec2 range = bounds(origin, ray);
  float travel = range.x;
  float near = travel;
  float far = range.y;
  int crossing = 0;
  section = false;
  for (int i = 0; i < 220; i++) {
    if (travel > range.y) break;
    vec3 p = origin + ray * travel;
    float outside = envelope(p);
    float plane = cutDistance(p);
    float boundary = max(outside, plane);
    float body = boundary > 0.12 ? boundary : solid(p, outside);
    float distance = max(body, plane);
    // Bisect a crossing with the same field evaluation used for marching.
    if (crossing > 0) {
      if (distance > 0.0) near = travel;
      else far = travel;
      if (crossing == crossingSteps) {
        section = abs(plane) < 0.012 && plane > body;
        return (near + far) * 0.5;
      }
      crossing++;
      travel = (near + far) * 0.5;
      continue;
    }
    if (distance < epsilon) {
      if (distance >= 0.0) {
        section = abs(plane) < 0.012 && plane > body;
        return travel;
      }
      far = travel;
      crossing = 1;
      travel = (near + far) * 0.5;
      continue;
    }
    near = travel;
    // The sheet is a local distance estimate. Limit steps to preserve thin walls.
    travel += study == 6 || boundary > 0.12 ? distance * 0.92
      : clamp(distance * 0.60, epsilon, min(0.43, halfWall * 0.85));
  }
  return -1.0;
}

float material(vec3 p) {
  return solid(p, envelope(p));
}

vec3 normalAt(vec3 p) {
  const vec3 directions[4] = vec3[4](vec3(1, -1, -1), vec3(-1, -1, 1), vec3(-1, 1, -1), vec3(1, 1, 1));
  vec3 gradient = vec3(0.0);
  for (int i = 0; i < normalTaps; i++) {
    vec3 offset = directions[i] * 0.006;
    gradient += offset * material(p + offset);
  }
  return normalize(gradient);
}

float ambient(vec3 p, vec3 n) {
  float occlusion = 0.0;
  float weight = 0.35;
  for (int i = 0; i < ambientTaps; i++) {
    float travel = 0.14 + 0.21 * float(i * i);
    occlusion += (1.0 - clamp(scene(p + n * travel) / travel, 0.0, 1.0)) * weight;
    weight *= 0.76;
  }
  return clamp(1.0 - 0.76 * occlusion, 0.24, 1.0);
}

float softShadow(vec3 p, vec3 n, vec3 light) {
  float visibility = 1.0;
  bool refine = samples > 1;
  int steps = refine ? 14 : 8;
  for (int i = 0; i < steps; i++) {
    float f = float(i) * (refine ? 1.0 : 1.6);
    float travel = 0.19 + (0.14 + 0.032 * f) * f;
    float radius = 0.05 + travel * 0.32;
    vec3 samplePoint = p + n * 0.075 + light * travel;
    float outside = envelope(samplePoint);
    float plane = cutDistance(samplePoint);
    if (max(outside, plane) > radius) continue;
    float d = max(solid(samplePoint, outside), plane);
    float blocked = 1.0 - smoothstep(-radius * 0.28, radius, d);
    visibility *= 1.0 - blocked * min((0.14 + 0.064 * f) / radius * 0.62, 0.62);
    if (visibility < 0.15) break;
  }
  return max(visibility, 0.15);
}

vec3 ceramic(vec3 p, vec3 camera, bool section) {
  vec3 n = section ? vec3(0.0, -1.0, 0.0) : normalAt(p);
  vec3 key = normalize(view * vec3(-0.63, 0.79, 0.60) - p * 0.014);
  vec3 fill = normalize(view * vec3(0.66, 0.16, 0.67));
  vec3 rim = normalize(view * vec3(0.30, 0.76, -0.58));
  float cavity = ambient(p, n);
  float diffuse = max(dot(n, key), 0.0);
  float lit = diffuse > 0.02 ? softShadow(p, n, key) : 1.0;
  float fillDiffuse = max(dot(n, fill), 0.0);
  float rimDiffuse = max(dot(n, rim), 0.0);
  float gloss = pow(max(dot(n, normalize(key + camera)), 0.0), 19.0);
  float facing = clamp(dot(n, camera), 0.0, 1.0);

  vec3 body = vec3(0.67, 0.54, 0.40);
  vec3 lighting = vec3(0.26, 0.27, 0.29) * (0.40 + 0.60 * cavity);
  lighting += vec3(1.19, 1.11, 1.00) * diffuse * mix(0.17, 1.0, lit);
  lighting += vec3(0.36, 0.40, 0.45) * fillDiffuse * cavity;
  lighting += vec3(0.43, 0.38, 0.31) * rimDiffuse * (0.54 + cavity * 0.46);
  if (section) {
    body = vec3(0.17, 0.72, 0.41);
    lighting += vec3(0.12, 0.21, 0.13) * (0.45 + 0.55 * cavity);
  }
  vec3 result = body * lighting;
  result += vec3(0.14, 0.13, 0.12) * gloss * lit * cavity;
  result += vec3(0.09, 0.10, 0.10) * pow(1.0 - facing, 3.0) * cavity;
  return pow(result / (0.83 + 0.42 * result), vec3(1.0 / 2.2));
}

vec3 studio(vec2 uv) {
  vec2 shadow = (uv + vec2(0.0, (study == 6 ? 11.0 : 8.0) * view[1].z)) / vec2(12.8, 3.1);
  float pool = exp(-dot(uv, uv) * 0.0044);
  float contact = exp(-dot(shadow, shadow));
  return (vec3(12.0, 13.0, 15.0) + pool * vec3(18.0, 17.0, 15.0) - contact * 10.0) / 255.0;
}

vec3 render(vec2 pixel) {
  vec2 uv = (2.0 * pixel - resolution) * (span / resolution.y);
  vec3 camera = view[2];
  vec3 origin = view * vec3(uv, 43.0);
  bool section;
  float travel = trace(origin, -camera, section);
  if (travel < 0.0) return studio(uv);
  return ceramic(origin - camera * travel, camera, section);
}

void main() {
  const vec2 offset = vec2(0.28, 0.19);
  vec3 result = vec3(0.0);
  for (int i = 0; i < samples; i++) {
    vec2 pixel = gl_FragCoord.xy + offset * float(2 * i + 1 - samples);
    result += render(pixel);
  }
  color = vec4(result / float(samples), 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create an Atlas shader.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function createProgram(gl) {
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to create an Atlas program.');
  let vs;
  let fs;
  try {
    vs = compile(gl, gl.VERTEX_SHADER, vertex);
    fs = compile(gl, gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
  }
}

// `livePixels` and `sharpPixels` cap the render width while moving and at rest; a larger stage can raise them.
export function createAtlasRenderer(canvas, onFailure, onReady, { livePixels = 350, sharpPixels = 688 } = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
  });
  if (!gl || gl.isContextLost()) throw new Error('WebGL 2 is unavailable.');

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = createProgram(gl);
  let uniforms;
  let settings;
  let yaw = studioYaw;
  let elevation = studioElevation;
  let frame = 0;
  let settle = 0;
  let compilePoll = 0;
  let refining = false;
  let failed = false;
  let firstDraw = true;
  let drag;
  let cue;
  let cueFrame = 0;
  let lastCueDraw = 0;
  let inView = false;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  function canAnimate() {
    return !failed && !firstDraw && !document.hidden && !canvas.hidden && inView && !reducedMotion?.matches;
  }

  function pauseCue() {
    if (cueFrame) cancelAnimationFrame(cueFrame);
    cueFrame = 0;
    lastCueDraw = 0;
  }

  function animateCue(time) {
    cueFrame = 0;
    if (reducedMotion?.matches) return cancelCue();
    if (!cue || !canAnimate()) return;
    if (lastCueDraw && time - lastCueDraw < 32) {
      cueFrame = requestAnimationFrame(animateCue);
      return;
    }
    if (lastCueDraw) cue.progress = Math.min(1, cue.progress + (time - lastCueDraw) / 4400);
    lastCueDraw = time;
    const eased = cue.progress * cue.progress * (3 - 2 * cue.progress);
    yaw = studioYaw + 18 * Math.PI / 180 * eased;
    paint();
    if (cue && cue.progress < 1 && canAnimate()) cueFrame = requestAnimationFrame(animateCue);
    else if (cue?.progress >= 1) {
      cue = null;
      refining = true;
      update();
    }
  }

  function refreshCue() {
    if (!canAnimate()) {
      pauseCue();
      return;
    }
    if (cue) {
      clearTimeout(settle);
      refining = false;
    }
    if (cue && !cueFrame) cueFrame = requestAnimationFrame(animateCue);
  }

  function cancelCue() {
    if (!cue) return;
    cue = null;
    pauseCue();
    // Even a tap without a drag needs a sharp final frame.
    refining = true;
    update();
  }

  function initialize() {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const messages = [gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map(shader => gl.getShaderInfoLog(shader))];
      gl.deleteProgram(program);
      throw new Error(messages.filter(Boolean).join('\n') || 'Unable to link the Atlas program.');
    }
    uniforms = Object.fromEntries(
      ['resolution', 'view', 'span', 'frequency', 'halfWall', 'level', 'cutY', 'cutEnabled', 'study', 'depth',
        'samples', 'normalTaps', 'ambientTaps', 'crossingSteps']
        .map(name => [name, gl.getUniformLocation(program, name)])
    );
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    gl.uniform1i(uniforms.normalTaps, 4);
    gl.uniform1i(uniforms.ambientTaps, 5);
    gl.uniform1i(uniforms.crossingSteps, 6);
    if (settings) move();
  }

  function fail(error) {
    if (failed) return;
    failed = true;
    cancelAnimationFrame(frame);
    pauseCue();
    cue = null;
    clearTimeout(settle);
    clearTimeout(compilePoll);
    onFailure(error);
  }

  function checkCompilation() {
    if (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      compilePoll = setTimeout(checkCompilation, 32);
      return;
    }
    try {
      initialize();
    } catch (error) {
      fail(error);
    }
  }

  function paint() {
    frame = 0;
    if (failed || !settings) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    try {
      const scale = refining ? Math.min(window.devicePixelRatio || 1, 1.25, sharpPixels / width)
        : Math.min(0.88, livePixels / width);
      const w = Math.max(2, Math.round(width * scale));
      const h = Math.max(2, Math.round(height * scale));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const x = Math.cos(yaw);
      const y = Math.sin(yaw);
      const c = Math.cos(elevation);
      const s = Math.sin(elevation);
      const right = [-y, x, 0];
      const up = [-x * s, -y * s, c];
      const camera = [x * c, y * c, s];
      const halfHeight = settings.study === 6 ? 11 : 8;
      const across = 11 * (Math.abs(right[0]) + Math.abs(right[1]));
      const vertical = 11 * (Math.abs(up[0]) + Math.abs(up[1])) + halfHeight * up[2];
      const span = Math.max(18.1, vertical / 0.91, across * h / (w * 0.91));

      gl.viewport(0, 0, w, h);
      gl.uniform2f(uniforms.resolution, w, h);
      gl.uniformMatrix3fv(uniforms.view, false, [...right, ...up, ...camera]);
      gl.uniform1f(uniforms.span, span);
      gl.uniform1f(uniforms.frequency, 2 * Math.PI / settings.pitch);
      gl.uniform1f(uniforms.halfWall, settings.wall / 2);
      gl.uniform1f(uniforms.level, settings.level);
      gl.uniform1f(uniforms.cutY, -11 + settings.cut * 0.22);
      gl.uniform1i(uniforms.cutEnabled, Number(settings.cut > 0));
      gl.uniform1i(uniforms.study, settings.study);
      gl.uniform1i(uniforms.depth, settings.depth);
      gl.uniform1i(uniforms.samples, refining ? 2 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Unable to draw the Atlas field.');
    } catch (error) {
      fail(error);
      return;
    }
    if (firstDraw) {
      firstDraw = false;
      onReady?.();
      refreshCue();
    }
  }

  function update() {
    if (!failed && uniforms && settings && !frame) frame = requestAnimationFrame(paint);
  }

  function move() {
    refining = false;
    update();
    clearTimeout(settle);
    settle = setTimeout(() => {
      refining = true;
      update();
    }, 170);
  }

  function rotate(horizontal, vertical) {
    yaw = (yaw + horizontal) % (2 * Math.PI);
    elevation = Math.max(-1.52, Math.min(1.52, elevation + vertical));
    move();
  }

  canvas.style.touchAction = 'pan-y pinch-zoom';
  canvas.addEventListener('pointerdown', event => {
    cancelCue();
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    rotate((drag.x - event.clientX) * 0.008, (event.clientY - drag.y) * 0.008);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => {
      if (event.pointerId === drag?.id) drag = null;
    });
  }

  const arrows = { ArrowLeft: [0.14, 0], ArrowRight: [-0.14, 0], ArrowUp: [0, 0.14], ArrowDown: [0, -0.14] };
  canvas.addEventListener('keydown', event => {
    if (!arrows[event.key]) return;
    event.preventDefault();
    cancelCue();
    rotate(...arrows[event.key]);
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    fail(new Error('The Atlas WebGL context was lost.'));
  });
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(canvas);
  else window.addEventListener('resize', update);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.4;
      refreshCue();
    }, { threshold: [0, 0.4] }).observe(canvas);
  } else {
    const checkVisibility = () => {
      const rect = canvas.getBoundingClientRect();
      const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
      inView = rect.height > 0 && visibleHeight / rect.height >= 0.4;
      refreshCue();
    };
    window.addEventListener('scroll', checkVisibility, { passive: true });
    window.addEventListener('resize', checkVisibility);
    if ('MutationObserver' in window) new MutationObserver(checkVisibility).observe(canvas, { attributes: true, attributeFilter: ['hidden', 'style'] });
    checkVisibility();
  }
  document.addEventListener('visibilitychange', refreshCue);
  reducedMotion?.addEventListener?.('change', event => {
    if (event.matches) cancelCue();
  });

  if (parallel) compilePoll = setTimeout(checkCompilation, 0);
  else initialize();

  return {
    set({ key, pitch, wall, level, depth, cut }, resetView = false) {
      const study = studies.indexOf(key);
      if (study < 0) throw new Error(`Unknown Atlas study: ${key}`);
      pauseCue();
      cue = study !== settings?.study && !reducedMotion?.matches ? { progress: 0 } : null;
      settings = { study, pitch, wall, level, depth, cut };
      if (resetView) {
        yaw = studioYaw;
        elevation = studioElevation;
      }
      move();
      refreshCue();
    },
  };
}
