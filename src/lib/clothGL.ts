// Banner wave v2 (Derviş: the cloth really waves, the text stays readable on top), built from Astra's separate
// layers (design-lab/astra-banners-layers → public/banners/wave/, scripts/wave-layers.mjs):
//   z -1 pick glow: today's soft radial glow image, warped with the cloth so it never parts from it
//   z 0  static: eagle, finials, poles, crossbar, sleeves (never moves)
//   z 5  top tassels: rotate about their pivots on the fixed cords
//   z 10 fringe: follows the hem, plus a flutter toward the thread tips
//   z 20 hem tassels: carried by the cloth, then rotated about the moving anchor
//   z 30 cloth (weave + trim): a 48 × 72 grid warped by Astra's breeze, lit by her fold guide
// The motion is her wind.mjs (src/lib/wind.ts), evaluated on the CPU per vertex per frame, so it matches her
// reference films. The text, emblem and pick state stay in the DOM above the canvas. No WebGL, reduced motion, the
// setting off or a lost context → the caller shows today's still banner.
import { breeze, hem, type Hem } from "./wind";

type LayerInfo = { bbox: [number, number, number, number]; pivot: [number, number]; parent: string; z: number };
export type WaveManifest = {
  canvas: [number, number];
  k: number;
  sides: Record<"red" | "blue", { appSide: number; hem: Hem; layers: Record<string, LayerInfo> }>;
};
export type Side = "red" | "blue";
const DRAW = ["static", "tassel-top-left", "tassel-top-right", "fringe", "tassel-hem-left", "tassel-hem-right", "cloth-blank"] as const;
const BASE = "/banners/wave/";

/** True when this browser can run the cloth (WebGL 1). */
export function webglOk(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl"));
  } catch {
    return false;
  }
}

let manifest: Promise<WaveManifest> | null = null;
export const loadManifest = () => (manifest ??= fetch(`${BASE}layers.json`).then((r) => r.json() as Promise<WaveManifest>));

const images = new Map<string, Promise<HTMLImageElement>>();
const img = (src: string) => {
  if (!images.has(src))
    images.set(
      src,
      new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = src;
      }),
    );
  return images.get(src)!;
};
/** The layer pictures of one side (cached; both themes use the same textures). */
export const loadSide = (side: Side) =>
  Promise.all([
    ...[...DRAW, "shading"].map((id) => img(`${BASE}${side}/${id}.webp`).then((i) => [id, i] as const)),
    img(`/banners/glow-${side === "red" ? 0 : 1}.webp`).then((i) => ["glow", i] as const),
  ]).then((l) => Object.fromEntries(l) as Record<string, HTMLImageElement>);

/** The pick glow's box in banner units (scripts/banner-art.mjs GLOW [-128, 118, 256, 352] minus the art origin). */
export const GLOW_BOX: [number, number, number, number] = [-38, -18, 256, 352];
/** Canvas room around the banner (units): the glow's reach plus the sway, so nothing is ever clipped into a box. */
export const ROOM_UNITS = 50;

const VS = `
attribute vec2 aPos;    // banner units
attribute vec2 aUv;
attribute vec2 aGuide;
attribute float aLight;
uniform vec4 uMap;      // scale.xy (units → clip), offset.xy
varying vec2 vUv;
varying vec2 vGuide;
varying float vLight;
void main() {
  vUv = aUv; vGuide = aGuide; vLight = aLight;
  gl_Position = vec4(aPos * uMap.xy + uMap.zw, 0.0, 1.0);
}`;
const FS = `
precision mediump float;
uniform sampler2D uTex;
uniform sampler2D uGuide;
uniform float uUseGuide;
uniform float uAlpha;
varying vec2 vUv;
varying vec2 vGuide;
varying float vLight;
void main() {
  vec4 c = texture2D(uTex, vUv);
  float f = 0.62;  // metallic trim outside the weave
  if (uUseGuide > 0.5) {
    vec4 g = texture2D(uGuide, vGuide);
    f = mix(0.62, 0.78 + 0.42 * g.r, g.a);
  }
  gl_FragColor = vec4(c.rgb * (1.0 + vLight * f), c.a) * uAlpha;
}`;

type Mesh = {
  id: string;
  kind: "rigid" | "cloth" | "fringe" | "glow";
  rest: Float32Array; // x, y per vertex (banner units)
  hemY: Float32Array; // per vertex (cloth / fringe)
  dyn: Float32Array; // x, y, light per vertex (this frame)
  dynBuf: WebGLBuffer;
  statBuf: WebGLBuffer; // u, v, gu, gv
  idx: WebGLBuffer;
  count: number;
  tex: WebGLTexture;
  low?: boolean;
  pivot?: [number, number];
};

/** A running cloth on one canvas. box: the banner's CSS size; margin: CSS px of room around it for the sway. */
export function startCloth(canvas: HTMLCanvasElement, man: WaveManifest, side: Side, pics: Record<string, HTMLImageElement>, box: { w: number; h: number; margin: number }, dprCap = 2) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: true });
  if (!gl) return null;
  const S = man.sides[side];
  const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
  const cw = box.w + 2 * box.margin;
  const ch = box.h + 2 * box.margin;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
  const unit = box.w / man.canvas[0]; // CSS px per banner unit

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const loc = { pos: gl.getAttribLocation(prog, "aPos"), uv: gl.getAttribLocation(prog, "aUv"), guide: gl.getAttribLocation(prog, "aGuide"), light: gl.getAttribLocation(prog, "aLight") };
  const uni = (n: string) => gl.getUniformLocation(prog, n);
  // banner units → clip space (y down)
  gl.uniform4f(uni("uMap"), (2 * unit) / cw, (-2 * unit) / ch, (2 * box.margin) / cw - 1, 1 - (2 * box.margin) / ch);
  gl.uniform1i(uni("uTex"), 0);
  gl.uniform1i(uni("uGuide"), 1);
  const uUseGuide = uni("uUseGuide");

  const texture = (im: HTMLImageElement, premultiply: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const guideTex = texture(pics["shading"], false); // data, not colour: straight values
  const g = S.layers["shading"].bbox;

  const mesh = (id: string, kind: Mesh["kind"], nx: number, ny: number): Mesh => {
    const L = id === "glow" ? { bbox: GLOW_BOX, parent: "cloth", pivot: [90, 59] as [number, number] } : S.layers[id];
    const [bx, by, bw, bh] = L.bbox;
    const n = (nx + 1) * (ny + 1);
    const rest = new Float32Array(n * 2);
    const hemY = new Float32Array(n);
    const stat = new Float32Array(n * 4);
    for (let j = 0, k = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++, k++) {
        const x = bx + (bw * i) / nx;
        const y = by + (bh * j) / ny;
        rest[2 * k] = x;
        rest[2 * k + 1] = y;
        hemY[k] = hem(S.hem, x);
        stat.set([i / nx, j / ny, (x - g[0]) / g[2], (y - g[1]) / g[3]], 4 * k);
      }
    const idx: number[] = [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
      }
    const statBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, statBuf);
    gl.bufferData(gl.ARRAY_BUFFER, stat, gl.STATIC_DRAW);
    const ib = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const dynBuf = gl.createBuffer()!;
    const dyn = new Float32Array(n * 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
    return { id, kind, rest, hemY, dyn, dynBuf, statBuf, idx: ib, count: idx.length, tex: texture(pics[id], true), low: L.parent === "cloth", pivot: L.pivot };
  };
  const meshes: Mesh[] = [
    mesh("glow", "glow", 24, 34),
    ...DRAW.map((id) => (id === "cloth-blank" ? mesh(id, "cloth", 48, 72) : id === "fringe" ? mesh(id, "fringe", 48, 10) : mesh(id, "rigid", 1, 1))),
  ];
  const uAlpha = uni("uAlpha");
  // the pick glow's strength, eased toward its target (0 when not picked)
  let glow = 0;
  let glowTarget = 0;
  let glowFrom = 0;
  let glowAt = 0;
  const GLOW_MS = 250;

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, guideTex);

  const draw = (turn: number) => {
    const b = breeze(S.appSide, turn);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const now = performance.now();
    glow = glowAt ? glowFrom + (glowTarget - glowFrom) * Math.min(1, (now - glowAt) / GLOW_MS) : glowTarget;
    for (const m of meshes) {
      const { rest, dyn, hemY } = m;
      const n = hemY.length;
      if (m.kind === "glow") {
        if (glow <= 0.001) continue;
        // the halo follows the nearest cloth point, so it moves with the cloth and fades to still at the crossbar
        for (let k = 0; k < n; k++) {
          const x = rest[2 * k];
          const y = rest[2 * k + 1];
          const cx = x < 16 ? 16 : x > 163 ? 163 : x;
          const cy = y < 59 ? 59 : y > 290 ? 290 : y;
          const p = b.cloth(cx, cy, hem(S.hem, cx));
          dyn[3 * k] = x + p[0] - cx;
          dyn[3 * k + 1] = y + p[1] - cy;
          dyn[3 * k + 2] = 0;
        }
      } else if (m.kind === "rigid") {
        if (m.id === "static") {
          for (let k = 0; k < n; k++) dyn.set([rest[2 * k], rest[2 * k + 1], 0], 3 * k);
        } else {
          const tr = b.tassel(m.pivot!, Boolean(m.low), hem(S.hem, m.pivot![0]));
          for (let k = 0; k < n; k++) {
            const [x, y] = tr.map(rest[2 * k], rest[2 * k + 1]);
            dyn[3 * k] = x;
            dyn[3 * k + 1] = y;
            dyn[3 * k + 2] = tr.light;
          }
        }
      } else {
        const fringe = m.kind === "fringe";
        for (let k = 0; k < n; k++) {
          const p = b.cloth(rest[2 * k], rest[2 * k + 1], hemY[k], fringe);
          dyn[3 * k] = p[0];
          dyn[3 * k + 1] = p[1];
          dyn[3 * k + 2] = p[2];
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, m.dynBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn);
      gl.enableVertexAttribArray(loc.pos);
      gl.vertexAttribPointer(loc.pos, 2, gl.FLOAT, false, 12, 0);
      gl.enableVertexAttribArray(loc.light);
      gl.vertexAttribPointer(loc.light, 1, gl.FLOAT, false, 12, 8);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.statBuf);
      gl.enableVertexAttribArray(loc.uv);
      gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(loc.guide);
      gl.vertexAttribPointer(loc.guide, 2, gl.FLOAT, false, 16, 8);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, m.tex);
      gl.uniform1f(uUseGuide, m.kind === "cloth" ? 1 : 0);
      gl.uniform1f(uAlpha, m.kind === "glow" ? glow : 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }
  };

  // elapsed time, kept across pauses so the wind resumes where it stopped
  let acc = 0;
  let since = 0;
  let raf = 0;
  let running = false;
  const LOOP = 6000;
  let lastTurn = 0;
  const loop = (now: number) => {
    lastTurn = ((acc + now - since) % LOOP) / LOOP;
    draw(lastTurn);
    if (running) raf = requestAnimationFrame(loop);
  };
  draw(0);
  // while paused, a glow change still animates (a few frames on the paused pose)
  const fadeWhilePaused = () => {
    if (running) return;
    // checked before drawing, so the last frame drawn is the finished fade
    const more = glowAt > 0 && performance.now() - glowAt < GLOW_MS;
    draw(lastTurn);
    if (more) requestAnimationFrame(fadeWhilePaused);
  };
  return {
    gl,
    play() {
      if (running) return;
      running = true;
      since = performance.now();
      raf = requestAnimationFrame(loop);
    },
    pause() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
      acc += performance.now() - since;
      // a pick fade still in progress finishes on the paused pose
      if (glowAt > 0 && performance.now() - glowAt < GLOW_MS) requestAnimationFrame(fadeWhilePaused);
    },
    /** Draws the frame at t seconds (tests and films). */
    frame(t: number) {
      lastTurn = ((t * 1000) % LOOP) / LOOP;
      draw(lastTurn);
    },
    /** The pick glow's strength (0 = off, 1 = full); eases over 250 ms. instant: no easing (first frame, tests). */
    setGlow(target: number, instant = false) {
      glowFrom = instant ? target : glow;
      glowTarget = target;
      glowAt = instant ? 0 : performance.now();
      if (instant) glow = target;
      if (!running) fadeWhilePaused();
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
