// Las 12 escenas (port de anim.py). Cada escena dibuja un fotograma en t segundos.
import {Cr, RGB} from './cairo';
import {
  BAY, CARS, CREAM, EL, GREEN, H, HAIRS, INK, Key, ORANGE, PI, REC, RED, S, SKINS, W, WHITE, WL,
  bg, bubble, car, checkIcon, clamp, drive, heart, heartPop, horn, kf, lerp, logoCard, person, pill, pillPop,
  pop, ring, rrect, seg, smooth, stopwatch, text, walk, wrap,
} from './draw';

export type SceneFn = (c: Cr, t: number, dur: number) => void;
type Clock = [number, number];
type PanelArgs = {t: number; kind: 'info' | 'good' | 'bad'; tag: string; title: string; clock?: Clock; dur: number};
export const PANEL: {cur: PanelArgs | null} = {cur: null};

const kindColor = (k: string): RGB => (k === 'info' ? ORANGE : k === 'good' ? GREEN : RED);

// ---------------- panel lateral ----------------
function panel(c: Cr, t: number, kind: PanelArgs['kind'], tag: string, title: string, clock: Clock | undefined, dur: number) {
  if (S.vert) { PANEL.cur = {t, kind, tag, title, clock, dur}; return; }
  const x0 = 1400;
  c.rectangle(x0, 0, W - x0, H); c.setSourceRgb(...CREAM); c.fill();
  c.rectangle(x0, 0, 8, H); c.setSourceRgb(...kindColor(kind)); c.fill();
  logoCard(c, 1664, 190, 270);
  const u = seg(t, 0.15, 0.75), dx = (1 - u) * 60;
  c.save(); c.translate(dx, 0); c.pushGroup();
  let y = 430;
  if (kind === 'good' || kind === 'bad') {
    const sc = 1 + 0.2 * Math.sin(clamp((t - 0.3) / 0.4) * PI);
    checkIcon(c, 1492, y, 42, kind === 'good', 1, sc);
    text(c, tag, 1552, y + 15, 42, kind === 'good' ? GREEN : RED, 'bold');
  } else text(c, tag, 1450, y + 15, 42, ORANGE, 'bold');
  y = 550;
  for (const l of wrap(c, title, 430, 54, 'bold')) { text(c, l, 1450, y, 54, INK, 'bold'); y += 68; }
  c.popGroupToSource(); c.paintWithAlpha(u); c.restore();
  if (clock) drawClock(c, t, clock, dur, false);
}

function drawClock(c: Cr, t: number, clock: Clock, dur: number, vertical: boolean) {
  const m = lerp(clock[0], clock[1], clamp(t / (dur - 0.5)));
  const hh = Math.floor(m / 60), mm = Math.floor(m % 60);
  const late = m >= 8 * 60 + 30;
  const label = late ? '¡LLEGAMOS TARDE!' : 'La entrada es a las 8:30';
  const time = `${hh}:${String(mm).padStart(2, '0')}`;
  // al pasar de las 8:30 el reloj "tiembla" un poco
  const shake = late ? Math.sin(t * 38) * 2.5 : 0;
  if (vertical) {
    rrect(c, 60 + shake, 360, 960, 120, 26); c.setSourceRgb(...(late ? RED : INK)); c.fill();
    text(c, time, 96 + shake, 452, 80, WHITE, 'bold');
    text(c, label, 990 + shake, 438, 34, WHITE, 'bold', 'r', late ? 0.95 : 0.75);
  } else {
    rrect(c, 1450 + shake, 860, 430, 170, 26); c.setSourceRgb(...(late ? RED : INK)); c.fill();
    text(c, label, 1480 + shake, 905, 26, WHITE, 'bold', 'l', late ? 0.95 : 0.7);
    text(c, time, 1480 + shake, 1005, 88, WHITE, 'bold');
  }
}

/** Panel inferior/superior de la versión vertical. */
export function vpanel(c: Cr, P: PanelArgs) {
  const VW = 1080, MAPH = 911, MAPY = 520;
  const {t, kind} = P;
  const cl = kindColor(kind);
  c.paintColor(...CREAM);
  c.rectangle(0, MAPY - 10, VW, 10); c.setSourceRgb(...cl); c.fill();
  c.rectangle(0, MAPY + MAPH, VW, 10); c.fill();
  const u = seg(t, 0.15, 0.75), dx = (1 - u) * 60;
  c.save(); c.translate(dx, 0); c.pushGroup();
  let y = 120;
  if (kind === 'good' || kind === 'bad') {
    const sc = 1 + 0.2 * Math.sin(clamp((t - 0.3) / 0.4) * PI);
    checkIcon(c, 106, y, 46, kind === 'good', 1, sc);
    text(c, P.tag, 172, y + 17, 48, cl, 'bold');
  } else text(c, P.tag, 60, y + 17, 48, cl, 'bold');
  y = P.clock ? 240 : 250;
  const sz = P.clock ? 62 : 72;
  for (const l of wrap(c, P.title, 960, sz, 'bold').slice(0, 2)) { text(c, l, 60, y, sz, INK, 'bold'); y += P.clock ? 74 : 86; }
  c.popGroupToSource(); c.paintWithAlpha(u); c.restore();
  if (P.clock) drawClock(c, t, P.clock, P.dur, true);
  logoCard(c, VW / 2, MAPY + MAPH + 170, 220);
}

function fades(c: Cr, t: number, dur: number, color: RGB = CREAM, force = false) {
  if (S.vert && !force) return;
  const a = Math.max(clamp(1 - t / 0.3), clamp(1 - (dur - t) / 0.3));
  if (a > 0) c.paintColor(...color, a);
}

// ---------------- escenas ----------------
const sTitle: SceneFn = (c, t, dur) => {
  const [cw, ch] = S.vert ? [1080, 1920] : [W, H];
  c.save();
  if (S.vert) { const k = 1920 / 1080; c.translate(-(1400 * k - 1080) / 2, 0); c.scale(k, k); }
  bg(c);
  car(c, EL, lerp(1250, -250, clamp(t / 3.6)), 0, 'red', t);
  car(c, WL, lerp(-300, 1300, clamp((t - 0.8) / 3.6)), 180, 'blue', t);
  c.restore();
  c.setSourceRgba(0.1, 0.13, 0.24, 0.82); c.rectangle(0, 0, cw, ch); c.fill();
  const u = seg(t, 0.2, 0.9);
  const sc = 0.85 + 0.15 * smooth((t - 0.2) / 0.5) + 0.04 * Math.sin(clamp((t - 0.6) / 0.5) * PI);
  const cy = S.vert ? 1040 : 600;
  const big = S.vert ? 140 : 170;
  const ls = S.vert ? 340 : 260;
  const lsc = smooth((t - 0.1) / 0.5);
  if (lsc > 0) logoCard(c, cw / 2, S.vert ? cy - 440 : 215, ls * (0.9 + 0.1 * lsc), lsc);
  c.save(); c.translate(cw / 2, cy); c.scale(sc, sc);
  text(c, 'OPERACIÓN', 0, -120, 54, ORANGE, 'bold', 'c', u);
  text(c, 'BESA Y BAJA', 0, 40, big, WHITE, 'bold', 'c', u);
  c.restore();
  const [hx, hy] = S.vert ? [cw / 2 + 400, cy - 150] : [cw / 2 + 560, cy - 110];
  heart(c, hx, hy, 70 * seg(t, 0.8, 1.3) + 1, undefined, seg(t, 0.8, 1.1));
  const a2 = seg(t, 1.2, 1.8);
  let y = cy + 150;
  for (const l of wrap(c, 'Guía (casi) seria para todas las familias del cole', cw - 160, 42, 'reg')) {
    text(c, l, cw / 2, y, 42, WHITE, 'reg', 'c', a2 * 0.9); y += 56;
  }
  fades(c, t, dur, [0.1, 0.13, 0.24], true);
};

function inset(c: Cr, t: number, a: number) {
  // vista frontal del coche de papá estresado
  c.save(); c.translate(0, (1 - a) * -40); c.pushGroup();
  const [x0, y0, w, h] = [S.vert ? 150 : 40, 40, 620, 420];
  rrect(c, x0 + 6, y0 + 8, w, h, 30); c.setSourceRgba(0, 0, 0, 0.35); c.fill();
  rrect(c, x0, y0, w, h, 30); c.setSourceRgb(...CREAM); c.fill();
  rrect(c, x0 + 20, y0 + 70, w - 40, h - 90, 22); c.setSourceRgb(0.55, 0.78, 0.95); c.fill();
  text(c, 'Mientras tanto, dentro del coche…', x0 + 30, y0 + 48, 28, INK, 'bold');
  c.save(); rrect(c, x0 + 20, y0 + 70, w - 40, h - 90, 22); c.clip(); // (se descarta al cerrar el grupo)
  const kids: [number, string][] = [[x0 + 400, 'pink'], [x0 + 520, 'teal']];
  kids.forEach(([kx, cl], i) => {
    const bounce = Math.abs(Math.sin(t * 9 + i * 1.7)) * 16;
    const ky = y0 + 230 - bounce;
    c.arc(kx, ky + 120, 60, 0, 2 * PI); c.setSourceRgb(...CARS[cl]); c.fill();
    c.arc(kx, ky, 46, 0, 2 * PI); c.setSourceRgb(...SKINS[i + 1]); c.fill();
    c.arc(kx, ky - 6, 47, PI * 1.05, PI * 1.95); c.setSourceRgb(...HAIRS[i + 2]); c.fill();
    for (const ex of [-15, 15]) { c.arc(kx + ex, ky - 2, 5, 0, 2 * PI); c.setSourceRgb(0.1, 0.1, 0.1); c.fill(); }
    const mo = 10 + 6 * Math.abs(Math.sin(t * 12 + i));
    c.save(); c.translate(kx, ky + 22); c.scale(1, mo / 12); c.arc(0, 0, 12, 0, 2 * PI); c.restore();
    c.setSourceRgb(0.55, 0.1, 0.15); c.fill();
  });
  // papá
  const dx = x0 + 190 + Math.sin(t * 20) * 2, dy = y0 + 250;
  c.arc(dx, dy + 170, 105, 0, 2 * PI); c.setSourceRgb(...CARS.navy); c.fill();
  c.moveTo(dx - 12, dy + 70); c.lineTo(dx + 12, dy + 70); c.lineTo(dx + 18, dy + 150); c.lineTo(dx, dy + 170); c.lineTo(dx - 18, dy + 150); c.closePath();
  c.setSourceRgb(...CARS.red); c.fill();
  c.arc(dx, dy, 70, 0, 2 * PI); c.setSourceRgb(...SKINS[0]); c.fill();
  c.arc(dx, dy - 10, 72, PI * 1.08, PI * 1.92); c.setSourceRgb(...HAIRS[0]); c.fill();
  for (const ex of [-25, 25]) {
    c.arc(dx + ex, dy - 4, 13, 0, 2 * PI); c.setSourceRgb(1, 1, 1); c.fill();
    c.arc(dx + ex + 3, dy - 2, 6, 0, 2 * PI); c.setSourceRgb(0.1, 0.1, 0.1); c.fill();
    c.setSourceRgb(0.15, 0.1, 0.05); c.setLineWidth(6); c.setLineCap('round');
    const sg = ex < 0 ? 1 : -1;
    c.moveTo(dx + ex - 14 * sg, dy - 32); c.lineTo(dx + ex + 12 * sg, dy - 24 + 6); c.stroke();
  }
  c.moveTo(dx - 26, dy + 34);
  for (let k = 0; k < 6; k++) c.lineTo(dx - 26 + ((k + 1) * 52) / 6, dy + 34 + (k % 2 === 0 ? 6 : -2));
  c.setSourceRgb(0.4, 0.1, 0.1); c.setLineWidth(5); c.stroke();
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.9 + i / 3) % 1;
    const sx = dx + 62 + i * 8, sy = dy - 50 + ph * 70;
    c.moveTo(sx, sy - 12); c.curveTo(sx + 8, sy, sx + 6, sy + 8, sx, sy + 8); c.curveTo(sx - 6, sy + 8, sx - 8, sy, sx, sy - 12);
    c.setSourceRgba(0.4, 0.7, 1, 1 - ph); c.fill();
  }
  // volante
  c.save(); c.translate(dx, dy + 215); c.scale(1.6, 1); c.arc(0, 0, 75, PI, 2 * PI); c.restore();
  c.setSourceRgb(0.15, 0.15, 0.18); c.setLineWidth(18); c.stroke();
  c.popGroupToSource(); c.paintWithAlpha(a); c.restore();
}

const sRush: SceneFn = (c, t, dur) => {
  bg(c);
  car(c, BAY, 640, 0, 'grey', t, {haz: true}); car(c, BAY, 860, 0, 'white', t, {haz: true});
  car(c, REC, 300, 0, 'yellow', t, {haz: true});
  car(c, EL, 300, 0, 'green', t, {haz: true});
  car(c, WL, lerp(-250, 1300, clamp((t - 2) / 3.5)), 180, 'orange', t);
  const creep = 18 * seg(t, 3, 3.8) + 14 * seg(t, 6.5, 7.2);
  ['purple', 'blue', 'teal', 'red'].forEach((cl, i) => car(c, EL, 520 + i * 220 - creep, 0, cl, t));
  pill(c, EL, 740 - creep, 'PAPÁ', CARS.navy, WHITE, 22);
  const [x, y, a, m] = walk(t, [[0.5, 1040, 640], [4.5, 1060, 330], [5.0, 1115, 300]]);
  if (t < 5.1) person(c, x, y, a, 'red', t, {kid: true, moving: m, skin: 1, hair: 3, bag: 'blue'});
  person(c, 1060, 420, 180, 'teal', t, {skin: 2, hair: 2}); person(c, 1060, 480, 0, 'pink', t, {skin: 0, hair: 1});
  for (const [t0, xx, yy] of [[1.2, EL, 420], [3.6, EL, 880], [5.9, EL, 640], [7.4, EL, 1000], [8.2, EL, 420]]) horn(c, t, t0, xx + 40, yy);
  inset(c, t, seg(t, 0.5, 1.1));
  const ix = S.vert ? 110 : 0;
  bubble(c, t, 1.6, 4.6, 520 + ix, 150, '¡¡PAPÁ, QUE LLEGO TARDE!!', 470 + ix, 260, 28);
  bubble(c, t, 3.6, 6.6, 540 + ix, 520, '¡Me dejé la flauta!', 560 + ix, 400, 28);
  bubble(c, t, 5.6, 8.8, 300 + ix, 540, 'Y yo entro a las 9…', 240 + ix, 440, 30);
  panel(c, t, 'info', '8:22', 'La cola de todas las mañanas', [8 * 60 + 22, 8 * 60 + 25.9], dur);
  fades(c, t, dur);
};

function chevrons(c: Cr, t: number, x: number, direction: number, a: number) {
  for (let k = 0; k < 7; k++) {
    const y = (((k * 160 + t * 120 * direction) % 1120) + 1120) % 1120 - 20;
    c.save(); c.translate(x, y); c.rotate(direction < 0 ? 0 : PI);
    c.moveTo(-28, 14); c.lineTo(0, -14); c.lineTo(28, 14);
    c.setSourceRgba(1, 1, 1, 0.55 * a); c.setLineWidth(9); c.setLineCap('round'); c.stroke();
    c.restore();
  }
}

const sMap: SceneFn = (c, t, dur) => {
  bg(c);
  if (t > 0.6) {
    for (const y of [240, 360, 480, 720, 960]) ring(c, t, 262, y, 230, 104, GREEN, 0.6);
    pillPop(c, t, 0.6, 99, S.vert ? 320 : 272, 540, 'GRAVILLA · EN BATERÍA', GREEN, WHITE, 24);
    pillPop(c, t, 1.0, 99, S.vert ? 320 : 272, 600, 'hay sitio de sobra', WHITE, INK, 22);
  }
  const a = seg(t, 2.0, 2.6);
  if (a > 0) {
    chevrons(c, t, EL, -1, a); chevrons(c, t, WL, 1, a);
    pillPop(c, t, 2.0, 99, EL, 820, 'IDA', INK, WHITE, 26);
    pillPop(c, t, 2.2, 99, WL, 820, 'VUELTA', INK, WHITE, 26);
  }
  if (t > 3.4) {
    ring(c, t, 945, 770, 150, 480, GREEN, 3.4);
    pillPop(c, t, 3.4, 99, 1060, 1040, 'BESA Y BAJA', GREEN, WHITE, 26);
  }
  if (t > 4.8) {
    ring(c, t, 936, 310, 130, 360, RED, 4.8);
    pillPop(c, t, 4.8, 99, 1040, 110, 'PUERTA · NO APARCAR', RED, WHITE, 24);
  }
  pillPop(c, t, 6.0, 99, 650, 410, 'PASO DE PEATONES', WHITE, INK, 24);
  panel(c, t, 'info', 'EL MAPA', 'Así es la entrada del cole', undefined, dur);
  fades(c, t, dur);
};

const sErr1: SceneFn = (c, t, dur) => {
  bg(c);
  const A: Key[] = [[0, EL, 1250, 0], [1.2, EL, 900, 0, 'i'], [2.0, BAY, 690, 14, 'l'], [2.6, BAY, 650, 0, 'o'],
    [9.9, BAY, 650, 0], [10.5, 860, 520, -14, 'i'], [11.2, EL, 200, 0, 'l']];
  const B: Key[] = [[0.8, EL, 1300, 0], [2.4, EL, 1020, 0, 'i'], [3.2, BAY, 900, 12, 'l'], [3.7, BAY, 875, 0, 'o']];
  const C: Key[] = [[1.5, EL, 1350, 0], [4.0, EL, 990, 0, 'o']];
  const D: Key[] = [[2.5, EL, 1500, 0], [5.0, EL, 1210, 0, 'o']];
  drive(c, t, B, 'green'); drive(c, t, C, 'purple'); drive(c, t, D, 'teal'); drive(c, t, A, 'red');
  const P: Key[] = [[3.0, 885, 640], [3.6, 885, 520], [4.3, 1040, 520], [6.4, 1050, 350], [6.8, 1080, 318],
    [7.6, 1080, 318], [9.2, 1040, 530], [9.55, 890, 530], [9.75, 885, 610]];
  const K: Key[] = [[3.0, 1005, 660], [3.8, 1050, 600], [4.3, 1060, 560], [6.4, 1066, 340], [6.8, 1102, 300], [7.6, 1102, 300], [7.9, 1150, 300]];
  if (t >= 3.0 && t <= 9.8) { const [x, y, a, m] = walk(t, P); person(c, x, y, a, 'navy', t, {moving: m, skin: 0, hair: 0}); }
  if (t >= 3.0 && t <= 7.9) { const [x, y, a, m] = walk(t, K); person(c, x, y, a, 'yellow', t, {kid: true, moving: m, skin: 0, hair: 3, bag: 'red'}); }
  heartPop(c, t, 6.9, 1092, 290);
  bubble(c, t, 7.7, 9.3, 1180, 470, 'Ya voy, ya voy…', 1060, 420, 26);
  for (const [t0, xx, yy] of [[5.0, EL, 900], [6.9, BAY - 40, 790], [8.3, EL, 1120], [9.0, EL, 900]]) horn(c, t, t0, xx + 40, yy);
  if (t >= 2.6 && t <= 10) stopwatch(c, 640, 650, (Math.min(t, 9.9) - 2.6) * 30, RED);
  panel(c, t, 'bad', 'ERROR 1', 'El «besa y… me quedo»', undefined, dur);
  fades(c, t, dur);
};

const sErr2: SceneFn = (c, t, dur) => {
  bg(c);
  const E: Key[] = [[0, EL, 1250, 0], [1.4, EL, 620, 0, 'i'], [2.2, 880, 380, 20, 'l'], [2.8, REC, 305, 0, 'o']];
  drive(c, t, E, 'yellow', t > 2.8);
  if (t > 2.9) ring(c, t, REC, 305, 140, 225, RED, 2.9);
  car(c, WL, lerp(-250, 1300, clamp((t - 4.2) / 3.0)), 180, 'blue', t);
  const P: Key[] = [[3.2, 870, 340], [3.8, 900, 445], [4.3, 1020, 440], [4.9, 1075, 330], [7.2, 1075, 330], [8.6, 1040, 450]];
  const K: Key[] = [[3.2, 1010, 300], [4.0, 1095, 305], [7.0, 1095, 305], [7.4, 1150, 300]];
  if (t >= 3.2) { const [x, y, a, m] = walk(t, P); person(c, x, y, a, 'purple', t, {moving: m, skin: 1, hair: 1}); }
  if (t >= 3.2 && t <= 7.4) { const [x, y, a, m] = walk(t, K); person(c, x, y, a, 'green', t, {kid: true, moving: m, skin: 1, hair: 0, bag: 'yellow'}); }
  const M: Key[] = [[0.8, 410, 285], [3.6, 852, 285], [4.9, 852, 285], [5.6, 850, 160], [6.6, 1010, 150], [7.6, 1090, 280]];
  const K2: Key[] = [[0.8, 410, 330], [3.6, 840, 335], [4.9, 840, 335], [5.7, 830, 190], [6.7, 1000, 185], [7.7, 1110, 315], [8.0, 1150, 310]];
  if (t >= 0.8) { const [x, y, a, m] = walk(t, M, 90); person(c, x, y, a, 'pink', t, {moving: m, skin: 2, hair: 2}); }
  if (t >= 0.8 && t <= 8.0) { const [x, y, a, m] = walk(t, K2, 90); person(c, x, y, a, 'blue', t, {kid: true, moving: m, skin: 2, hair: 2, bag: 'green'}); }
  bubble(c, t, 3.8, 6.2, 640, 160, '¿Y ahora por dónde pasamos?', 830, 270, 28);
  panel(c, t, 'bad', 'ERROR 2', 'Aparcar en la misma puerta', undefined, dur);
  fades(c, t, dur);
};

const sErr3: SceneFn = (c, t, dur) => {
  bg(c);
  car(c, BAY, 640, 0, 'grey', t); car(c, BAY, 860, 0, 'white', t);
  const F: Key[] = [[0, EL, 1250, 0], [2.0, EL, 650, 0, 'o']];
  const G: Key[] = [[0.6, EL, 1350, 0], [3.0, EL, 880, 0, 'o'], [4.5, EL, 880, 0], [5.1, 700, 820, -14], [5.6, 700, 820, -14], [6.3, EL, 880, 0]];
  const Hh: Key[] = [[1.4, EL, 1550, 0], [4.0, EL, 1100, 0, 'o']];
  const O: Key[] = [[4.6, WL, -250, 180], [7.4, WL, 1350, 180, 'l']];
  drive(c, t, Hh, 'orange'); drive(c, t, G, 'teal'); drive(c, t, F, 'blue', t > 2);
  drive(c, t, O, 'red');
  const K: Key[] = [[2.6, 852, 650], [3.3, 852, 520], [3.8, 1040, 520], [5.4, 1080, 330], [5.8, 1150, 305]];
  if (t >= 2.6 && t <= 5.8) { const [x, y, a, m] = walk(t, K); person(c, x, y, a, 'red', t, {kid: true, moving: m, skin: 3, hair: 4, bag: 'purple'}); }
  if (t > 2.0) ring(c, t, EL, 650, 140, 225, RED, 2.0);
  pillPop(c, t, 2.3, 99, 600, 520, 'DOBLE FILA', RED, WHITE, 26);
  for (const [t0, xx, yy] of [[3.4, EL, 770], [6.5, EL, 990], [7.6, EL, 770], [8.3, EL, 990]]) horn(c, t, t0, xx + 40, yy);
  bubble(c, t, 5.0, 6.8, 560, 950, '¡Que viene uno!', 690, 860, 26);
  bubble(c, t, 6.8, 8.8, 560, 950, '¡Venga ya!', 720, 880, 28);
  panel(c, t, 'bad', 'ERROR 3', 'La doble fila (con warnings, eso sí)', undefined, dur);
  fades(c, t, dur);
};

const sErr4: SceneFn = (c, t, dur) => {
  bg(c);
  car(c, REC, 305, 0, 'yellow', t, {haz: true});
  const I: Key[] = [[0, EL, 1250, 0], [1.8, EL, 310, 0, 'o']];
  const J: Key[] = [[1.0, EL, 1300, 0], [2.6, EL, 720, 0, 'i'], [3.4, 640, 520, -25, 'l'], [4.2, WL, 330, 0, 'o']];
  const K: Key[] = [[3.0, WL, -250, 180], [4.4, WL, 60, 180, 'o']];
  const L: Key[] = [[1.8, EL, 1300, 0], [4.0, EL, 640, 0, 'o']];
  const M: Key[] = [[2.6, EL, 1500, 0], [5.0, EL, 860, 0, 'o']];
  drive(c, t, L, 'purple'); drive(c, t, M, 'brown'); drive(c, t, K, 'white');
  drive(c, t, I, 'green', t > 4.2); drive(c, t, J, 'orange', t > 4.2);
  const Kd: Key[] = [[4.6, 595, 420], [5.2, 700, 430], [5.8, 870, 425], [6.3, 1010, 430], [6.9, 1095, 310], [7.2, 1150, 305]];
  if (t >= 4.6 && t <= 7.2) { const [x, y, a, m] = walk(t, Kd); person(c, x, y, a, 'teal', t, {kid: true, moving: m, skin: 0, hair: 1, bag: 'pink'}); }
  for (const [t0, lab, xx] of [[2.2, '1ª', REC], [2.6, '2ª', EL], [4.4, '3ª', WL]] as [number, string, number][]) {
    const [sc, a] = pop(t, t0, 99);
    if (a > 0) {
      c.save(); c.translate(xx, 305); c.scale(sc, sc);
      c.arc(0, 0, 38, 0, 2 * PI); c.setSourceRgb(...RED); c.fillPreserve();
      c.setSourceRgb(1, 1, 1); c.setLineWidth(4); c.stroke();
      text(c, lab, 0, 13, 36, WHITE, 'bold', 'c'); c.restore();
    }
  }
  for (const [t0, xx, yy] of [[5.0, WL, 150], [5.8, EL, 760], [6.6, EL, 980], [7.4, WL, 150], [8.2, EL, 760]]) horn(c, t, t0, xx + 40, yy);
  if (t > 6.0) {
    const sc = 1.6 - 0.6 * seg(t, 6.0, 6.35), a = seg(t, 6.0, 6.2);
    c.save(); c.translate(650, 640); c.rotate(-0.18); c.scale(sc, sc);
    c.pushGroup();
    rrect(c, -230, -60, 460, 120, 16); c.setSourceRgba(1, 1, 1, 0.9); c.fillPreserve();
    c.setSourceRgb(...RED); c.setLineWidth(10); c.stroke();
    text(c, 'CALLE CORTADA', 0, 20, 52, RED, 'bold', 'c');
    c.popGroupToSource(); c.paintWithAlpha(a); c.restore();
  }
  panel(c, t, 'bad', 'ERROR 4', '¡Tercera fila!', undefined, dur);
  fades(c, t, dur);
};

const sErr5: SceneFn = (c, t, dur) => {
  bg(c);
  car(c, BAY, 640, 0, 'grey', t); car(c, BAY, 860, 0, 'white', t);
  car(c, EL, 600, 0, 'blue', t, {haz: true});
  ring(c, t, EL, 600, 140, 225, RED, 0);
  car(c, EL, 840, 0, 'navy', t); car(c, EL, 1060, 0, 'teal', t);
  person(c, 1050, 600, 0, 'blue', t, {skin: 1, hair: 1});
  person(c, 1055, 525, 180, 'pink', t, {skin: 3, hair: 3});
  bubble(c, t, 0.8, 3.0, 1160, 400, '¿Viste el grupo de WhatsApp?', 1070, 500, 24);
  bubble(c, t, 2.8, 5.0, 1180, 720, '¡Nooo! ¿Qué pasó?', 1065, 615, 26);
  bubble(c, t, 4.8, 7.2, 1150, 400, 'Pues resulta que la de 3ºB…', 1070, 500, 24);
  bubble(c, t, 7.0, 9.6, 1170, 720, '¡No me digas! Cuéntame…', 1065, 615, 24);
  bubble(c, t, 3.4, 6.2, 560, 930, '¡Que entro a las 9!', 720, 830, 28);
  for (const yy of [760, 980, 760, 980, 760, 980].map((v, i) => [1.4 + i * 1.4, v])) horn(c, t, yy[0], EL + 40, yy[1]);
  const n = 7 + Math.floor(clamp(t / 9) * 9);
  pill(c, 600, 1030, `COLA: ${n} COCHES`, RED, WHITE, 26);
  panel(c, t, 'bad', 'ERROR 5', 'La tertulia', [8 * 60 + 28, 8 * 60 + 35], dur);
  fades(c, t, dur);
};

const sTurn: SceneFn = (c, t, dur) => {
  const [cw, ch] = S.vert ? [1080, 1920] : [W, H];
  c.paintColor(...GREEN);
  const cy = ch / 2 - 140;
  const sc = smooth((t - 0.2) / 0.5) * (1 + 0.15 * Math.sin(clamp((t - 0.5) / 0.4) * PI));
  checkIcon(c, cw / 2, cy, 110, true, 1, Math.max(sc, 0.01));
  text(c, 'Y ahora…', cw / 2, cy + 240, 56, WHITE, 'reg', 'c', seg(t, 0.6, 1.1));
  if (S.vert) {
    text(c, '¡cómo se hace', cw / 2, cy + 360, 90, WHITE, 'bold', 'c', seg(t, 0.9, 1.4));
    text(c, 'BIEN!', cw / 2, cy + 480, 110, WHITE, 'bold', 'c', seg(t, 0.9, 1.4));
  } else text(c, '¡cómo se hace BIEN!', cw / 2, cy + 360, 96, WHITE, 'bold', 'c', seg(t, 0.9, 1.4));
  fades(c, t, dur, GREEN, true);
};

const sGood1: SceneFn = (c, t, dur) => {
  bg(c);
  const cols = ['teal', 'purple', 'orange'];
  const kids: [string, string, number, number][] = [['yellow', 'red', 0, 3], ['pink', 'blue', 2, 2], ['green', 'yellow', 1, 0]];
  for (let i = 0; i < 3; i++) {
    const o = i * 2.8;
    const keys: Key[] = [[o, EL, 1250, 0], [o + 1.0, EL, 900, 0, 'i'], [o + 1.6, BAY, 740, 12, 'l'], [o + 2.0, BAY, 700, 0, 'o'],
      [o + 3.6, BAY, 700, 0], [o + 4.1, 880, 560, -14, 'i'], [o + 4.8, EL, 250, 0, 'l'], [o + 5.5, EL, -250, 0, 'l']];
    drive(c, t, keys, cols[i]);
    if (t >= o + 2.0 && t <= o + 3.6) stopwatch(c, 1260, 700, ((t - o - 2.0) / 1.6) * 10, GREEN);
    heartPop(c, t, o + 2.1, BAY, 640);
    const K: Key[] = [[o + 2.6, 1005, 700], [o + 3.2, 1050, 650], [o + 5.0, 1060, 340], [o + 5.4, 1105, 300], [o + 5.6, 1150, 300]];
    if (t >= o + 2.6 && t <= o + 5.6) {
      const [sh, bag, sk, hr] = kids[i];
      const [x, y, a, m] = walk(t, K); person(c, x, y, a, sh, t, {kid: true, moving: m, skin: sk, hair: hr, bag});
    }
  }
  if (t > 2.0) ring(c, t, 945, 770, 150, 480, GREEN, 2.0);
  panel(c, t, 'good', 'ASÍ SÍ', 'Besa y baja de verdad', undefined, dur);
  fades(c, t, dur);
};

const sGood2: SceneFn = (c, t, dur) => {
  bg(c);
  const Kc: Key[] = [[0, EL, 1250, 0], [1.4, EL, 700, 0, 'i'], [2.2, 610, 560, -45, 'l'], [2.8, 390, 490, -85, 'l'], [3.3, 262, 480, -90, 'o']];
  drive(c, t, Kc, 'blue');
  if (t > 3.4) ring(c, t, 262, 480, 230, 104, GREEN, 3.4);
  const T: Key[] = [[3.8, EL, 1250, 0], [5.6, EL, 445, 0, 'o'], [7.3, EL, 445, 0], [8.8, EL, -250, 0, 'i']];
  drive(c, t, T, 'teal');
  const T2: Key[] = [[6.6, EL, 1300, 0], [7.6, EL, 900, 0, 'i'], [8.2, BAY, 740, 12, 'l'], [8.6, BAY, 700, 0, 'o'], [11, BAY, 700, 0]];
  drive(c, t, T2, 'pink');
  heartPop(c, t, 8.9, BAY, 640);
  const P: Key[] = [[3.6, 262, 420], [4.4, 412, 410], [5.0, 412, 290], [6.9, 1000, 288], [7.3, 1080, 292], [8.2, 1080, 292], [9.2, 880, 292], [10.6, 412, 292]];
  const K: Key[] = [[3.6, 262, 540], [4.5, 415, 450], [5.0, 415, 330], [6.9, 1000, 328], [7.3, 1102, 318], [8.0, 1102, 318], [8.3, 1150, 305]];
  if (t >= 3.6) { const [x, y, a, m] = walk(t, P); person(c, x, y, a, 'red', t, {moving: m, skin: 2, hair: 0}); }
  if (t >= 3.6 && t <= 8.3) { const [x, y, a, m] = walk(t, K); person(c, x, y, a, 'navy', t, {kid: true, moving: m, skin: 2, hair: 4, bag: 'yellow'}); }
  heartPop(c, t, 7.4, 1092, 280);
  pillPop(c, t, 5.4, 7.4, 650, 410, 'POR EL PASO DE PEATONES', GREEN, WHITE, 22);
  panel(c, t, 'good', 'ASÍ SÍ', '¿Le quieres acompañar? Perfecto', undefined, dur);
  fades(c, t, dur);
};

const sEnd: SceneFn = (c, t, dur) => {
  const [cw, ch] = S.vert ? [1080, 1920] : [W, H];
  c.paintColor(...CREAM);
  const top = S.vert ? 330 : 190, ts = S.vert ? 64 : 72;
  text(c, 'Si lo hacemos todos,', cw / 2, top, ts, INK, 'bold', 'c', seg(t, 0.2, 0.7));
  text(c, 'llegamos todos antes.', cw / 2, top + 90, ts, ORANGE, 'bold', 'c', seg(t, 0.4, 0.9));
  const items: [boolean, string][] = [[true, 'Besa y baja: te arrimas, beso y te vas.'],
    [true, '¿Te bajas con él? Al parking de gravilla.'], [false, 'Ni en la puerta, ni en doble fila… ni en tercera.']];
  let y = top + 260;
  items.forEach(([g, s_], i) => {
    const t0 = 1.0 + i * 0.6;
    const a = seg(t, t0, t0 + 0.4), dx = (1 - a) * 50;
    if (S.vert) {
      const lines = wrap(c, s_, 820, 46, 'bold');
      if (a > 0) {
        checkIcon(c, 110 + dx, y - 14, 42, g, a);
        lines.forEach((l, j) => text(c, l, 180 + dx, y + j * 62, 46, INK, 'bold', 'l', a));
      }
      y += 62 * lines.length + 80;
    } else {
      if (a > 0) { checkIcon(c, 470 + dx, y, 42, g, a); text(c, s_, 540 + dx, y + 16, 46, INK, 'bold', 'l', a); }
      y += 130;
    }
  });
  const a = seg(t, 3.0, 3.5);
  const gy = S.vert ? y + 120 : 930;
  if (S.vert) {
    heart(c, cw / 2, gy - 120, 70 * a + 0.1, undefined, a);
    text(c, '¡Gracias, familias', cw / 2, gy, 66, RED, 'bold', 'c', a);
    text(c, 'del Heidelberg!', cw / 2, gy + 84, 66, RED, 'bold', 'c', a);
  } else {
    heart(c, cw / 2, gy - 95, 55 * a + 0.1, undefined, a);
    text(c, '¡Gracias, familias del Heidelberg!', cw / 2 + 20, gy, 64, RED, 'bold', 'c', a);
  }
  const la = seg(t, 3.6, 4.1);
  if (la > 0) { if (S.vert) logoCard(c, cw / 2, 1640, 300, la); else logoCard(c, 150, 150, 220, la); }
  car(c, lerp(-200, cw + 200, clamp((t - 1) / 5.5)), ch - 45, 90, 'red', t, {scale: 0.6});
  fades(c, t, dur, CREAM, true);
};

export const SCENES: {fn: SceneFn; dur: number; full?: boolean}[] = [
  {fn: sTitle, dur: 4.5, full: true}, {fn: sRush, dur: 9.5}, {fn: sMap, dur: 9.0}, {fn: sErr1, dur: 13.0},
  {fn: sErr2, dur: 9.0}, {fn: sErr3, dur: 9.0}, {fn: sErr4, dur: 9.0}, {fn: sErr5, dur: 10.0},
  {fn: sTurn, dur: 3.0, full: true}, {fn: sGood1, dur: 11.5}, {fn: sGood2, dur: 11.0}, {fn: sEnd, dur: 7.0, full: true},
];
export const SCENE_START = SCENES.map((_, i) => SCENES.slice(0, i).reduce((a, s) => a + s.dur, 0));
export const TOTAL_SECONDS = SCENES.reduce((a, s) => a + s.dur, 0);
