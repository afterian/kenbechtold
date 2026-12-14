export const fieldModes = {
  sheet: { index: 0, label: 'Gyroid sheet', poster: 'cover.webp' },
  orb: { index: 1, label: 'Gyroid orb', poster: 'orb.webp' },
  ring: { index: 2, label: 'Gyroid ring', poster: 'ring.webp' },
};

const defaults = { pitch: 9, wall: 1.2, yaw: 0, tilt: 0 };
const views = {
  sheet: { azimuth: -1.05, elevation: 0.58, roll: -0.19, focal: 2.57, center: [0.147, 0.153] },
  orb: { azimuth: -1.10, elevation: 0.49, roll: 0.12, focal: 2.87, center: [0, 0] },
  ring: { azimuth: -1.08, elevation: 0.97, roll: -0.27, focal: 2.80, center: [0, 0.11] },
};
const halfBox = [11, 11, 8];
const ringMajor = 9.65;
const ringMinor = 4.45;
const cameraDistance = 42;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function cameraView(mode, yaw, tilt, aspect) {
  const { azimuth, elevation, roll, focal, center } = views[mode];
  const angle = azimuth + yaw;
  const height = Math.max(-1.53, Math.min(1.53, elevation + tilt));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const camera = [cos * Math.cos(height), sin * Math.cos(height), Math.sin(height)];
  const right = [-sin, cos, 0];
  const up = [-cos * Math.sin(height), -sin * Math.sin(height), Math.cos(height)];
  const across = right.map((component, i) => component * Math.cos(roll) + up[i] * Math.sin(roll));
  const vertical = up.map((component, i) => component * Math.cos(roll) - right[i] * Math.sin(roll));

  const rotation = Math.hypot(Math.atan2(Math.sin(yaw), Math.cos(yaw)), tilt);
  const matrix = [...across, ...vertical, ...camera];
  if (mode === 'orb' || rotation === 0) return { matrix, framing: [...center, focal] };

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  function project(p, radius) {
    const depth = cameraDistance - dot(p, camera);
    const x = dot(p, across);
    const y = dot(p, vertical);
    const denominator = depth * depth - radius * radius;
    const spanX = radius * Math.sqrt(denominator + x * x);
    const spanY = radius * Math.sqrt(denominator + y * y);
    minX = Math.min(minX, (x * depth - spanX) / denominator);
    minY = Math.min(minY, (y * depth - spanY) / denominator);
    maxX = Math.max(maxX, (x * depth + spanX) / denominator);
    maxY = Math.max(maxY, (y * depth + spanY) / denominator);
  }

  if (mode === 'sheet') {
    for (const x of [-halfBox[0], halfBox[0]]) {
      for (const y of [-halfBox[1], halfBox[1]]) {
        for (const z of [-halfBox[2], halfBox[2]]) project([x, y, z], 0);
      }
    }
  } else {
    // The torus is the union of spheres swept around its centerline.
    for (let i = 0; i < 40; i++) {
      const t = i * Math.PI / 20;
      project([ringMajor * Math.cos(t), ringMajor * Math.sin(t), 0], ringMinor + 0.06);
    }
  }

  const fit = Math.min(focal, 1.80 * aspect / (maxX - minX), 1.80 / (maxY - minY));
  const amount = Math.min(1, rotation / 0.20);
  const mix = (a, b) => a + (b - a) * amount;
  const framing = [
    mix(center[0], -(minX + maxX) * fit * 0.5),
    mix(center[1], -(minY + maxY) * fit * 0.5),
    mix(focal, fit),
  ];
  return { matrix, framing };
}

const vertex = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 resolution;
uniform int mode;
uniform float pitch;
uniform float wall;
uniform mat3 view;
uniform vec3 framing;
uniform int samples;
out vec4 color;

const vec3 background = vec3(8.0, 8.0, 10.0) / 255.0;
const vec3 halfBox = vec3(${halfBox.map(value => value.toFixed(1)).join(', ')});
const float orbRadius = 12.2;
const float ringRadius = 14.1;
const float accuracy = 0.006;

float enclosure(vec3 p) {
  if (mode == 1) return length(p) - orbRadius;
  if (mode == 2) return length(vec2(length(p.xy) - ${ringMajor}, p.z)) - ${ringMinor};
  float rounding = 0.85;
  vec3 b = abs(p) - halfBox + rounding;
  return length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - rounding;
}

float sheetDistance(vec3 p) {
  float k = 6.28318530718 / pitch;
  vec3 q = p * k;
  vec3 s = sin(q);
  vec3 c = cos(q);
  float g = dot(s, c.yzx);
  vec3 gradient = c * c.yzx - s * s.zxy;
  float distance = g / (k * max(length(gradient), 0.25));
  return abs(distance) - wall * 0.5;
}

float field(vec3 p) {
  return max(enclosure(p), sheetDistance(p));
}

vec2 bounds(vec3 origin, vec3 ray) {
  if (mode == 0) {
    vec3 safeRay = mix(vec3(1e-6), ray, greaterThan(abs(ray), vec3(1e-6)));
    vec3 a = (-halfBox - 0.02 - origin) / safeRay;
    vec3 b = (halfBox + 0.02 - origin) / safeRay;
    vec3 near = min(a, b);
    vec3 far = max(a, b);
    return vec2(max(near.x, max(near.y, near.z)), min(far.x, min(far.y, far.z)));
  }
  float radius = (mode == 1 ? orbRadius : ringRadius) + 0.02;
  float offset = dot(ray, origin);
  float disc = offset * offset - dot(origin, origin) + radius * radius;
  if (disc < 0.0) return vec2(1.0, -1.0);
  float span = sqrt(disc);
  return -offset + vec2(-span, span);
}

float trace(vec3 origin, vec3 ray) {
  vec2 interval = bounds(origin, ray);
  float travel = interval.x;
  float previous = travel;
  for (int i = 0; i < 180; i++) {
    if (travel > interval.y) break;
    vec3 p = origin + ray * travel;
    float clipDistance = enclosure(p);
    if (clipDistance > 0.55) {
      previous = travel;
      travel += clipDistance * 0.95;
      continue;
    }
    float distance = max(clipDistance, sheetDistance(p));
    if (distance < accuracy) {
      if (distance < 0.0) {
        float near = previous;
        float far = travel;
        for (int j = 0; j < 6; j++) {
          float middle = (near + far) * 0.5;
          if (field(origin + ray * middle) > 0.0) near = middle;
          else far = middle;
        }
        return (near + far) * 0.5;
      }
      return travel;
    }
    // Slope normalization is approximate. Cap the step near the sheet
    // so rays still resolve thin walls and the narrow mouths of cavities.
    previous = travel;
    travel += clamp(distance * 0.63, accuracy, 0.46);
  }
  return -1.0;
}

float glazeNormalField(vec3 p) {
  // Round the lighting normal at the cut edges without changing the field.
  float a = enclosure(p);
  float b = sheetDistance(p);
  float h = max(0.14 - abs(a - b), 0.0);
  return max(a, b) + h * h / 0.56;
}

vec3 surfaceNormal(vec3 p) {
  const vec2 e = vec2(0.009, -0.009);
  return normalize(e.xyy * glazeNormalField(p + e.xyy) + e.yyx * glazeNormalField(p + e.yyx)
    + e.yxy * glazeNormalField(p + e.yxy) + e.xxx * glazeNormalField(p + e.xxx));
}

float ambient(vec3 p, vec3 normal) {
  float occlusion = 0.0;
  float weight = 0.34;
  for (int i = 0; i < 6; i++) {
    float stepSize = 0.18 + 0.20 * float(i * i);
    float d = max(field(p + normal * stepSize), 0.0);
    occlusion += (1.0 - smoothstep(0.0, stepSize, d)) * weight;
    weight *= 0.82;
  }
  return clamp(1.0 - occlusion * 0.76, 0.18, 1.0);
}

float softShadow(vec3 p, vec3 normal, vec3 light) {
  vec3 origin = p + normal * 0.09;
  float visibility = 1.0;
  for (int i = 0; i < 28; i++) {
    float stepIndex = float(i);
    float t = 0.24 + (0.10 + 0.016 * stepIndex) * stepIndex;
    float stepSize = 0.10 + 0.032 * stepIndex;
    float radius = 0.055 + 0.36 * t;
    vec3 samplePoint = origin + light * t;
    float clipDistance = enclosure(samplePoint);
    if (clipDistance > radius) continue;
    float d = max(clipDistance, sheetDistance(samplePoint));
    float blocked = 1.0 - smoothstep(-radius * 0.25, radius, d);
    visibility *= 1.0 - blocked * min(0.84 * stepSize / radius, 0.72);
    if (visibility < 0.10) break;
  }
  return clamp(visibility, 0.10, 1.0);
}

vec3 srgb(vec3 linearColor) {
  return pow(clamp(linearColor, 0.0, 1.0), vec3(1.0 / 2.2));
}

vec3 porcelain(vec3 p, vec3 ray, vec3 right, vec3 up, vec3 camera) {
  vec3 n = surfaceNormal(p);
  vec3 toKey = -16.0 * right + 22.0 * up + 19.0 * camera - p;
  vec3 key = normalize(toKey);
  vec3 fill = normalize(0.85 * right + 0.26 * up + 0.44 * camera);
  vec3 rim = normalize(0.23 * right + 0.48 * up - 0.89 * camera);
  float cavity = ambient(p, n);
  float keyDiffuse = max(dot(n, key), 0.0);
  float shadow = keyDiffuse > 0.01 ? softShadow(p, n, key) : 1.0;
  float fillDiffuse = max(dot(n, fill), 0.0);
  float rimDiffuse = max(dot(n, rim), 0.0);
  float facing = clamp(dot(n, -ray), 0.0, 1.0);
  float fresnel = pow(1.0 - facing, 3.0);
  vec3 reflected = reflect(ray, n);
  float keyGloss = max(dot(reflected, key), 0.0);
  float fillGloss = max(dot(reflected, fill), 0.0);
  float keyExposure = mix(0.77, 1.15, clamp((47.0 - length(toKey)) / 27.0, 0.0, 1.0));

  vec3 base = mix(vec3(0.015, 0.075, 0.068), vec3(0.43, 0.65, 0.52), cavity);
  vec3 light = vec3(0.075, 0.145, 0.15) * (0.47 + 0.53 * cavity);
  light += vec3(1.50, 1.28, 1.08) * keyDiffuse * keyExposure * mix(0.14, 1.0, shadow);
  light += vec3(0.16, 0.29, 0.26) * fillDiffuse * cavity;
  light += vec3(0.20, 0.49, 0.53) * rimDiffuse * (0.38 + 0.62 * cavity);
  vec3 result = base * light;
  result += vec3(1.0, 0.94, 0.81) * (0.20 * pow(keyGloss, 9.0)
    + 0.16 * pow(keyGloss, 37.0)) * shadow * cavity;
  result += vec3(0.58, 0.94, 1.0) * 0.115 * pow(fillGloss, 23.0) * cavity;
  result += vec3(0.18, 0.37, 0.40) * fresnel * (0.08 + 0.48 * rimDiffuse) * cavity;
  return srgb(result * (1.12 / (1.0 + 0.31 * result)));
}

vec3 study(vec2 pixel) {
  vec2 uv = (2.0 * pixel - resolution) / resolution.y - framing.xy;
  vec3 origin = view[2] * ${cameraDistance.toFixed(1)};
  vec3 direction = normalize(view * vec3(uv, -framing.z));
  float distance = trace(origin, direction);
  if (distance < 0.0) return background;
  return porcelain(origin + direction * distance, direction, view[0], view[1], view[2]);
}

void main() {
  if (samples == 1) {
    color = vec4(study(gl_FragCoord.xy), 1.0);
    return;
  }
  vec3 result = study(gl_FragCoord.xy + vec2(-0.375, -0.125))
    + study(gl_FragCoord.xy + vec2(0.375, 0.125));
  if (samples == 4) {
    result += study(gl_FragCoord.xy + vec2(0.125, -0.375))
      + study(gl_FragCoord.xy + vec2(-0.125, 0.375));
  }
  color = vec4(result / float(samples), 1.0);
}`;

export function createFieldRenderer(canvas, { preserveDrawingBuffer = false } = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer,
  });
  if (!gl || gl.isContextLost()) return null;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  const error = gl.getProgramParameter(program, gl.LINK_STATUS) ? '' :
    [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].filter(Boolean).join('\n');
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (error) {
    gl.deleteProgram(program);
    throw new Error(error);
  }
  const uniforms = Object.fromEntries(
    ['resolution', 'mode', 'pitch', 'wall', 'view', 'framing', 'samples'].map(name => [name, gl.getUniformLocation(program, name)])
  );
  gl.useProgram(program);
  gl.disable(gl.DITHER);

  return {
    draw({ width, height, mode = 'sheet', pitch = defaults.pitch, wall = defaults.wall,
      yaw = defaults.yaw, tilt = defaults.tilt, samples = 2 }) {
      const { matrix, framing } = cameraView(mode, yaw, tilt, width / height);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.resolution, width, height);
      gl.uniform1i(uniforms.mode, fieldModes[mode].index);
      gl.uniform1f(uniforms.pitch, pitch);
      gl.uniform1f(uniforms.wall, wall);
      gl.uniformMatrix3fv(uniforms.view, false, matrix);
      gl.uniform3fv(uniforms.framing, framing);
      gl.uniform1i(uniforms.samples, samples);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function mountField(figure) {
  const stage = figure.querySelector('.field-stage');
  const poster = figure.querySelector('[data-field-poster]');
  const canvas = figure.querySelector('[data-field-canvas]');
  const modes = figure.querySelector('[data-field-modes]');
  const buttons = [...figure.querySelectorAll('[data-field-mode]')];
  const controls = figure.querySelector('[data-field-controls]');
  const hint = figure.querySelector('[data-field-hint]');
  const pitch = figure.querySelector('[data-field-pitch]');
  const wall = figure.querySelector('[data-field-wall]');
  const pitchValue = figure.querySelector('[data-field-pitch-value]');
  const wallValue = figure.querySelector('[data-field-wall-value]');
  const reset = figure.querySelector('[data-field-reset]');
  if (![stage, poster, canvas, modes, controls, hint, pitch, wall, pitchValue, wallValue, reset].every(Boolean)) return;

  const posterRoot = new URL('.', poster.src);
  let renderer;
  let mode = 'sheet';
  let yaw = defaults.yaw;
  let tilt = defaults.tilt;
  let frame = 0;
  let settle = 0;
  let moving = false;
  let drag;
  let lastSize = '';

  function status() {
    const live = Boolean(renderer);
    canvas.hidden = !live;
    controls.hidden = !live;
    hint.textContent = live ? 'Drag to rotate' : fieldModes[mode].label;
  }

  function paint() {
    frame = 0;
    if (!renderer) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    lastSize = `${rect.width}x${rect.height}`;
    const scale = moving ? 0.72 : Math.min(window.devicePixelRatio || 1, 1.75, 1080 / rect.width);
    renderer.draw({
      width: Math.max(2, Math.round(rect.width * scale)),
      height: Math.max(2, Math.round(rect.height * scale)),
      mode, pitch: pitch.valueAsNumber, wall: wall.valueAsNumber, yaw, tilt,
      samples: moving ? 1 : 2,
    });
    status();
  }

  function update() {
    if (renderer && !frame) frame = requestAnimationFrame(paint);
  }

  function move() {
    moving = true;
    update();
    clearTimeout(settle);
    settle = setTimeout(() => {
      moving = false;
      update();
    }, 140);
  }

  function updateNumbers() {
    pitchValue.value = `${pitch.valueAsNumber.toFixed(1)} mm`;
    wallValue.value = `${wall.valueAsNumber.toFixed(1)} mm`;
  }

  function begin() {
    try {
      renderer = createFieldRenderer(canvas);
    } catch (error) {
      console.warn('The gyroid renderer could not start.', error);
    }
    update();
  }

  modes.hidden = false;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (button.dataset.fieldMode === mode) return;
      mode = button.dataset.fieldMode;
      yaw = defaults.yaw;
      tilt = defaults.tilt;
      for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
      poster.src = new URL(fieldModes[mode].poster, posterRoot).href;
      poster.alt = `Pale jade ${fieldModes[mode].label.toLowerCase()} with curved openings`;
      if (renderer) update();
      else status();
    });
  }

  for (const range of [pitch, wall]) {
    range.addEventListener('input', () => {
      updateNumbers();
      move();
    });
  }
  reset.addEventListener('click', () => {
    pitch.value = defaults.pitch;
    wall.value = defaults.wall;
    yaw = defaults.yaw;
    tilt = defaults.tilt;
    moving = false;
    clearTimeout(settle);
    updateNumbers();
    update();
  });

  function rotate(horizontal, vertical) {
    yaw += horizontal;
    const baseTilt = views[mode].elevation;
    tilt = Math.max(-1.52 - baseTilt, Math.min(1.52 - baseTilt, tilt + vertical));
    move();
  }

  canvas.style.touchAction = 'pan-y pinch-zoom';
  canvas.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(drag.id);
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
    rotate(...arrows[event.key]);
  });

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    status();
  });
  canvas.addEventListener('webglcontextrestored', begin);
  if ('ResizeObserver' in window) {
    new ResizeObserver(([entry]) => {
      if (`${entry.contentRect.width}x${entry.contentRect.height}` !== lastSize) update();
    }).observe(stage);
  } else {
    window.addEventListener('resize', update);
  }

  // Give the poster a paint before compiling the interactive study.
  requestAnimationFrame(() => requestAnimationFrame(begin));
}

document.querySelectorAll('[data-field]').forEach(mountField);
