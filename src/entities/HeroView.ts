import { app } from '../app';
import { HERO_PIXEL, SWORD, type HeroId } from '../config/balance';
import { RIGS, type RigSpec } from '../config/rigs';
import { canvas, partPainter, pixelateHalf, softenInk, type Rect } from '../systems/pixel';
import type { Player } from '../systems/world';

interface Pose { rot: number; y: number; sx: number; sy: number; head: number; armF: number; armB: number; legF: number; legB: number; wing: number }
const REST: Pose = { rot: 0, y: 0, sx: 1, sy: 1, head: 0, armF: 0.1, armB: -0.1, legF: 0, legB: 0, wing: 0 };

export type Mood = 'play' | 'win';

/** Okvir u koji stane junak u svakoj pozi, u pikselima igre. */
const FRAME = { w: 210, h: 184, feetX: 105, feetY: 150 };
/** Dio okvira koji lik zauzima dok ne udara, ne kliže i ne okreće se. */
const CALM: Rect = { x: 45, y: 34, w: 120, h: 126 };
const WHOLE: Rect = { x: 0, y: 0, w: FRAME.w, h: FRAME.h };
/** Uzoraka po pikselu pri crtanju prije pretvorbe. */
const SAMPLES = 2;
/** Animacija ide u 30 sličica u sekundi: štedi mobitel i pristaje stilu. */
const FRAME_TIME = 1 / 30;
/** Na sporom uređaju junak se crta rjeđe; kretanje ostaje jednako glatko. */
const SLOW_FRAME = 1 / 20;

interface Limb { x: number; y: number; rot: number; sx: number; sy: number }

/**
 * Lutka od dijelova. Poza se računa iz stanja igrača, cijeli lik nacrta se
 * glatko, a tek onda prijeđe u piksele: konture ostaju čiste i u pokretu.
 */
export class HeroView {
  /** Položaj nogu u svijetu. */
  x = 0; feet = 0; flipX = false; visible = true;
  /** 0 = na suncu, 1 = u mraku prolaza. */
  shade = 0;
  /** 0-1: zlatni sjaj čarobnog napitka. */
  glow = 0;
  private spec: RigSpec;
  private big = canvas(FRAME.w * SAMPLES, FRAME.h * SAMPLES);
  readonly small = canvas(FRAME.w, FRAME.h);
  /** Dio slike u kojem je lik nacrtan; ostatak je prazan. */
  region: Rect = WHOLE;
  private version = 0;
  private g: CanvasRenderingContext2D;
  private out: CanvasRenderingContext2D;
  private pose: Pose = { ...REST };
  private armF: Limb = { x: 0, y: 0, rot: 0, sx: 1, sy: 1 };
  private armB: Limb = { x: 0, y: 0, rot: 0, sx: 1, sy: 1 };
  private lean = 0;
  private eyeOpen = 1;
  private look = 0;
  private scared = false;
  private nextBlink = 1.5;
  private punchArm = 0;
  private lastAttack = 0;
  private runPhase = 0;
  private time = 0;
  private squash = 0;
  private flip = 0;
  private sinceDraw = 1;

  constructor(readonly hero: HeroId) {
    this.spec = RIGS[hero];
    this.g = this.big.getContext('2d', { willReadFrequently: true })!;
    this.out = this.small.getContext('2d', { willReadFrequently: true })!;
  }

  /** Kratko spljošti lik, npr. pri doskoku. */
  punch(amount: number) { this.squash = amount; }
  spin() { this.flip = 1; }

  update(dt: number, p: Player, x: number, feet: number, mood: Mood = 'play') {
    this.time += dt;
    const target = this.targetPose(p, dt, mood);
    const k = 1 - Math.exp(-dt * 22);
    for (const key of Object.keys(REST) as (keyof Pose)[]) this.pose[key] += (target[key] - this.pose[key]) * k;
    this.squash *= Math.exp(-dt * 11);
    this.flip = Math.max(0, this.flip - dt * 2.4);
    this.updateFace(dt, p, mood);

    const q = this.pose, [sx, sy] = this.spec.shoulder;
    this.armF = { x: -sx, y: sy, rot: q.armF, sx: 1, sy: 1 };
    this.armB = { x: sx, y: sy, rot: q.armB, sx: 1, sy: 1 };
    this.lean = 0;
    const attacking = p.attackTime > 0;
    if (p.attackTime > this.lastAttack) { this.punchArm = 1 - this.punchArm; this.sinceDraw = 1; }
    this.lastAttack = p.attackTime;
    if (attacking) {
      const t = 1 - p.attackTime / SWORD.time;
      if (this.hero === 'xilebo') this.throwPunch(t);
      else this.armF.rot = -2.5 + 2.7 * (1 - (1 - t) ** 3);
    }

    if ((p.facing < 0) !== this.flipX) this.sinceDraw = 1;
    this.x = x; this.feet = feet; this.flipX = p.facing < 0;
    this.sinceDraw += dt;
    if (this.sinceDraw < (app.lite ? SLOW_FRAME : FRAME_TIME)) return;
    this.sinceDraw = 0;
    const box = attacking || p.action !== 'none' || p.crouched || this.flip > 0 || Math.abs(this.pose.rot) > 0.4 || p.stun > 0 || mood === 'win' ? WHOLE : CALM;
    this.region = { ...box, version: ++this.version };
    this.draw(attacking && this.hero === 'xiretsa');
  }

  private draw(sword: boolean) {
    const { g, spec: s, pose: q } = this;
    const unit = (SAMPLES / HERO_PIXEL) * s.scale;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.big.width, this.big.height);
    g.imageSmoothingQuality = 'medium';
    const part = partPainter(g);
    const bodyScaleY = q.sy * (1 - this.squash);
    let y = -s.center + q.y;
    // Spljošteno tijelo mora ostati na tlu.
    if (Math.abs(q.rot) < 0.5) y += s.center * (1 - bodyScaleY);
    g.translate(FRAME.feetX * SAMPLES, FRAME.feetY * SAMPLES);
    g.scale(unit, unit);
    g.translate(0, y);
    g.rotate(q.rot + this.lean + (1 - (1 - this.flip) ** 2) * -Math.PI * 2);
    g.scale(q.sx * (1 + this.squash), bodyScaleY);
    g.translate(0, s.center);

    const h = this.hero, [hx, hy] = s.hip;
    const arm = (a: Limb) => part(`${h}-ruka`, [a.x, a.y], s.armPivot, s.limbScale, a.rot, a.sx, a.sy);
    part(`${h}-noga`, [hx, hy], s.legPivot, s.limbScale, q.legB);
    arm(this.armB);
    part(`${h}-noga`, [-hx, hy], s.legPivot, s.limbScale, q.legF);
    part(`${h}-trup`, s.torso, s.torsoPivot);
    if (h === 'xiretsa') part('xiretsa-torbica', [13, -52], [15, 6]);

    g.save();
    g.translate(...s.head);
    g.rotate(q.head);
    g.scale(s.headScale, s.headScale);
    part(`${h}-glava-bez`, [0, 0], s.headPivot);
    const eyeAt: [number, number] = [s.eyes[0] - s.headPivot[0], s.eyes[1] - s.headPivot[1]];
    part(`${h}-oci`, eyeAt, s.eyes, 1, 0, 1, this.eyeOpen);
    if (this.eyeOpen > 0.3) {
      const size = this.scared ? 0.7 : 1;
      part(`${h}-zjenice`, [eyeAt[0] + this.look, eyeAt[1] + (this.scared ? 4 : 0)], s.eyes, 1, 0, size, Math.min(1, this.eyeOpen) * size);
    }
    part(`${h}-nos`, [0, 0], s.headPivot);
    if (h === 'xiretsa') part('xiretsa-krilo', [-24, -56], [40, 48], 1.15, q.wing);
    g.restore();

    if (sword) {
      g.save();
      g.translate(this.armF.x, this.armF.y);
      g.rotate(this.armF.rot);
      part('mac', [0, s.hand * s.limbScale], [13, 59], 1.15, Math.PI * 0.62);
      g.restore();
    }
    arm(this.armF);
    this.out.clearRect(0, 0, FRAME.w, FRAME.h);
    pixelateHalf(g, this.out, this.region);
    softenInk(this.small, this.flipX, this.region);
    this.light();
  }

  /** Isto svjetlo kao u svijetu: sunce odozgo slijeva, plava sjena dolje, mrak u prolazima. */
  private light() {
    const g = this.out, from = this.flipX ? FRAME.feetX + 40 : FRAME.feetX - 40, to = 2 * FRAME.feetX - from;
    g.globalCompositeOperation = 'source-atop';
    const sun = g.createLinearGradient(from, FRAME.feetY - 90, to, FRAME.feetY);
    const s = this.shade;
    sun.addColorStop(0, `rgba(255,226,150,${0.2 * (1 - s)})`);
    sun.addColorStop(0.45, 'rgba(120,110,120,0)');
    sun.addColorStop(1, 'rgba(28,40,84,0.3)');
    g.fillStyle = sun;
    g.fillRect(0, 0, FRAME.w, FRAME.h);
    if (s > 0.02) { g.fillStyle = `rgba(20,22,56,${0.42 * s})`; g.fillRect(0, 0, FRAME.w, FRAME.h); }
    if (this.glow > 0.02) {
      const beat = 0.3 + Math.sin(this.time * 9) * 0.12;
      g.fillStyle = `rgba(255,212,72,${beat * this.glow})`;
      g.fillRect(0, 0, FRAME.w, FRAME.h);
    }
    g.globalCompositeOperation = 'source-over';
  }

  /** Šaka naizmjence poleti naprijed, a ruka se pritom crtano rastegne. */
  private throwPunch(t: number) {
    const out = t < 0.35 ? 1 - (1 - t / 0.35) ** 3 : 1 - (t - 0.35) / 0.65;
    const front = this.punchArm === 1;
    const arm = front ? this.armF : this.armB;
    arm.rot = -Math.PI / 2;
    arm.sx = 1 + out * 0.15;
    arm.sy = 0.75 + out * 1.05;
    arm.x += out * (front ? 62 : 18);
    arm.y += 18;
    this.lean = out * 0.14;
  }

  /** Oči trepću, šire se od straha i stisnu pri naporu. */
  private updateFace(dt: number, p: Player, mood: Mood) {
    this.nextBlink -= dt;
    if (this.nextBlink < -0.12) this.nextBlink = 1.4 + Math.random() * 2.6;
    const effort = p.pushing || p.action === 'charge' || p.action === 'pound' || p.attackTime > 0;
    this.scared = (!p.grounded && p.vy > 300) || p.stun > 0;
    const open = mood === 'win' ? 1.12 : effort ? 0.6 : this.scared ? 1.3 : this.nextBlink < 0 ? 0.08 : 1;
    this.eyeOpen += (open - this.eyeOpen) * (1 - Math.exp(-dt * 40));
    this.look = Math.abs(p.vx) > 25 ? 2 : Math.sin(this.time * 0.9) * 3 - 2;
  }

  /** Nosi bačvu u naručju. */
  carries = false;
  /** Visi na lijani ili užetu. */
  hangs = false;
  /** Stoji u dvokolici i drži uzde. */
  drives = false;
  private targetPose(p: Player, dt: number, mood: Mood): Pose {
    const pose = this.basePose(p, dt, mood);
    if (this.hangs) { const c = Math.sin(this.time * 3); return { ...REST, sy: 1.06, sx: 0.96, head: -0.12, armF: -2.95, armB: 2.95, legF: 0.25 + c * 0.2, legB: -0.25 + c * 0.2, wing: 0.4 }; }
    if (this.drives && p.stun <= 0 && mood === 'play') { const c = Math.sin(this.time * 17), go = Math.min(1, Math.abs(p.vx) / 300); return { ...REST, rot: 0.05 + go * 0.08, y: -Math.abs(c) * 2 * go, head: -0.05 + c * 0.03 * go, armF: -1.25 + c * 0.14 * go, armB: -1.4 + c * 0.14 * go, legF: 0.15, legB: -0.15, wing: 0.35 * go + c * 0.25 * go }; }
    return this.carries && p.stun <= 0 && mood === 'play' ? { ...pose, rot: pose.rot - 0.08, armF: -1.25, armB: -1.45 } : pose;
  }
  private basePose(p: Player, dt: number, mood: Mood): Pose {
    const t = this.time, big = p.hero === 'xilebo' || this.hero === 'xilebo';
    if (mood === 'win') {
      const hop = Math.abs(Math.sin(t * 7));
      return { ...REST, y: -hop * 26, armF: -2.7 - hop * 0.3, armB: -2.5 + hop * 0.3, legF: hop * 0.3, legB: -hop * 0.3, head: -0.1, wing: -hop * 0.8 };
    }
    if (p.stun > 0) return { ...REST, rot: -0.35, y: -4, head: -0.3, armF: -2.3, armB: 2.4, legF: -0.7, legB: 0.6, wing: 0.9 };
    const speed = Math.abs(p.vx);
    switch (p.action) {
      case 'slide': return { ...REST, rot: -1.2, y: 34, sx: 0.86, sy: 0.86, head: 0.75, armF: 0.9, armB: 2.4, legF: 0.1, legB: -0.25, wing: 0.6 };
      case 'charge': return { ...REST, rot: 0.24, y: 2, sx: 1.12, head: -0.1, armF: -1.7, armB: -1.6, legF: Math.sin(t * 40) * 0.9, legB: -Math.sin(t * 40) * 0.9 };
      case 'poundHang': return { ...REST, rot: -0.2, y: -16, sy: 1.14, sx: 0.94, armF: -3.0, armB: -2.9, legF: 0.6, legB: 0.3 };
      case 'pound': return { ...REST, rot: 0.42, y: -4, sx: 0.88, sy: 1.18, head: -0.2, armF: -0.75, armB: -0.6, legF: 0.5, legB: -0.3 };
      case 'poundLand': return { ...REST, rot: 0.2, sx: 1.32, sy: 0.66, head: 0.1, armF: -0.6, armB: -0.45, legF: 0.9, legB: -0.9 };
    }
    if (p.crouched) {
      const c = Math.sin((this.runPhase += dt * speed * 0.09));
      return { ...REST, rot: 1.25, y: 34, sx: 0.8, sy: 0.8, head: -1.0, armF: -1.4 + c * 0.6, armB: -1.4 - c * 0.6, legF: c * 0.6, legB: -c * 0.6 };
    }
    if (!p.grounded) {
      const up = p.vy < 0;
      return up
        ? { ...REST, rot: 0.06, sy: 1.14, sx: 0.9, head: -0.12, armF: -1.9, armB: 1.0, legF: -0.7, legB: 0.7, wing: 0.7 }
        : { ...REST, head: 0.14, armF: -2.2, armB: 2.1, legF: 0.35, legB: -0.45, wing: -0.6 + Math.sin(t * 40) * 0.25 };
    }
    if (p.pushing) {
      const c = Math.sin((this.runPhase += dt * 9));
      return { ...REST, rot: 0.2, head: 0.1, armF: -1.5, armB: -1.4, legF: c * 0.55, legB: -c * 0.55, y: Math.abs(c) * 2 };
    }
    if (speed > 25) {
      this.runPhase += dt * speed * (big ? 0.05 : 0.062);
      const c = Math.sin(this.runPhase), swing = Math.min(1, speed / 220);
      return {
        ...REST, rot: big ? 0.05 : 0.14 * swing, y: -Math.abs(Math.cos(this.runPhase)) * (big ? 9 : 7) * swing,
        head: Math.sin(this.runPhase * 2) * 0.05, armF: -c * 1.0 * swing, armB: c * 1.0 * swing,
        legF: c * 0.95 * swing, legB: -c * 0.95 * swing, wing: Math.sin(this.runPhase * 2) * 0.3,
      };
    }
    const breath = Math.sin(t * (big ? 2.1 : 3.4));
    return { ...REST, sy: 1 + breath * 0.035, sx: 1 - breath * 0.028, head: breath * 0.03, armF: 0.12 + breath * 0.05, armB: -0.12 - breath * 0.05, wing: Math.max(0, Math.sin(t * 1.3) - 0.85) * 3 };
  }

  static readonly origin = { x: FRAME.feetX, y: FRAME.feetY };
}
