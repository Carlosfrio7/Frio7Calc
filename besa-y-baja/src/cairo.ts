// Pequeña capa con la API de pycairo (nombres en camelCase) sobre Canvas 2D.
// Permite portar la animación original casi línea a línea.
export type RGB = readonly [number, number, number];

const rgba = (r: number, g: number, b: number, a = 1) =>
  `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;

type Group = {parent: CanvasRenderingContext2D; canvas: HTMLCanvasElement; ready?: boolean};

export class Cr {
  ctx: CanvasRenderingContext2D;
  private newSub = false;
  private groups: Group[] = [];
  private pending: Group | null = null;
  private pool: HTMLCanvasElement[] = [];

  constructor(
    ctx: CanvasRenderingContext2D,
    private w: number,
    private h: number,
  ) {
    this.ctx = ctx;
    ctx.lineWidth = 2;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
  }

  // ---- estado ----
  save() { this.ctx.save(); }
  restore() { this.ctx.restore(); }
  translate(x: number, y: number) { this.ctx.translate(x, y); }
  rotate(a: number) { this.ctx.rotate(a); }
  scale(x: number, y: number) { this.ctx.scale(x, y); }

  // ---- color ----
  setSourceRgb(r: number, g: number, b: number) { const s = rgba(r, g, b); this.ctx.fillStyle = s; this.ctx.strokeStyle = s; }
  setSourceRgba(r: number, g: number, b: number, a: number) { const s = rgba(r, g, b, a); this.ctx.fillStyle = s; this.ctx.strokeStyle = s; }
  setLineWidth(w: number) { this.ctx.lineWidth = w; }
  setLineCap(c: 'butt' | 'round') { this.ctx.lineCap = c; }
  setDash(d: number[], off = 0) { this.ctx.setLineDash(d); this.ctx.lineDashOffset = off; }

  // ---- trazados ----
  newPath() { this.ctx.beginPath(); }
  newSubPath() { this.newSub = true; }
  moveTo(x: number, y: number) { this.ctx.moveTo(x, y); }
  lineTo(x: number, y: number) { this.ctx.lineTo(x, y); }
  curveTo(a: number, b: number, c: number, d: number, e: number, f: number) { this.ctx.bezierCurveTo(a, b, c, d, e, f); }
  closePath() { this.ctx.closePath(); }
  arc(cx: number, cy: number, r: number, a0: number, a1: number) {
    if (this.newSub) {
      this.ctx.moveTo(cx + r * Math.cos(a0), cy + r * Math.sin(a0));
      this.newSub = false;
    }
    this.ctx.arc(cx, cy, r, a0, a1);
  }
  rectangle(x: number, y: number, w: number, h: number) { this.ctx.rect(x, y, w, h); }
  fill() { this.ctx.fill(); this.ctx.beginPath(); }
  fillPreserve() { this.ctx.fill(); }
  stroke() { this.ctx.stroke(); this.ctx.beginPath(); }
  strokePreserve() { this.ctx.stroke(); }
  clip() { this.ctx.clip(); this.ctx.beginPath(); }

  // ---- texto ----
  setFont(css: string) { this.ctx.font = css; }
  textWidth(s: string) { return this.ctx.measureText(s).width; }

  // ---- grupos (push_group / paint_with_alpha) ----
  pushGroup() {
    const canvas = this.pool.pop() ?? document.createElement('canvas');
    canvas.width = this.w;
    canvas.height = this.h;
    const g = canvas.getContext('2d')!;
    g.setTransform(this.ctx.getTransform());
    this.groups.push({parent: this.ctx, canvas});
    this.ctx = g;
    g.lineWidth = 2;
  }
  popGroupToSource() {
    const grp = this.groups.pop()!;
    this.ctx = grp.parent;
    this.pending = grp;
  }
  paintWithAlpha(a: number) {
    const grp = this.pending;
    if (!grp) return;
    const c = this.ctx;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = Math.max(0, Math.min(1, a));
    c.drawImage(grp.canvas, 0, 0);
    c.restore();
    this.pool.push(grp.canvas);
    this.pending = null;
  }

  paintColor(r: number, g: number, b: number, a = 1) {
    const c = this.ctx;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = rgba(r, g, b, a);
    c.fillRect(0, 0, this.w, this.h);
    c.restore();
  }
}
