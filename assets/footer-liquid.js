const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main(){ v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform vec2 u_img;
uniform vec2 u_mouse;
uniform float u_time;
uniform float u_scroll;
uniform float u_hover;
uniform sampler2D u_tex;
uniform sampler2D u_mask;
void main(){
  float a = texture2D(u_mask, v_uv).a;
  if (a < 0.004) { gl_FragColor = vec4(0.0); return; }
  vec2 px = v_uv * u_res;
  float t = u_time;
  vec2 flow = vec2(
    sin(px.y*0.012 + t*0.7) + 0.6*sin(px.y*0.027 - t*0.45) + 0.4*sin((px.x+px.y)*0.015 + t*0.3),
    cos(px.x*0.011 + t*0.6) + 0.6*sin(px.x*0.023 + t*0.5) + 0.4*cos((px.x-px.y)*0.013 - t*0.35)
  ) * 7.0;
  vec2 md = px - u_mouse;
  float mr = max(length(md), 0.5);
  vec2 ripple = (md / mr) * exp(-mr*mr/26000.0) * 34.0 * u_hover
    + vec2(sin(mr*0.05 - t*2.0), cos(mr*0.05 - t*2.0)) * exp(-mr*mr/40000.0) * 6.0 * u_hover;
  vec2 p = px + flow + ripple;
  float s = max(u_res.x / u_img.x, u_res.y / u_img.y) * 1.35;
  vec2 disp = u_img * s;
  vec2 off = (u_res - disp) * 0.5;
  p.y += u_scroll * u_res.y * 0.2;
  vec2 iuv = clamp((p - off) / disp, 0.002, 0.998);
  vec3 col = texture2D(u_tex, iuv).rgb;
  gl_FragColor = vec4(col * a, a);
}
`;

const UNIFORMS = ['u_res', 'u_img', 'u_mouse', 'u_time', 'u_scroll', 'u_hover', 'u_tex', 'u_mask'];

export function createLiquid(band) {
  const canvas = band.querySelector('.footer-brand-gl');
  const textEl = band.querySelector('.footer-brand-text');
  const video = band.querySelector('.footer-brand-video');
  const poster = canvas?.dataset.poster || '';
  if (!canvas || !textEl || (!video && !poster)) return null;

  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;

  const controller = new AbortController();
  const { signal } = controller;
  const loc = {};
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const start = performance.now();
  let maskTex;
  let imgTex;
  let imgW = 0;
  let imgH = 0;
  let mouseX = -9999;
  let mouseY = -9999;
  let targetX = -9999;
  let targetY = -9999;
  let hover = 0;
  let targetHover = 0;
  let scroll = 0;
  let running = false;
  let visible = false;
  let paused = false;
  let shown = false;
  let failed = false;
  let rafId = 0;
  let resizeObserver = null;
  let intersectionObserver = null;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };

  const makeTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  };

  const setup = () => {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link failed');
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    UNIFORMS.forEach((name) => {
      loc[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(loc.u_tex, 0);
    gl.uniform1i(loc.u_mask, 1);
    maskTex = makeTexture();
    imgTex = makeTexture();
  };

  const stop = () => {
    running = false;
    cancelAnimationFrame(rafId);
  };

  const fail = () => {
    failed = true;
    stop();
    band.classList.remove('footer-brand--gl');
  };

  const drawMask = () => {
    const w = canvas.width;
    const h = canvas.height;
    const mask = document.createElement('canvas');
    mask.width = w;
    mask.height = h;
    const ctx = mask.getContext('2d');
    const style = getComputedStyle(textEl);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${parseFloat(style.letterSpacing || 0) * dpr}px`;
    ctx.font = `${style.fontWeight} ${parseFloat(style.fontSize) * dpr}px ${style.fontFamily}`;
    ctx.fillText(textEl.textContent.trim().toUpperCase(), w / 2, h / 2 + h * 0.07);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
  };

  const uploadSource = (source, w, h) => {
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imgTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      imgW = w;
      imgH = h;
    } catch (error) {
      fail();
    }
  };

  const resize = () => {
    const box = band.getBoundingClientRect();
    if (!box.width || !box.height) return;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    drawMask();
  };

  const frame = () => {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    if (!imgW) return;

    mouseX += (targetX - mouseX) * 0.09;
    mouseY += (targetY - mouseY) * 0.09;
    hover += (targetHover - hover) * 0.06;

    const box = band.getBoundingClientRect();
    const target = Math.max(-0.75, Math.min(0.75, 1 - 2 * ((box.top + box.height / 2) / window.innerHeight)));
    scroll += (target - scroll) * 0.12;

    if (video && video.readyState >= 2) uploadSource(video, video.videoWidth, video.videoHeight);
    if (failed) return;

    gl.uniform2f(loc.u_res, canvas.width, canvas.height);
    gl.uniform2f(loc.u_img, imgW, imgH);
    gl.uniform2f(loc.u_mouse, mouseX * dpr, canvas.height - mouseY * dpr);
    gl.uniform1f(loc.u_time, (performance.now() - start) / 1000);
    gl.uniform1f(loc.u_scroll, scroll);
    gl.uniform1f(loc.u_hover, hover);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!shown) {
      shown = true;
      band.classList.add('footer-brand--gl');
    }
  };

  const boot = () => {
    if (signal.aborted) return;
    resize();

    if (poster && !(video && video.readyState >= 2)) {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (!signal.aborted && !(video && video.readyState >= 2)) uploadSource(image, image.naturalWidth, image.naturalHeight);
      };
      image.src = poster;
    }

    band.addEventListener(
      'pointermove',
      (event) => {
        const box = band.getBoundingClientRect();
        targetX = event.clientX - box.left;
        targetY = event.clientY - box.top;
        if (mouseX < -999) {
          mouseX = targetX;
          mouseY = targetY;
        }
        targetHover = 1;
      },
      { signal }
    );
    band.addEventListener(
      'pointerleave',
      () => {
        targetHover = 0;
      },
      { signal }
    );

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(band);

    intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !running && !failed && !paused) {
        running = true;
        frame();
      }
      if (!visible && running) stop();
    });
    intersectionObserver.observe(band);
  };

  try {
    setup();
  } catch (error) {
    return null;
  }

  if (document.fonts?.ready) document.fonts.ready.then(boot);
  else boot();

  return {
    setPaused(value) {
      paused = value;
      if (paused) {
        stop();
      } else if (visible && !running && !failed) {
        running = true;
        frame();
      }
    },
    destroy() {
      controller.abort();
      stop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      band.classList.remove('footer-brand--gl');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
