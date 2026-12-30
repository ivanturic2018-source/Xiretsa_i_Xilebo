import { readFileSync } from 'node:fs';
import { PHYSICS } from '../src/config/balance';
import type { Loadout } from '../src/config/economy';
import { parseLevel, type TiledMap } from '../src/systems/level';
import { NO_INPUT, World, type GameEvent, type Input } from '../src/systems/world';

export const loadMap = (): TiledMap =>
  JSON.parse(readFileSync(new URL('../public/levels/probni-level.json', import.meta.url), 'utf8'));

/** Mali ravni level crtan znakovima: # tlo, = jednosmjerna polica, . prazno. */
export function tinyWorld(drawn: string[], objects: { kind: string; x: number; y: number; w: number; h: number; key?: string; vrsta?: string }[] = [], loadout?: Loadout) {
  // Zadnji red se nastavlja u dubinu, ispod razine vode.
  const rows = [...drawn, ...Array<string>(4).fill(drawn[drawn.length - 1])];
  const all = [{ kind: 'spawn', x: 1, y: rows.findIndex((r) => r[1] === '#') - 2, w: 1, h: 2 }, { kind: 'goal', x: rows[0].length - 1, y: 0, w: 1, h: 1 }, ...objects];
  return new World(parseLevel({
    width: rows[0].length, height: rows.length, tilewidth: 64,
    layers: [
      { name: 'teren', type: 'tilelayer', data: rows.flatMap((r) => [...r].map((c) => (c === '#' ? 1 : c === '=' ? 3 : 0))) },
      { name: 'objekti', type: 'objectgroup', objects: all.map((o, i) => ({
        id: i + 1, name: '', type: 'key' in o || o.kind ? o.kind : '', x: o.x * 64, y: o.y * 64, width: o.w * 64, height: o.h * 64,
        properties: ['key', 'vrsta'].filter((n) => n in o).map((name) => ({ name, value: (o as Record<string, unknown>)[name] })),
      })) },
    ],
  }), loadout);
}

/** Upravlja svijetom kao igrač: drži tipke određeno vrijeme i bilježi događaje. */
export class Driver {
  log: GameEvent[] = [];
  /** Kao pravi igrač: zamahne kad mu je neprijatelj nadohvat ruke. */
  fights = false;
  constructor(readonly world: World) {}
  hold(seconds: number, keys: Partial<Input> = {}, until?: () => boolean): boolean {
    const steps = Math.round(seconds / PHYSICS.step);
    for (let i = 0; i < steps; i++) {
      const input = { ...NO_INPUT, ...keys };
      if (i > 0) input.jumpPressed = input.attackPressed = input.specialPressed = input.swapPressed = false;
      if (this.fights) {
        const p = this.world.player;
        const close = this.world.enemies.list.some((e) => e.alive && e.state !== 'down' && Math.abs(e.x + e.w / 2 - p.x - p.w / 2) < 110 && Math.abs(e.y - p.y) < 70);
        if (close && p.action === 'none') { input.attackPressed = true; input.right = input.left = false; }
      }
      this.world.step(input);
      this.log.push(...this.world.events.splice(0));
      if (until?.()) return true;
    }
    return !until;
  }
  saw(type: GameEvent['type']) { return this.log.some((e) => e.type === type); }
  get p() { return this.world.player; }
  get feet() { return this.p.y + this.p.h; }
  /** Trči do stupca (u pločicama). */
  runTo(col: number, seconds = 8) {
    const right = this.p.x + this.p.w / 2 < col * 64;
    const ok = this.hold(seconds, right ? { right: true } : { left: true },
      () => (right ? this.p.x + this.p.w / 2 >= col * 64 : this.p.x + this.p.w / 2 <= col * 64));
    if (!ok) throw new Error(`Junak nije stigao do stupca ${col}; stoji na ${(this.p.x / 64).toFixed(1)}, ${(this.feet / 64).toFixed(1)}`);
  }
}
