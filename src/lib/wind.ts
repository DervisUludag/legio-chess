// The breeze for the Vexilla banners: a direct port of Astra's design-lab/astra-banners-layers/wind.mjs
// (her reference films use exactly these functions). Time is in turns of the 6 s loop; distances are in
// 180-wide banner units (+y down). Returns displaced positions and a signed light adjustment.

const { sin, cos, PI } = Math;
const TAU = 2 * PI;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export type Hem = [number, number][];

export function hem(edge: Hem, x: number): number {
  if (x <= edge[0][0]) return edge[0][1];
  for (let k = 1; k < edge.length; k++) {
    const [u, v] = edge[k];
    const [a, b] = edge[k - 1];
    if (x <= u) return b + ((v - b) * (x - a)) / (u - a);
  }
  return edge[edge.length - 1][1];
}

export type Breeze = {
  /** Displaced [x, y, light] of a cloth point (fringe: with the thread flutter below the hem). hemY: hem(x), cached by the caller. */
  cloth(x: number, y: number, hemY: number, fringe?: boolean): [number, number, number];
  /** A rigid transform for a tassel: maps a point of its picture, plus a light value. */
  tassel(pivot: [number, number], low: boolean, hemAtPivot: number): { map: (u: number, v: number) => [number, number]; light: number };
};

export function breeze(appSide: number, turn: number): Breeze {
  const t = TAU * turn;
  const phase = appSide * 2.17;
  const strength = 0.91 + 0.09 * sin(t + phase);
  const cloth = (x: number, y: number, h: number, fringe = false): [number, number, number] => {
    const v = clamp01((y - 59) / (h - 59));
    const u = x - 90;
    const free = v ** 1.65;
    const lag = 3.2 * v + 0.48 * sin(u * 0.025 - 1.9 * v - t);
    const roll = (TAU * u) / 128 + lag - 2 * t + phase;
    const ripple = (TAU * u) / 66 + 5.1 * v - 3 * t + phase * 1.6 + 0.42 * sin(roll);
    const slow = t + phase - 3.9 * v + 0.006 * u;
    const dx = free * strength * (5.65 * sin(slow) + 1.9 * sin(roll + 0.7) + 0.54 * sin(ripple));
    const dy = free * strength * (3.95 * sin(roll) + 1.12 * sin(ripple + 0.52) - 0.85 + 0.85 * cos(slow));
    const fold = (TAU * u) / 84 + 3.7 * v - 2 * t + phase + 0.62 * sin(roll + 0.6);
    const light = v ** 0.72 * strength * (0.19 * cos(fold) + 0.094 * cos(2 * fold + 0.8) + 0.072 * cos(ripple + 0.4));
    const f = fringe ? clamp01((y - h - 1) / 10) ** 1.55 : 0;
    const flutter = 4 * t - (TAU * u) / 48 + phase;
    return [x + dx + f * (1.75 * sin(flutter) + 1.2 * cos(slow)), y + dy + f * 0.85 * cos(flutter), light];
  };
  const tassel = ([x, y]: [number, number], low: boolean, hp: number) => {
    const [px, py, light] = low ? cloth(x, y, hp) : [x, y, 0];
    const delay = phase + (x - 90) * 0.009;
    const angle = low
      ? 0.125 * sin(t + delay - 1.4) + 0.074 * sin(2 * t + delay - 1) + 0.04 * sin(3 * t + delay)
      : 0.091 * sin(2 * t + delay - 0.5) + 0.035 * sin(3 * t + delay + 0.4);
    const s = sin(angle);
    const c = cos(angle);
    return { map: (u: number, v: number): [number, number] => [px + c * (u - x) - s * (v - y), py + s * (u - x) + c * (v - y)], light: 0.5 * light + 0.035 * s };
  };
  return { cloth, tassel };
}
