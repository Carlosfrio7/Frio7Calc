// Primitivas de dibujo (coches, personas, bocadillos, fondo...). Port de anim.py.
import {Cr, RGB} from './cairo';

export const W = 1920;
export const H = 1080;
export const EL = 765, WL = 535, BAY = 945, REC = 935;
export const PI = Math.PI;

/** Estado global del render actual (vertical / escala de bocadillos). */
export const S = {vert: false, bs: 1};

export const CREAM: RGB = [1, 0.973, 0.925];
export const INK: RGB = [0.12, 0.14, 0.2];
export const RED: RGB = [0.88, 0.22, 0.24];
export const GREEN: RGB = [0.13, 0.62, 0.36];
export const ORANGE: RGB = [0.97, 0.45, 0.1];
export const WHITE: RGB = [1, 1, 1];

const hexc = (h: string): RGB => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;
const CARS_HEX: Record<string, string> = {
  red: 'e5484d', blue: '3e7bfa', yellow: 'f5c542', green: '30a46c', purple: '8e4ec6', orange: 'f76b15',
  teal: '12a594', white: 'eeeeee', grey: '8b8d98', navy: '2f3e6b', pink: 'e93d82', brown: 'a0703c',
};
export const CARS: Record<string, RGB> = Object.fromEntries(Object.entries(CARS_HEX).map(([k, v]) => [k, hexc(v)]));
export const col = (c: string | RGB): RGB => (typeof c === 'string' ? CARS[c] : c);

// ---------------- helpers ----------------
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (u: number) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const seg = (t: number, a: number, b: number) => (b > a ? smooth((t - a) / (b - a)) : t >= b ? 1 : 0);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const mix = (a: RGB, b: RGB, u: number): RGB => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

type Ease = 'e' | 'l' | 'i' | 'o';
const EASE: Record<Ease, (u: number) => number> = {
  e: smooth, l: (u) => clamp(u), i: (u) => clamp(u) ** 2, o: (u) => 1 - (1 - clamp(u)) ** 2,
};
/** Fotograma clave: [tiempo, x, y, ángulo?, modo?]. */
export type Key = readonly [number, number, number, ...(number | Ease)[]];
const nums = (k: Key) => (k as readonly unknown[]).slice(1).filter((v) => typeof v === 'number') as number[];
const modeOf = (k: Key): Ease => {
  const l = (k as readonly unknown[])[k.length - 1];
  return typeof l === 'string' ? (l as Ease) : 'e';
};
export function kf(t: number, keys: readonly Key[]): number[] {
  if (t <= keys[0][0]) return nums(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i], k1 = keys[i + 1];
    if (t <= k1[0]) {
      const u = EASE[modeOf(k1)]((t - k0[0]) / (k1[0] - k0[0]));
      const a = nums(k0), b = nums(k1);
      return a.map((v, j) => lerp(v, b[j], u));
    }
  }
  return nums(keys[keys.length - 1]);
}
export function walk(t: number, keys: readonly Key[], def = 0): [number, number, number, boolean] {
  const [x, y] = kf(t, keys);
  let ang = def, moving = false;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i], k1 = keys[i + 1];
    const dx = k1[1] - k0[1], dy = k1[2] - k0[2];
    if (Math.abs(dx) + Math.abs(dy) > 1 && k0[0] <= t) {
      ang = (Math.atan2(dx, -dy) * 180) / PI;
      if (t <= k1[0]) moving = true;
    }
  }
  return [x, y, ang, moving];
}

export function rrect(c: Cr, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  c.newSubPath();
  c.arc(x + w - r, y + r, r, -PI / 2, 0);
  c.arc(x + w - r, y + h - r, r, 0, PI / 2);
  c.arc(x + r, y + h - r, r, PI / 2, PI);
  c.arc(x + r, y + r, r, PI, 1.5 * PI);
  c.closePath();
}

// ---------------- recursos ----------------
let LOGO: HTMLImageElement | null = null;
export const setLogo = (img: HTMLImageElement) => { LOGO = img; };

export function logoCard(c: Cr, cx: number, cy: number, size: number, alpha = 1) {
  c.save(); c.pushGroup();
  rrect(c, cx - size / 2 + 5, cy - size / 2 + 7, size, size, size * 0.1); c.setSourceRgba(0, 0, 0, 0.18); c.fill();
  rrect(c, cx - size / 2, cy - size / 2, size, size, size * 0.1); c.setSourceRgb(1, 1, 1); c.fill();
  const k = (size * 0.9) / 250;
  c.translate(cx - 125 * k, cy - 125 * k); c.scale(k, k);
  if (LOGO) { c.ctx.imageSmoothingQuality = 'high'; c.ctx.drawImage(LOGO, 0, 0); }
  c.popGroupToSource(); c.paintWithAlpha(alpha); c.restore();
}

export const FONT = 'Poppins, sans-serif';
export function font(c: Cr, size: number, weight: 'bold' | 'reg' | 'med' = 'bold') {
  c.setFont(`${weight === 'bold' ? 700 : weight === 'med' ? 600 : 400} ${size}px ${FONT}`);
}
export const textW = (c: Cr, s: string) => c.textWidth(s);

export function text(c: Cr, s: string, x: number, y: number, size: number, color: RGB = INK,
  weight: 'bold' | 'reg' | 'med' = 'bold', align: 'l' | 'c' | 'r' = 'l', alpha = 1) {
  font(c, size, weight);
  const w = c.textWidth(s);
  if (align === 'c') x -= w / 2; else if (align === 'r') x -= w;
  c.setSourceRgba(color[0], color[1], color[2], alpha);
  c.ctx.textBaseline = 'alphabetic';
  c.ctx.fillText(s, x, y);
  return w;
}

export function wrap(c: Cr, s: string, maxw: number, size: number, weight: 'bold' | 'reg' | 'med' = 'reg') {
  font(c, size, weight);
  const lines: string[] = [];
  for (const para of s.split('\n')) {
    let cur = '';
    for (const word of para.split(' ')) {
      const tr = (cur + ' ' + word).trim();
      if (c.textWidth(tr) > maxw && cur) { lines.push(cur); cur = word; } else cur = tr;
    }
    lines.push(cur);
  }
  return lines;
}

// ---------------- coches y personas ----------------
export type CarOpts = {haz?: boolean; scale?: number; alpha?: number; brake?: number};

export function car(c: Cr, x: number, y: number, ang: number, color: string | RGB, t = 0, o: CarOpts = {}) {
  const {haz = false, scale = 1, brake = 0} = o;
  const cl = col(color);
  c.save(); c.translate(x, y); c.rotate((ang * PI) / 180); c.scale(scale, scale);
  const w = 96, h = 180;
  rrect(c, -w / 2 + 7, -h / 2 + 9, w, h, 24); c.setSourceRgba(0, 0, 0, 0.28); c.fill();
  for (const sx of [-1, 1]) {
    rrect(c, sx * (w / 2 + 5) - 7, -38, 14, 10, 4);
    const m = mix(cl, [0, 0, 0], 0.35); c.setSourceRgb(...m); c.fill();
  }
  rrect(c, -w / 2, -h / 2, w, h, 24); c.setSourceRgb(...cl); c.fillPreserve();
  c.setSourceRgb(...mix(cl, [0, 0, 0], 0.3)); c.setLineWidth(3); c.stroke();
  // parabrisas
  c.moveTo(-40, -50); c.lineTo(40, -50); c.lineTo(33, -18); c.lineTo(-33, -18); c.closePath();
  c.setSourceRgb(0.15, 0.2, 0.28); c.fill();
  c.moveTo(-30, -46); c.lineTo(-8, -46); c.lineTo(-20, -24); c.lineTo(-28, -24); c.closePath();
  c.setSourceRgba(1, 1, 1, 0.25); c.fill();
  // techo
  rrect(c, -34, -18, 68, 58, 10); c.setSourceRgb(...mix(cl, [1, 1, 1], 0.18)); c.fill();
  // luneta
  c.moveTo(-33, 42); c.lineTo(33, 42); c.lineTo(38, 62); c.lineTo(-38, 62); c.closePath();
  c.setSourceRgb(0.15, 0.2, 0.28); c.fill();
  // luces
  for (const sx of [-1, 1]) {
    c.save(); c.translate(sx * 30, -h / 2 + 5); c.scale(1, 0.55); c.arc(0, 0, 11, 0, 2 * PI); c.restore();
    c.setSourceRgb(1, 0.97, 0.8); c.fill();
    rrect(c, sx * 30 - 11, h / 2 - 8, 22, 7, 3); c.setSourceRgb(0.85, 0.1, 0.12); c.fill();
    if (brake > 0.01) { // luces de freno encendidas
      c.arc(sx * 30, h / 2 - 4, 22, 0, 2 * PI); c.setSourceRgba(1, 0.2, 0.2, 0.38 * brake); c.fill();
      rrect(c, sx * 30 - 11, h / 2 - 8, 22, 7, 3); c.setSourceRgba(1, 0.45, 0.4, brake); c.fill();
    }
  }
  if (haz && (t * 2.2) % 1 < 0.5) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      c.arc(sx * 44, sy * 80, 12, 0, 2 * PI); c.setSourceRgba(1, 0.6, 0, 0.95); c.fill();
      c.arc(sx * 44, sy * 80, 22, 0, 2 * PI); c.setSourceRgba(1, 0.6, 0, 0.35); c.fill();
    }
  }
  c.restore();
}

export const SKINS: RGB[] = [[0.98, 0.84, 0.7], [0.87, 0.67, 0.5], [0.62, 0.43, 0.3], [0.95, 0.78, 0.62]];
export const HAIRS: RGB[] = [[0.2, 0.13, 0.08], [0.55, 0.35, 0.15], [0.1, 0.1, 0.1], [0.85, 0.65, 0.3], [0.45, 0.2, 0.1]];

export type PersonOpts = {kid?: boolean; moving?: boolean; skin?: number; hair?: number; bag?: string};
export function person(c: Cr, x: number, y: number, ang: number, shirtC: string | RGB, t = 0, o: PersonOpts = {}) {
  const {kid = false, moving = false, skin = 0, hair = 0, bag} = o;
  const shirt = col(shirtC);
  const s = kid ? 0.72 : 1;
  c.save(); c.translate(x, y); c.rotate((ang * PI) / 180); c.scale(s, s);
  c.arc(4, 6, 27, 0, 2 * PI); c.setSourceRgba(0, 0, 0, 0.18); c.fill();
  if (moving) {
    const ph = Math.sin(t * 14);
    for (const [sx, sg] of [[-1, 1], [1, -1]]) {
      c.save(); c.translate(sx * 10, -14 * ph * sg); c.scale(0.7, 1); c.arc(0, 0, 9, 0, 2 * PI); c.restore();
      c.setSourceRgb(0.2, 0.2, 0.25); c.fill();
    }
  }
  if (kid) { rrect(c, -18, 6, 36, 24, 8); c.setSourceRgb(...(bag ? CARS[bag] : CARS.orange)); c.fill(); }
  c.save(); c.scale(1, 0.55); c.arc(0, 0, 28, 0, 2 * PI); c.restore();
  c.setSourceRgb(...shirt); c.fillPreserve(); c.setSourceRgb(...mix(shirt, [0, 0, 0], 0.3)); c.setLineWidth(2); c.stroke();
  const sk = SKINS[skin % 4], hr = HAIRS[hair % 5];
  for (const sx of [-1, 1]) { c.arc(sx * 27, -4, 7, 0, 2 * PI); c.setSourceRgb(...sk); c.fill(); }
  c.arc(0, -1, 14, 0, 2 * PI); c.setSourceRgb(...sk); c.fill();
  c.arc(0, -1, 14, -0.15, PI + 0.15); c.setSourceRgb(...hr); c.fill();
  c.arc(0, 1, 13, 0, PI); c.fill();
  c.restore();
}

// ---------------- bocadillos y efectos ----------------
export function pop(t: number, t0: number, t1: number, fade = 0.25): [number, number] {
  if (t < t0 || t > t1) return [0, 0];
  const u = (t - t0) / 0.3;
  let sc = u < 1 ? 1 + 0.25 * Math.sin(clamp(u) * PI) : 1;
  if (u < 0.4) sc *= clamp(u * 2.5) ** 0.5;
  const a = clamp((t1 - t) / fade);
  return [Math.max(sc, 0.01), a];
}

export function bubble(c: Cr, t: number, t0: number, t1: number, x: number, y: number, s: string,
  ax: number, ay: number, size = 28, bg: RGB = WHITE, fg: RGB = INK, border: RGB = INK) {
  const [sc, a] = pop(t, t0, t1);
  if (a <= 0) return;
  size *= S.bs;
  font(c, size, 'bold');
  const lines = s.split('\n');
  const tw = Math.max(...lines.map((l) => c.textWidth(l)));
  const lh = size * 1.25;
  const bw = tw + 44, bh = lh * lines.length + 26;
  const lo = S.vert ? 135 : 10;
  x = clamp(x, lo + bw / 2, 1395 - bw / 2);
  c.save(); c.translate(x, y); c.scale(sc, sc); c.pushGroup();
  const tx = (ax - x) / sc, ty = (ay - y) / sc;
  c.moveTo(-16, 0); c.lineTo(16, 0); c.lineTo(tx, ty); c.closePath();
  c.setSourceRgb(...bg); c.fillPreserve(); c.setSourceRgb(...border); c.setLineWidth(3); c.stroke();
  rrect(c, -bw / 2, -bh / 2, bw, bh, 22); c.setSourceRgb(...bg); c.fillPreserve();
  c.setSourceRgb(...border); c.setLineWidth(3); c.stroke();
  c.moveTo(-14, 0); c.lineTo(14, 0); c.lineTo(tx * 0.2, ty * 0.2); c.closePath(); c.setSourceRgb(...bg); c.fill();
  lines.forEach((l, i) => text(c, l, 0, -bh / 2 + 13 + size * 0.95 + i * lh, size, fg, 'bold', 'c'));
  c.popGroupToSource(); c.paintWithAlpha(a); c.restore();
}

export function horn(c: Cr, t: number, t0: number, x: number, y: number, label = '¡PIII!', dur = 1.0) {
  if (!(t0 <= t && t < t0 + dur)) return;
  const u = (t - t0) / dur;
  const sc = 0.4 + 0.75 * smooth(u * 4) - 0.1 * smooth((u - 0.3) * 3);
  const a = u < 0.7 ? 1 : (1 - u) / 0.3;
  c.save(); c.translate(x, y); c.scale(sc, sc); c.rotate(-0.12 + 0.05 * Math.sin(t * 40));
  const n = 14;
  for (let i = 0; i <= 2 * n; i++) {
    const r = i % 2 === 0 ? 82 : 58, an = (i * PI) / n;
    const px = r * Math.cos(an) * 1.25, py = r * Math.sin(an);
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.setSourceRgba(1, 0.87, 0.2, a); c.fillPreserve();
  c.setSourceRgba(...RED, a); c.setLineWidth(5); c.stroke();
  text(c, label, 0, 13, 36, RED, 'bold', 'c', a);
  c.restore();
}

export function heart(c: Cr, x: number, y: number, size: number, color: RGB = [0.93, 0.25, 0.4], alpha = 1) {
  c.save(); c.translate(x, y); c.scale(size / 40, size / 40);
  c.moveTo(0, 14);
  c.curveTo(-30, -6, -22, -34, 0, -18);
  c.curveTo(22, -34, 30, -6, 0, 14);
  c.closePath(); c.setSourceRgba(...color, alpha); c.fillPreserve();
  c.setSourceRgba(1, 1, 1, alpha); c.setLineWidth(3); c.stroke();
  c.restore();
}

export function heartPop(c: Cr, t: number, t0: number, x: number, y: number) {
  if (t0 <= t && t < t0 + 1.4) {
    const u = (t - t0) / 1.4;
    heart(c, x, y - 60 * u, 50 + 30 * smooth(u * 3), undefined, u < 0.6 ? 1 : (1 - u) / 0.4);
  }
}

export function pill(c: Cr, x: number, y: number, s: string, bg: RGB, fg: RGB = WHITE, size = 26, alpha = 1, sc = 1) {
  font(c, size, 'bold');
  const w = c.textWidth(s) + 36, h = size + 22;
  c.save(); c.translate(x, y); c.scale(sc, sc); c.pushGroup();
  rrect(c, -w / 2 + 3, -h / 2 + 4, w, h, h / 2); c.setSourceRgba(0, 0, 0, 0.25); c.fill();
  rrect(c, -w / 2, -h / 2, w, h, h / 2); c.setSourceRgb(...bg); c.fill();
  text(c, s, 0, size * 0.36, size, fg, 'bold', 'c');
  c.popGroupToSource(); c.paintWithAlpha(alpha); c.restore();
}

export function pillPop(c: Cr, t: number, t0: number, t1: number, x: number, y: number, s: string, bg: RGB,
  fg: RGB = WHITE, size = 26) {
  const [sc, a] = pop(t, t0, t1);
  if (a > 0) pill(c, x, y, s, bg, fg, size * S.bs, a, sc);
}

export function checkIcon(c: Cr, x: number, y: number, r: number, good: boolean, alpha = 1, sc = 1) {
  c.save(); c.translate(x, y); c.scale(sc, sc);
  c.arc(0, 0, r, 0, 2 * PI); c.setSourceRgba(...(good ? GREEN : RED), alpha); c.fill();
  c.setSourceRgba(1, 1, 1, alpha); c.setLineWidth(r * 0.22); c.setLineCap('round');
  if (good) { c.moveTo(-r * 0.42, 0); c.lineTo(-r * 0.1, r * 0.32); c.lineTo(r * 0.45, -r * 0.35); }
  else {
    const k = r * 0.36;
    c.moveTo(-k, -k); c.lineTo(k, k); c.moveTo(k, -k); c.lineTo(-k, k);
  }
  c.stroke(); c.restore();
}

export function ring(c: Cr, t: number, x: number, y: number, w: number, h: number, color: RGB, t0 = 0, ang = 0) {
  if (t < t0) return;
  const a = 0.55 + 0.45 * Math.sin((t - t0) * 6);
  c.save(); c.translate(x, y); c.rotate((ang * PI) / 180);
  rrect(c, -w / 2, -h / 2, w, h, 26); c.setSourceRgba(...color, a); c.setLineWidth(7);
  c.setDash([18, 10], -(t * 40) % 28); c.stroke(); c.restore();
}

export function stopwatch(c: Cr, x: number, y: number, secs: number, bg: RGB = RED) {
  const s = `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
  font(c, 30, 'bold');
  const w = c.textWidth(s) + 80, h = 54;
  rrect(c, x - w / 2, y - h / 2, w, h, 27); c.setSourceRgb(...bg); c.fill();
  const cx = x - w / 2 + 30;
  c.arc(cx, y + 2, 13, 0, 2 * PI); c.setSourceRgb(1, 1, 1); c.setLineWidth(4); c.stroke();
  c.rectangle(cx - 4, y - 18, 8, 5); c.fill();
  const an = (secs / 60) * 2 * PI;
  c.moveTo(cx, y + 2); c.lineTo(cx + 9 * Math.sin(an), y + 2 - 9 * Math.cos(an)); c.setLineWidth(3); c.stroke();
  text(c, s, x + 18, y + 11, 30, WHITE, 'bold', 'c');
}

/** Coche que sigue fotogramas clave; enciende las luces de freno al decelerar. */
export function drive(c: Cr, t: number, keys: readonly Key[], color: string | RGB, haz = false) {
  const [x, y, a] = kf(t, keys);
  const sp = (tt: number) => { const p = kf(tt, keys), q = kf(tt + 0.05, keys); return Math.hypot(q[0] - p[0], q[1] - p[1]); };
  const s0 = sp(t - 0.15), s1 = sp(t + 0.02);
  const braking = s0 > 2 && s1 < s0 * 0.85 ? 1 : 0;
  car(c, x, y, a, color, t, {haz, brake: braking});
}

// ---------------- fondo ----------------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let BG: HTMLCanvasElement | null = null;
const GRAVEL_PARKED: [number, string][] = [[120, 'grey'], [600, 'white'], [840, 'brown']];

function buildBg() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = new Cr(cv.getContext('2d')!, W, H);
  const r = rng(7);
  const uni = (a: number, b: number) => a + (b - a) * r();
  c.setSourceRgb(0.55, 0.74, 0.42); c.paintColor(0.55, 0.74, 0.42);
  for (let i = 0; i < 14; i++) {
    const y = 40 + i * 78 + uni(-10, 10);
    for (const [rad, cl] of [[48, [0.3, 0.52, 0.28]], [34, [0.38, 0.62, 0.33]]] as [number, number[]][]) {
      c.arc(70 + uni(-12, 12), y, rad, 0, 2 * PI); c.setSourceRgb(cl[0], cl[1], cl[2]); c.fill();
    }
  }
  c.rectangle(140, 0, 262, H); c.setSourceRgb(0.82, 0.74, 0.6); c.fill();
  for (let i = 0; i < 4000; i++) {
    const x = uni(140, 402), y = uni(0, H), g = uni(0.55, 0.95);
    c.arc(x, y, uni(1, 2.6), 0, 2 * PI); c.setSourceRgba(g, g * 0.92, g * 0.8, 0.8); c.fill();
  }
  for (let i = 0; i < 10; i++) {
    const y = 60 + i * 120;
    rrect(c, 150, y - 5, 240, 10, 4); c.setSourceRgb(0.55, 0.38, 0.22); c.fill();
  }
  c.rectangle(402, 0, 18, H); c.setSourceRgb(0.78, 0.78, 0.76); c.fill();
  c.rectangle(420, 0, 460, H); c.setSourceRgb(0.29, 0.31, 0.35); c.fill();
  for (let i = 0; i < 1500; i++) {
    c.rectangle(uni(420, 880), uni(0, H), 2, 2); c.setSourceRgba(1, 1, 1, 0.04); c.fill();
  }
  c.setSourceRgb(0.95, 0.95, 0.92);
  for (let y = -20; y < H; y += 90) { c.rectangle(EL - 115 - 4, y, 8, 50); c.fill(); }
  c.rectangle(428, 0, 5, H); c.rectangle(869, 0, 5, H); c.fill();
  c.rectangle(880, 0, 240, H); c.setSourceRgb(0.85, 0.83, 0.79); c.fill();
  c.setSourceRgba(0, 0, 0, 0.07); c.setLineWidth(2);
  for (let y = 0; y < H; y += 60) { c.moveTo(880, y); c.lineTo(1120, y); c.stroke(); }
  for (let x = 880; x < 1120; x += 60) { c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  // hueco de la puerta (prohibido)
  c.rectangle(880, 140, 112, 340); c.setSourceRgb(0.31, 0.33, 0.37); c.fill();
  c.save(); c.rectangle(884, 144, 104, 332); c.clip();
  c.setSourceRgba(0.98, 0.8, 0.1, 0.75); c.setLineWidth(9);
  for (let k = -400; k < 400; k += 42) { c.moveTo(880, 140 + k); c.lineTo(1000, 260 + k); c.stroke(); }
  c.restore();
  c.rectangle(880, 140, 112, 340); c.setSourceRgb(0.98, 0.8, 0.1); c.setLineWidth(6); c.stroke();
  // besa y baja
  c.rectangle(880, 540, 132, 460); c.setSourceRgb(0.31, 0.33, 0.37); c.fill();
  c.setSourceRgb(0.98, 0.8, 0.1); c.setLineWidth(6); c.setDash([26, 16]);
  c.moveTo(1009, 540); c.lineTo(1009, 1000); c.moveTo(880, 540); c.lineTo(1009, 540);
  c.moveTo(880, 1000); c.lineTo(1009, 1000); c.stroke(); c.setDash([]);
  c.save(); c.translate(950, 770); c.rotate(-PI / 2);
  text(c, 'BESA Y BAJA', 0, 14, 40, WHITE, 'bold', 'c', 0.85);
  c.restore();
  heart(c, 948, 960, 36, WHITE, 0.7); heart(c, 948, 580, 36, WHITE, 0.7);
  // paso de peatones
  c.setSourceRgb(0.96, 0.96, 0.94);
  for (let x = 436; x < 990; x += 44) { c.rectangle(x, 262, 26, 76); c.fill(); }
  // patio y edificio
  c.rectangle(1120, 0, 280, H); c.setSourceRgb(0.93, 0.62, 0.38); c.fill();
  c.setSourceRgba(1, 1, 1, 0.6); c.setLineWidth(5);
  c.arc(1300, 860, 70, 0, 2 * PI); c.stroke();
  c.rectangle(1160, 760, 220, 200); c.stroke();
  rrect(c, 1215, 30, 185, 560, 6); c.setSourceRgb(0.72, 0.3, 0.25); c.fill();
  for (let y = 40; y < 590; y += 28) { c.rectangle(1215, y, 185, 3); c.setSourceRgba(0, 0, 0, 0.12); c.fill(); }
  c.save(); c.translate(1310, 310); c.rotate(PI / 2);
  text(c, 'COLEGIO', 0, -22, 34, WHITE, 'bold', 'c', 0.85);
  text(c, 'HEIDELBERG', 0, 38, 54, WHITE, 'bold', 'c');
  c.restore();
  // valla con puerta
  c.setSourceRgb(0.18, 0.3, 0.45); c.setLineWidth(8);
  c.moveTo(1122, 0); c.lineTo(1122, 255); c.moveTo(1122, 345); c.lineTo(1122, H); c.stroke();
  c.setSourceRgb(0.18, 0.3, 0.45);
  for (let y = 10; y < 255; y += 30) { c.arc(1122, y, 6, 0, 2 * PI); c.fill(); }
  for (let y = 350; y < H; y += 30) { c.arc(1122, y, 6, 0, 2 * PI); c.fill(); }
  rrect(c, 1112, 252, 20, 8, 3); c.fill(); rrect(c, 1112, 340, 20, 8, 3); c.fill();
  c.rectangle(1126, 262, 90, 76); c.setSourceRgb(0.85, 0.83, 0.79); c.fill();
  for (const [y, cl] of GRAVEL_PARKED) car(c, 262, y, -90, cl);
  // viñeta suave para dar profundidad al mapa
  const g = c.ctx.createRadialGradient(700, 540, 380, 700, 540, 900);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,14,30,0.20)');
  c.ctx.fillStyle = g; c.ctx.fillRect(0, 0, 1400, H);
  return cv;
}

export function bg(c: Cr) {
  if (!BG) BG = buildBg();
  c.ctx.drawImage(BG, 0, 0);
}
