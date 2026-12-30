import { EAST, PLATFORMS, TILE } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

/**
 * skela i splav voze stalno, dizalo kreće pod teretom ili na polugu, trosna
 * daska pada pod nogama, zvona se izmjenjuju u ritmu, "voznja" (skela ili splav) krene pod junakom i vozi do kraja, tenda odbacuje uvis, a krokodil povremeno zagrize.
 */
export type PlatformKind = 'skela' | 'splav' | 'dizalo' | 'trosna' | 'tenda' | 'krokodil' | 'zvono' | 'voznja' | 'trupac' | 'santa' | 'most' | 'taiko' | 'lampion';
export const PLATFORM_KINDS = ['skela', 'splav', 'dizalo', 'trosna', 'tenda', 'krokodil', 'zvono', 'voznja', 'trupac', 'santa', 'most', 'taiko', 'lampion'];
type Mode = 'stalno' | 'teret' | 'poluga';

export interface Platform {
  id: number; kind: PlatformKind;
  x: number; y: number; w: number; h: number;
  prevX: number; prevY: number;
  x0: number; y0: number; x1: number; y1: number;
  mode: Mode; key?: string;
  speed: number;
  /** Uključeno (za način "poluga"). */
  on: boolean;
  /** Položaj na putu od 0 do 1 i smjer. */
  at: number; dir: 1 | -1;
  /** Stanka na kraju puta. */
  wait: number;
  /** Trošna daska: mirno, trese se, pala. Krokodil: mirno, najava, ugriz. */
  state: 'calm' | 'warn' | 'gone' | 'snap';
  time: number;
  /** Zvono: u kojem je taktu čvrsto (0 ili 1). */
  beat: number;
}

export class Platforms {
  readonly list: Platform[];
  /** Zajednički takt svih zvona. */
  private beat = 0;

  constructor(private world: World, objects: LevelObject[]) {
    this.list = objects.filter((o) => o.kind === 'platform').map((o) => {
      const p = o.props, kind = p.vrsta as PlatformKind;
      const at = Number(p.pomak ?? 0);
      const x1 = o.x + Number(p.dx ?? 0) * TILE, y1 = o.y + Number(p.dy ?? 0) * TILE;
      const x = o.x + (x1 - o.x) * at, y = o.y + (y1 - o.y) * at;
      return {
        id: o.id, kind, x, y, w: o.w, h: o.h, prevX: x, prevY: y, x0: o.x, y0: o.y, x1, y1,
        mode: (p.nacin as Mode) ?? 'stalno', key: p.key as string | undefined, speed: Number(p.brzina ?? PLATFORMS.speed) * (kind === 'dizalo' ? 1 : world.hard.platform),
        on: p.nacin !== 'poluga', at, dir: 1, wait: 0, state: 'calm', time: at * PLATFORMS.crocCalm, beat: Number(p.takt ?? 0),
      };
    });
  }

  /** Podignuti most nije ni za što dok ga meta ili poluga ne spusti. */
  solidTop(p: Platform) { return p.state !== 'gone' && (p.kind !== 'most' || p.on); }

  activate(key: string | undefined) {
    let found = false;
    for (const p of this.list) if (key && p.key === key && !p.on) { p.on = true; p.time = 0; found = true; }
    return found;
  }

  /** Junak je opet na kontrolnoj točki: skela ili splav ispred nje čeka na početku. */
  recall(x: number) { for (const p of this.list) if (p.kind === 'voznja' && p.x0 > x) this.home(p); }
  private home(p: Platform) { p.at = 0; p.x = p.prevX = p.x0; p.y = p.prevY = p.y0; p.time = 0; p.on = false; }

  update(dt: number) {
    const w = this.world, takt = PLATFORMS.beat / w.hard.platform, old = Math.floor(this.beat);
    this.beat += dt / takt;
    if (Math.floor(this.beat) !== old && this.list.some((p) => p.kind === 'zvono' && Math.abs(p.x - w.player.x) < 900)) w.events.push({ type: 'beat', x: w.player.x, y: old % 2 });
    for (const p of this.list) {
      p.prevX = p.x; p.prevY = p.y;
      p.time += dt;
      const ridden = w.standingOn === p;
      if (p.kind === 'trosna' || p.kind === 'santa') this.crumble(p, ridden);
      else if (p.kind === 'krokodil') this.bite(p, ridden);
      if (p.kind === 'zvono') {
        const up = Math.floor(this.beat) % 2 === p.beat, left = (1 - (this.beat % 1)) * takt;
        p.state = !up ? 'gone' : left < PLATFORMS.beatWarn ? 'warn' : 'calm';
        continue;
      }
      if (p.kind === 'lampion') { p.y = ridden ? Math.min(p.y0 + EAST.lantern.deep, p.y + EAST.lantern.sink * dt) : Math.max(p.y0, p.y - EAST.lantern.rise * dt); continue; }
      if (p.kind === 'trupac') { this.drift(p, dt); continue; }
      if (p.kind === 'voznja') { this.drive(p, ridden, dt); continue; }
      const length = Math.hypot(p.x1 - p.x0, p.y1 - p.y0);
      if (!length || !p.on) continue;
      if (p.wait > 0) { p.wait -= dt; continue; }
      const loaded = ridden || w.solids.some((s) => s.kind === 'block' && w.blockOn(s) === p);
      if (p.mode === 'teret') {
        const goal = loaded ? 1 : 0;
        if (p.at === goal) { if (loaded) p.wait = 0; continue; }
        // Prazno dizalo malo pričeka prije povratka, da se na njega stigne vratiti.
        if (!loaded && p.dir === 1) { p.dir = -1; p.wait = PLATFORMS.liftReturn; continue; }
        p.dir = loaded ? 1 : -1;
      }
      p.at = Math.max(0, Math.min(1, p.at + (p.dir * p.speed * dt) / length));
      p.x = p.x0 + (p.x1 - p.x0) * p.at;
      p.y = p.y0 + (p.y1 - p.y0) * p.at;
      if (p.mode !== 'teret' && (p.at === 0 || p.at === 1)) { p.dir = p.at === 0 ? 1 : -1; p.wait = PLATFORMS.pause; }
    }
  }

  /** Trupac nosi struja: na kraju potone i opet izroni na početku. */
  private drift(p: Platform, dt: number) {
    if (p.state === 'gone') {
      if (p.time < PLATFORMS.sunk) return;
      p.state = 'calm'; p.time = 0; p.at = 0;
    } else p.at = Math.min(1, p.at + (p.speed * dt) / Math.abs(p.x1 - p.x0));
    p.x = p.x0 + (p.x1 - p.x0) * p.at;
    if (p.at === 0) p.prevX = p.x;
    if (p.at >= 1) { p.state = 'gone'; p.time = 0; } else if (p.at > 0.86) p.state = 'warn';
  }

  private drive(p: Platform, ridden: boolean, dt: number) {
    if (!p.on) { if (!ridden) return; p.on = true; this.world.events.push({ type: 'cart', x: p.x + p.w / 2, y: p.y }); }
    if (ridden) p.time = 0;
    // Ode li bez junaka, a on ostane na obali, vrati se po njega i ne čeka kraj puta.
    if (!ridden && this.world.player.x < p.x0 + p.w && p.time > PLATFORMS.cartReturn) { this.home(p); return; }
    if (p.at < 1) {
      const length = Math.hypot(p.x1 - p.x0, p.y1 - p.y0);
      p.at = Math.min(1, p.at + (p.speed * dt) / length);
      p.x = p.x0 + (p.x1 - p.x0) * p.at;
      p.y = p.y0 + (p.y1 - p.y0) * p.at;
    }
  }

  private crumble(p: Platform, ridden: boolean) {
    if (p.state === 'calm' && ridden) { p.state = 'warn'; p.time = 0; this.world.events.push({ type: 'creak', x: p.x + p.w / 2, y: p.y }); }
    else if (p.state === 'warn' && p.time > (p.kind === 'santa' ? PLATFORMS.floe : PLATFORMS.crumble) * this.world.hard.crumble) { p.state = 'gone'; p.time = 0; this.world.events.push({ type: 'crumble', x: p.x + p.w / 2, y: p.y }); }
    else if (p.state === 'gone' && p.time > PLATFORMS.crumbleBack) { p.state = 'calm'; p.time = 0; }
  }

  private bite(p: Platform, ridden: boolean) {
    if (p.state === 'calm' && p.time > PLATFORMS.crocCalm * this.world.hard.croc) { p.state = 'warn'; p.time = 0; }
    else if (p.state === 'warn' && p.time > PLATFORMS.crocWarn) { p.state = 'snap'; p.time = 0; this.world.events.push({ type: 'snap', x: p.x + p.w / 2, y: p.y }); }
    else if (p.state === 'snap') {
      if (ridden && p.time < 0.2) this.world.trap(p.x + p.w / 2);
      if (p.time > PLATFORMS.crocSnap) { p.state = 'calm'; p.time = 0; }
    }
  }
}
