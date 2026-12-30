import type { Button, Keymap } from '../config/controls';
import { NO_INPUT, type Input } from './world';

export type { Button };
export type Device = 'keys' | 'touch' | 'pad';

// Raspored "standard": A, X, B, Y, Start, križić
const PAD: Record<number, Button> = { 0: 'jump', 2: 'attack', 1: 'special', 3: 'swap', 9: 'pause', 14: 'left', 15: 'right' };

/** Spaja tipkovnicu, miš, dodir i gamepad u jedan zajednički unos. */
export class InputSystem {
  device: Device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  onDevice: (d: Device) => void = () => {};
  onPause: () => void = () => {};
  /** Igra je zaustavljena ili je otvoren izbornik. */
  enabled = false;
  private keys = new Map<string, Button>();
  private held = new Map<string, Button>();
  private pressed = new Set<Button>();
  private padPrev = new Set<number>();

  constructor(gameArea: HTMLElement) {
    addEventListener('keydown', (e) => {
      const button = this.keys.get(e.code);
      if (!button || e.defaultPrevented || e.metaKey) return;
      if (button === 'pause') { if (!e.repeat) this.onPause(); return; }
      if (!this.enabled) return;
      e.preventDefault();
      this.use('keys');
      if (!e.repeat) this.down(e.code, button);
    });
    addEventListener('keyup', (e) => this.up(e.code));
    gameArea.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      this.use('keys');
      if (this.enabled) this.pressed.add('attack');
    });
    gameArea.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('blur', () => this.reset());
  }

  setKeys(map: Keymap) {
    this.keys.clear();
    // Strelice gore i dolje uvijek rade kao pomoć, osim ako ih igrač dodijeli nečem drugom.
    this.keys.set('ArrowUp', 'jump').set('ArrowDown', 'special').set('Escape', 'pause');
    for (const [button, keys] of Object.entries(map)) for (const key of keys) this.keys.set(key.code, button as Button);
    this.reset();
  }

  down(source: string, button: Button) {
    if (this.held.has(source)) return;
    this.held.set(source, button);
    if (this.enabled) this.pressed.add(button);
  }
  up(source: string) { this.held.delete(source); }
  reset() { this.held.clear(); this.pressed.clear(); }

  use(device: Device) {
    if (this.device === device) return;
    this.device = device;
    this.onDevice(device);
  }

  /** Poziva se jednom po slici. Vraća tipke gamepada pritisnute baš sada. */
  pollPad(): Set<number> {
    const fresh = new Set<number>();
    const pad = navigator.getGamepads?.().find((p) => p?.connected);
    if (!pad) return fresh;
    const now = new Set<number>();
    pad.buttons.forEach((b, i) => { if (b.pressed) now.add(i); });
    // Gljivica se ponaša kao križić.
    if (pad.axes[0] < -0.4) now.add(14);
    if (pad.axes[0] > 0.4) now.add(15);
    if (pad.axes[1] < -0.6) now.add(12);
    if (pad.axes[1] > 0.6) now.add(13);
    for (const i of now) {
      if (this.padPrev.has(i)) continue;
      fresh.add(i);
      this.use('pad');
      if (PAD[i] === 'pause') this.onPause();
      else if (PAD[i]) this.down(`pad${i}`, PAD[i]);
    }
    for (const i of this.padPrev) if (!now.has(i)) this.up(`pad${i}`);
    this.padPrev = now;
    return fresh;
  }

  /** Stanje za jedan korak fizike; pritisci se troše. */
  consume(): Input {
    if (!this.enabled) return NO_INPUT;
    const held = new Set(this.held.values());
    const input: Input = {
      left: held.has('left'), right: held.has('right'),
      // Vrlo kratak dodir mora se računati kao skok i kad je prst već podignut.
      jump: held.has('jump') || this.pressed.has('jump'),
      jumpPressed: this.pressed.has('jump'), attackPressed: this.pressed.has('attack'),
      specialPressed: this.pressed.has('special'), swapPressed: this.pressed.has('swap'),
    };
    this.pressed.clear();
    return input;
  }
}
