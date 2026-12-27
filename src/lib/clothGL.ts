// Banner wave v2 (Derviş: the cloth really waves, the text stays readable on top). A small WebGL mesh warp: the
// banner picture is drawn on a grid that bends with two travelling waves, pinned at the crossbar (no motion there)
// and about 8 CSS px at the free lower edge; the slope of the wave shades the folds (light on one side, shadow on
// the other). The text is not in the texture: it stays in the DOM above the canvas, so it is always crisp.
// Scaffold on today's art (art-*.webp + the cloth colour through shade-*.webp); Astra's separate layers
// (design-lab/astra-banners-layers, coming) will replace the texture: cloth+trim+fringe warped, crossbar static.
// No WebGL → the caller keeps the static banner.

const VS = `
attribute vec2 aUv;
uniform float uT;      // seconds
uniform float uPin;    // v where the cloth leaves the crossbar
uniform vec2 uAmp;     // displacement amplitude in canvas units (x, y)
uniform float uPhase;  // per banner
uniform vec4 uMap;     // texture box inside the canvas: offset.xy, scale.xy (0..1)
varying vec2 vUv;
varying float vShade;
void main() {
  float w = clamp((aUv.y - uPin) / (1.0 - uPin), 0.0, 1.0);
  w = w * w * (3.0 - 2.0 * w);
  float p1 = 6.2831853 * (aUv.y * 1.15 - uT * 0.19) + uPhase;
  float p2 = 6.2831853 * (aUv.y * 2.05 + aUv.x * 0.55 - uT * 0.31) + uPhase * 1.7;
  float wave = sin(p1) + 0.38 * sin(p2);
  float slope = cos(p1) + 0.38 * 1.78 * cos(p2);
  vec2 d = vec2(uAmp.x * w * wave, uAmp.y * w * w * cos(p1 * 0.5 + 1.3));
  vShade = w * slope;
  vUv = aUv;
  vec2 pos = uMap.xy + aUv * uMap.zw + d;
  gl_Position = vec4(pos.x * 2.0 - 1.0, 1.0 - pos.y * 2.0, 0.0, 1.0);
}`;

const FS = `
precision mediump float;
uniform sampler2D uTex;
uniform float uShade;
varying vec2 vUv;
varying float vShade;
void main() {
  vec4 c = texture2D(uTex, vUv);
  // premultiplied alpha: shading scales the colour only
  float k = clamp(1.0 + uShade * vShade, 0.55, 1.35);
  gl_FragColor = vec4(c.rgb * k, c.a);
}`;

export type ClothOptions = {
  /** Where the cloth leaves the crossbar, as a fraction of the picture height. */
  pin: number;
  /** Lower-edge sway in CSS px (x) and lift (y). */
  ampPx: [number, number];
  /** Fold shading strength (0 = flat). */
  shade: number;
  phase: number;
  /** Device pixel ratio cap for the canvas. */
  dprCap: number;
};

export const CLOTH_DEFAULTS: ClothOptions = { pin: 0.19, ampPx: [8, 2], shade: 0.16, phase: 0, dprCap: 2 };

/** True when this browser can run the cloth (WebGL 1 with the features we use). */
export function webglOk(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl", { premultipliedAlpha: true }));
  } catch {
    return false;
  }
}

const loaded = new Map<string, Promise<HTMLImageElement>>();
const img = (src: string) => {
  if (!loaded.has(src))
    loaded.set(
      src,
      new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = src;
      }),
    );
  return loaded.get(src)!;
};

const textures = new Map<string, Promise<HTMLCanvasElement>>();
/**
 * Today's banner as one picture: art-i.webp with the cloth colour laid on through shade-i.webp (the same hard-light
 * the CSS uses). Cached per side and colour.
 */
export function bannerTexture(i: 0 | 1, cloth: string): Promise<HTMLCanvasElement> {
  const key = `${i}|${cloth}`;
  if (!textures.has(key))
    textures.set(
      key,
      Promise.all([img(`/banners/art-${i}.webp`), img(`/banners/shade-${i}.webp`)]).then(([art, shade]) => {
        const w = art.naturalWidth;
        const h = art.naturalHeight;
        const out = document.createElement("canvas");
        out.width = w;
        out.height = h;
        const g = out.getContext("2d")!;
        g.drawImage(art, 0, 0);
        const tint = document.createElement("canvas");
        tint.width = w;
        tint.height = h;
        const t = tint.getContext("2d")!;
        t.fillStyle = cloth;
        t.fillRect(0, 0, w, h);
        t.globalCompositeOperation = "hard-light";
        t.drawImage(shade, 0, 0, w, h);
        t.globalCompositeOperation = "destination-in";
        t.drawImage(shade, 0, 0, w, h);
        g.drawImage(tint, 0, 0);
        return out;
      }),
    );
  return textures.get(key)!;
}

/** A running cloth on one canvas. `margin` is the CSS px of room around the picture for the sway. */
export function startCloth(canvas: HTMLCanvasElement, picture: HTMLCanvasElement, box: { w: number; h: number; margin: number }, o: ClothOptions = CLOTH_DEFAULTS) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return null;
  const dpr = Math.min(o.dprCap, window.devicePixelRatio || 1);
  const cw = box.w + 2 * box.margin;
  const ch = box.h + 2 * box.margin;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // a grid of triangles: 18 columns × 40 rows (finer along the waves)
  const NX = 18;
  const NY = 40;
  const verts: number[] = [];
  for (let y = 0; y < NY; y++)
    for (let x = 0; x < NX; x++) {
      const u0 = x / NX, u1 = (x + 1) / NX, v0 = y / NY, v1 = (y + 1) / NY;
      verts.push(u0, v0, u1, v0, u0, v1, u1, v0, u1, v1, u0, v1);
    }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(prog, "aUv");
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1f(u("uPin"), o.pin);
  gl.uniform2f(u("uAmp"), o.ampPx[0] / cw, o.ampPx[1] / ch);
  gl.uniform1f(u("uPhase"), o.phase);
  gl.uniform1f(u("uShade"), o.shade);
  gl.uniform4f(u("uMap"), box.margin / cw, box.margin / ch, box.w / cw, box.h / ch);
  const uT = u("uT");
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let raf = 0;
  let running = false;
  const t0 = performance.now();
  const draw = (now: number) => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uT, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);
  };
  const loop = (now: number) => {
    draw(now);
    if (running) raf = requestAnimationFrame(loop);
  };
  draw(performance.now());
  return {
    play() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    },
    pause() {
      running = false;
      cancelAnimationFrame(raf);
    },
    /** Draws one frame at time t (s): for tests and films. */
    frame(t: number) {
      draw(t0 + t * 1000);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
