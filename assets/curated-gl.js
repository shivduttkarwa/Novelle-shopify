const TRAIL = 8;
const MAX_DPR = 1.5;

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMain;
uniform vec2 uCoverMain;
uniform float uFocus;
uniform float uTime;
uniform float uAspect;
uniform vec3 uTrail[${TRAIL}];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec2 cover(vec2 uv, vec2 scale) {
  return vec2((uv.x - 0.5) * scale.x + 0.5, uv.y * scale.y);
}
vec3 shot(vec2 uv) {
  return texture2D(uMain, cover(uv, uCoverMain)).rgb;
}
void main() {
  vec2 disp = vec2(0.0);
  for (int i = 0; i < ${TRAIL}; i++) {
    vec3 t = uTrail[i];
    float life = max(0.0, 1.0 - t.z);
    vec2 d = (vUv - t.xy) * vec2(uAspect, 1.0);
    float dist = length(d);
    float wave = sin(dist * 15.0 - t.z * 9.0) * exp(-dist * 8.0) * life * life * 0.30;
    disp += normalize(d + vec2(1e-5)) * wave;
  }
  float n1 = noise(vUv * 3.0 + vec2(uTime * 0.050, uTime * 0.037));
  float n2 = noise(vUv * 3.0 - vec2(uTime * 0.041, uTime * 0.058));
  disp += (vec2(n1, n2) - 0.5) * 0.12;
  float amp = 0.004 + 0.010 * uFocus;
  vec2 uv = (vUv - 0.5) / mix(1.0, 1.045, uFocus) + 0.5;
  uv += disp * amp;
  vec2 ca = disp * amp * 0.045;
  vec3 col;
  col.r = shot(uv + ca).r;
  col.g = shot(uv).g;
  col.b = shot(uv - ca).b;
  vec3 grey = vec3(dot(col, vec3(0.2126, 0.7152, 0.0722)));
  col = mix(col, grey, 0.05 * uFocus);
  col = (col - 0.5) * mix(1.0, 0.96, uFocus) + 0.5;
  gl_FragColor = vec4(col, 1.0);
}
`;

const coverScale = (iw, ih, bw, bh) => {
  const ia = iw / ih;
  const ba = bw / bh;
  return ia > ba ? [ba / ia, 1] : [1, ia / ba];
};

const load = (url) =>
  new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });

export class CuratedGl {
  constructor(section, supports) {
    this.section = section;
    this.supports = supports;
    this.canvas = section.querySelector('.curated-gl');
    this.row = section.querySelector('.curated-row');
    this.tiles = [...section.querySelectorAll('.curated-tile')];
    this.items = [];
    this.trail = Array.from({ length: TRAIL }, () => ({ x: 0.5, y: 0.5, age: 1 }));
    this.flat = new Float32Array(TRAIL * 3);
    this.running = false;
    this.visible = false;
    this.ready = false;
    this.raf = null;
    this.t0 = 0;
    this.controller = new AbortController();
    this.frame = this.frame.bind(this);
    if (!this.canvas || !this.row || !this.tiles.length || !this.build()) return;
    this.init();
  }

  compile(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  build() {
    try {
      this.gl = this.canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
    } catch (error) {
      this.gl = null;
    }
    const gl = this.gl;
    if (!gl) return false;

    const vs = this.compile(gl.VERTEX_SHADER, VERT);
    const fs = this.compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    this.loc = {};
    ['uMain', 'uCoverMain', 'uFocus', 'uTime', 'uAspect', 'uTrail'].forEach((name) => {
      this.loc[name] = gl.getUniformLocation(program, name);
    });
    return true;
  }

  texture(img) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    return { tex, w: img.naturalWidth, h: img.naturalHeight };
  }

  async init() {
    const loaded = await Promise.all(this.tiles.map(async (el) => ({ el, img: await load(el.dataset.glImage) })));
    if (this.controller.signal.aborted || loaded.some((item) => !item.img)) return;

    try {
      this.items = loaded.map(({ el, img }) => ({ el, main: this.texture(img), focus: 0 }));
    } catch (error) {
      return;
    }

    this.ready = true;
    this.sync();

    const { signal } = this.controller;
    this.row.addEventListener('pointermove', (event) => this.onMove(event), { signal });
    window.addEventListener('resize', () => this.sync(), { signal });
    this.observer = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible) this.start();
        else this.stop();
      },
      { rootMargin: '120px' }
    );
    this.observer.observe(this.section);
  }

  layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const rect = this.row.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.items.forEach((item) => {
      const r = item.el.getBoundingClientRect();
      item.cssX = r.left - rect.left;
      item.cssY = r.top - rect.top;
      item.cssW = Math.max(1, r.width);
      item.cssH = Math.max(1, r.height);
      item.x = Math.round(item.cssX * dpr);
      item.w = Math.max(1, Math.round(item.cssW * dpr));
      item.h = Math.max(1, Math.round(item.cssH * dpr));
      item.glY = h - Math.round(item.cssY * dpr) - item.h;
      item.coverMain = coverScale(item.main.w, item.main.h, item.cssW, item.cssH);
    });
  }

  frame(now) {
    this.raf = null;
    if (!this.running) return;
    const gl = this.gl;
    if (!this.t0) this.t0 = now;
    const time = (now - this.t0) / 1000;
    this.trail.forEach((point) => {
      if (point.age < 1) point.age = Math.min(1, point.age + 0.022);
    });
    const rect = this.row.getBoundingClientRect();

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    this.items.forEach((item) => {
      const target = item.el.matches(':hover') ? 1 : 0;
      item.focus += (target - item.focus) * 0.075;
      if (Math.abs(target - item.focus) < 0.002) item.focus = target;

      this.trail.forEach((point, j) => {
        this.flat[j * 3] = (point.x * rect.width - item.cssX) / item.cssW;
        this.flat[j * 3 + 1] = (point.y * rect.height - item.cssY) / item.cssH;
        this.flat[j * 3 + 2] = point.age;
      });

      gl.viewport(item.x, item.glY, item.w, item.h);
      gl.uniform3fv(this.loc.uTrail, this.flat);
      gl.uniform1f(this.loc.uFocus, item.focus);
      gl.uniform1f(this.loc.uTime, time);
      gl.uniform1f(this.loc.uAspect, item.cssW / item.cssH);
      gl.uniform2fv(this.loc.uCoverMain, item.coverMain);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, item.main.tex);
      gl.uniform1i(this.loc.uMain, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    this.raf = requestAnimationFrame(this.frame);
  }

  start() {
    if (this.running || !this.ready || !this.visible || !this.supports.matches) return;
    this.running = true;
    this.t0 = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  onMove(event) {
    const rect = this.row.getBoundingClientRect();
    let oldest = 0;
    for (let i = 1; i < TRAIL; i++) {
      if (this.trail[i].age > this.trail[oldest].age) oldest = i;
    }
    this.trail[oldest].x = (event.clientX - rect.left) / rect.width;
    this.trail[oldest].y = (event.clientY - rect.top) / rect.height;
    this.trail[oldest].age = 0;
  }

  sync() {
    if (!this.ready) return;
    if (this.supports.matches) {
      this.section.classList.add('is-webgl');
      this.layout();
      this.start();
    } else {
      this.stop();
      this.section.classList.remove('is-webgl');
    }
  }

  destroy() {
    this.stop();
    this.controller.abort();
    this.observer?.disconnect();
    this.section.classList.remove('is-webgl');
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
