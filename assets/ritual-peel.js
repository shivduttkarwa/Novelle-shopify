const VERTEX = [
  'attribute vec2 aPos;',
  'uniform vec4 uFrom;',
  'uniform vec4 uTo;',
  'uniform float uShow;',
  'uniform vec2 uViewport;',
  'varying vec2 vUv;',
  'varying vec2 vRectWH;',
  'void main(){',
  'vec2 p=aPos;',
  'float downBias=pow(p.y,1.35)*0.42;',
  'float cornerBias=(pow(p.y,1.6)+pow(1.0-p.x,1.4)*0.34)*0.35;',
  'float pw=1.0-downBias-cornerBias;',
  'float sr=smoothstep(pw*0.42,0.54+pw*0.42,uShow);',
  'vec4 rect=mix(uFrom,uTo,sr);',
  'rect.x+=mix(rect.z,0.0,cos(sr*6.2831853)*0.5+0.5)*0.055;',
  'rect.y+=(1.0-sr)*(1.0-p.y)*18.0;',
  'vec2 sp=rect.xy+p*rect.zw;',
  'float rot=(smoothstep(0.0,1.0,sr)-sr)*-1.08;',
  'vec2 ctr=rect.xy+rect.zw*0.5;',
  'vec2 rel=sp-ctr;',
  'float s=sin(rot);',
  'float c=cos(rot);',
  'rel=mat2(c,-s,s,c)*rel;',
  'sp=ctr+rel;',
  'vec2 clip=(sp/uViewport)*2.0-1.0;',
  'gl_Position=vec4(clip.x,-clip.y,0.0,1.0);',
  'vUv=p;',
  'vRectWH=rect.zw;',
  '}',
].join('');

const FRAGMENT = [
  'precision highp float;',
  'uniform sampler2D uTex;',
  'uniform float uImageAspect;',
  'uniform float uR0;',
  'uniform float uR1;',
  'uniform float uShow;',
  'varying vec2 vUv;',
  'varying vec2 vRectWH;',
  'void main(){',
  'float planeAspect=vRectWH.x/max(vRectWH.y,1.0);',
  'vec2 s=planeAspect>uImageAspect?vec2(1.0,uImageAspect/planeAspect):vec2(planeAspect/uImageAspect,1.0);',
  'vec2 uv=(vUv-0.5)*s+0.5;',
  'vec3 col=texture2D(uTex,uv).rgb;',
  'vec2 p=vUv*vRectWH;',
  'vec2 halfRes=vRectWH*0.5;',
  'float r=min(mix(uR0,uR1,uShow),min(halfRes.x,halfRes.y));',
  'vec2 q=abs(p-halfRes)-(halfRes-vec2(r));',
  'float d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;',
  'float a=1.0-smoothstep(-1.0,1.0,d);',
  'gl_FragColor=vec4(col*a,a);',
  '}',
].join('');

function coverDraw(ctx, img, dx, dy, dw, dh) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, dx, dy, dw, dh);
}

function drawText(ctx, el, cardRect) {
  if (!el) return;
  const cs = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  let text = el.textContent.replace(/\s+/g, ' ').trim();
  if (!text) return;
  if (cs.textTransform === 'uppercase') text = text.toUpperCase();

  const fontSize = parseFloat(cs.fontSize);
  let lineHeight = parseFloat(cs.lineHeight);
  if (!lineHeight || Number.isNaN(lineHeight)) lineHeight = fontSize * 1.2;
  const padLeft = parseFloat(cs.paddingLeft) || 0;
  const padRight = parseFloat(cs.paddingRight) || 0;
  const x = rect.left - cardRect.left + padLeft;
  const y = rect.top - cardRect.top + (parseFloat(cs.paddingTop) || 0);

  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${fontSize}px ${cs.fontFamily}`;
  if ('letterSpacing' in ctx && cs.letterSpacing !== 'normal') ctx.letterSpacing = cs.letterSpacing;
  ctx.textBaseline = 'alphabetic';

  const maxWidth = Math.max(10, el.clientWidth - padLeft - padRight);
  const lines = [];
  let line = '';
  text.split(' ').forEach((word) => {
    const probe = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(probe).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = probe;
    }
  });
  if (line) lines.push(line);

  lines.forEach((ln, i) => {
    const metrics = ctx.measureText(ln);
    const ascent = metrics.fontBoundingBoxAscent || metrics.actualBoundingBoxAscent;
    const descent = metrics.fontBoundingBoxDescent || metrics.actualBoundingBoxDescent;
    const measured = Number.isFinite(ascent) && Number.isFinite(descent) && ascent + descent > 0;
    const baseline = measured
      ? y + i * lineHeight + (lineHeight - ascent - descent) / 2 + ascent
      : y + i * lineHeight + (lineHeight + fontSize * 0.72) / 2 - fontSize * 0.08;
    ctx.fillStyle = cs.color;
    ctx.fillText(ln, x, baseline);
  });
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function drawRule(ctx, el, cardRect) {
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  ctx.fillStyle = window.getComputedStyle(el).backgroundColor;
  ctx.fillRect(rect.left - cardRect.left, rect.top - cardRect.top, rect.width, rect.height);
}

function drawBox(ctx, el, cardRect) {
  if (!el) return;
  const cs = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  const x = rect.left - cardRect.left;
  const y = rect.top - cardRect.top;
  const radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, rect.height / 2);
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, rect.width, rect.height, radius);
  else ctx.rect(x, y, rect.width, rect.height);
  if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') {
    ctx.fillStyle = cs.backgroundColor;
    ctx.fill();
  }
  const borderWidth = parseFloat(cs.borderTopWidth) || 0;
  if (borderWidth > 0) {
    ctx.strokeStyle = cs.borderTopColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();
  }
}

export function prepareIcon(kicker, onReady) {
  if (!kicker || kicker.themeIcon) return;
  const svg = kicker.querySelector('svg');
  if (!svg || typeof XMLSerializer === 'undefined') return;
  const rect = svg.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return;
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', Math.round(rect.width));
  clone.setAttribute('height', Math.round(rect.height));
  const markup = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, window.getComputedStyle(kicker).color);
  const img = new Image();
  img.addEventListener('load', () => onReady?.());
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  kicker.themeIcon = img;
}

function drawIcon(ctx, kicker, cardRect) {
  const img = kicker?.themeIcon;
  if (!img || !img.complete || !img.naturalWidth) return;
  const svg = kicker.querySelector('svg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  ctx.drawImage(img, rect.left - cardRect.left, rect.top - cardRect.top, rect.width, rect.height);
}

export function renderCard(card) {
  const cardRect = card.getBoundingClientRect();
  if (cardRect.width < 10 || cardRect.height < 10) return null;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cardRect.width * scale);
  canvas.height = Math.round(cardRect.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(scale, scale);

  const cardStyle = window.getComputedStyle(card);
  ctx.fillStyle = cardStyle.backgroundColor && cardStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cardStyle.backgroundColor : '#ffffff';
  ctx.fillRect(0, 0, cardRect.width, cardRect.height);

  const body = card.querySelector('.ritual-card-body');
  if (body) {
    const bodyRect = body.getBoundingClientRect();
    const bx = bodyRect.left - cardRect.left;
    const by = bodyRect.top - cardRect.top;
    const gradient = ctx.createRadialGradient(bx, by, 0, bx, by, Math.max(bodyRect.width * 1.2, bodyRect.height * 0.8));
    gradient.addColorStop(0, 'rgba(166, 94, 85, 0.06)');
    gradient.addColorStop(0.55, 'rgba(166, 94, 85, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(bx, by, bodyRect.width, bodyRect.height);
  }

  const img = card.querySelector('.ritual-card-media img');
  if (img && img.complete && img.naturalWidth) {
    const mediaRect = card.querySelector('.ritual-card-media').getBoundingClientRect();
    coverDraw(ctx, img, mediaRect.left - cardRect.left, mediaRect.top - cardRect.top, mediaRect.width, mediaRect.height);
  }

  const kicker = card.querySelector('.ritual-card-kicker');
  drawText(ctx, card.querySelector('.ritual-card-num'), cardRect);
  drawBox(ctx, kicker, cardRect);
  drawIcon(ctx, kicker, cardRect);
  drawText(ctx, card.querySelector('.ritual-card-title-main'), cardRect);
  drawText(ctx, card.querySelector('.ritual-card-title-alt'), cardRect);
  drawRule(ctx, card.querySelector('.ritual-card-rule'), cardRect);
  drawText(ctx, card.querySelector('.ritual-card-text'), cardRect);
  return canvas;
}

export function createPeel(canvas, count) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const segmentX = 128;
  const segmentY = 80;
  const vertices = [];
  const indices = [];
  for (let iy = 0; iy <= segmentY; iy++) {
    for (let ix = 0; ix <= segmentX; ix++) vertices.push(ix / segmentX, iy / segmentY);
  }
  for (let iy = 0; iy < segmentY; iy++) {
    for (let ix = 0; ix < segmentX; ix++) {
      const a = iy * (segmentX + 1) + ix;
      const b = a + 1;
      const c = a + segmentX + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {};
  [['from', 'uFrom'], ['to', 'uTo'], ['show', 'uShow'], ['viewport', 'uViewport'], ['imageAspect', 'uImageAspect'], ['r0', 'uR0'], ['r1', 'uR1']].forEach(([key, name]) => {
    uniforms[key] = gl.getUniformLocation(program, name);
  });

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const textures = Array.from({ length: count }, () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return { texture, aspect: 16 / 9, ready: false };
  });

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let viewW = 1;
  let viewH = 1;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    viewW = Math.round(rect.width) || document.documentElement.clientWidth || window.innerWidth;
    viewH = Math.round(rect.height) || document.documentElement.clientHeight || window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const clear = () => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  resize();
  const controller = new AbortController();
  window.addEventListener('resize', resize, { signal: controller.signal });

  return {
    upload(index, source) {
      const record = textures[index];
      if (!record || !source) return;
      try {
        record.aspect = source.width / Math.max(1, source.height);
        gl.bindTexture(gl.TEXTURE_2D, record.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        record.ready = true;
      } catch (error) {
        record.ready = false;
      }
    },
    isReady: (index) => Boolean(textures[index] && textures[index].ready),
    clear,
    draw(config) {
      const record = textures[config.imageIndex];
      clear();
      if (!record || !record.ready) return false;
      gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, record.texture);
      gl.uniform4f(uniforms.from, config.from.x, config.from.y, Math.max(1, config.from.w), Math.max(1, config.from.h));
      gl.uniform4f(uniforms.to, config.to.x, config.to.y, Math.max(1, config.to.w), Math.max(1, config.to.h));
      gl.uniform1f(uniforms.show, config.show);
      gl.uniform2f(uniforms.viewport, viewW, viewH);
      gl.uniform1f(uniforms.imageAspect, record.aspect);
      gl.uniform1f(uniforms.r0, Math.max(0, config.r0));
      gl.uniform1f(uniforms.r1, Math.max(0, config.r1));
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      return true;
    },
    destroy() {
      controller.abort();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
