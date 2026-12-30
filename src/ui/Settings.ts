import { app } from '../app';
import { ACTIONS, assign, defaultKeys, keyFrom, usable, type Button } from '../config/controls';
import { defaultSettings, type Settings } from '../systems/save';

/** Primjenjuje spremljene postavke na zvuk, unos i dodirne gumbe. */
export function applySettings() {
  const s = app.progress.data.settings, style = document.documentElement.style;
  app.audio.setVolumes(s.music, s.effects);
  app.input.setKeys(s.keys);
  app.shake = s.shake;
  style.setProperty('--gumb-mjera', String(s.touchSize / 100));
  style.setProperty('--gumb-proz', String(s.touchAlpha / 100));
}

type Slider = 'music' | 'effects' | 'touchSize' | 'touchAlpha';
const SLIDERS: { id: Slider; name: string; min: number; max: number; step: number; unit: string }[] = [
  { id: 'music', name: 'Glazba', min: 0, max: 10, step: 1, unit: '' },
  { id: 'effects', name: 'Zvučni efekti', min: 0, max: 10, step: 1, unit: '' },
  { id: 'touchSize', name: 'Veličina dodirnih gumba', min: 70, max: 140, step: 10, unit: ' %' },
  { id: 'touchAlpha', name: 'Vidljivost dodirnih gumba', min: 20, max: 100, step: 10, unit: ' %' },
];
const SWITCHES: { id: 'shake' | 'fps'; name: string }[] = [{ id: 'shake', name: 'Trešnja kamere' }, { id: 'fps', name: 'Brojač sličica u sekundi' }];

export class SettingsScreen {
  constructor(private root: HTMLElement) {
    const slider = (s: (typeof SLIDERS)[number]) => `
      <label class="red"><span>${s.name}</span><input type="range" name="${s.id}" min="${s.min}" max="${s.max}" step="${s.step}" /><output></output></label>`;
    root.innerHTML = `
      <h2>Postavke</h2>
      <div class="tablica postavke">
        ${SLIDERS.slice(0, 2).map(slider).join('')}
        ${SWITCHES.map((s) => `<div class="red"><span id="ime-${s.id}">${s.name}</span><button class="prekidac" role="switch" data-switch="${s.id}" aria-labelledby="ime-${s.id}"><i></i><b></b></button></div>`).join('')}
        ${SLIDERS.slice(2).map(slider).join('')}
        <div class="primjer" aria-hidden="true"><span class="gumb"><svg viewBox="0 0 10 10" shape-rendering="crispEdges"><path d="M4 1h2v1h1v1h1v1h1v2h-2v3h-4v-3h-2v-2h1v-1h1v-1h1z"/></svg></span></div>
      </div>
      <nav class="red-gumba"><button class="daska" data-act="defaults">Vrati zadano</button><button class="daska glavna" data-act="back">Natrag</button></nav>`;
    root.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      this.set(el.name as Slider, Number(el.value));
    });
    // Kad igrač pusti klizač, čuje novu glasnoću.
    root.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).name === 'effects') app.audio.play('coin'); });
    root.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-switch]')?.dataset.switch as 'shake' | 'fps' | undefined;
      if (id) this.set(id, !app.progress.data.settings[id]);
    });
  }
  open() { this.render(); }
  /** Tipke ostaju kakve jesu; njih vraća zaslon s kontrolama. */
  reset() {
    const { keys: _keys, ...rest } = defaultSettings();
    for (const [id, value] of Object.entries(rest)) app.progress.setting(id as keyof Settings, value as never);
    applySettings();
    this.render();
  }
  private set<K extends keyof Settings>(id: K, value: Settings[K]) {
    app.progress.setting(id, value);
    applySettings();
    this.render();
  }
  private render() {
    const s = app.progress.data.settings;
    for (const { id, min, max, unit } of SLIDERS) {
      const input = this.root.querySelector<HTMLInputElement>(`[name="${id}"]`)!;
      input.value = String(s[id]);
      input.style.setProperty('--udio', String((s[id] - min) / (max - min)));
      const text = s[id] === 0 ? 'isključeno' : `${s[id]}${unit}`;
      input.nextElementSibling!.textContent = text;
      input.setAttribute('aria-valuetext', text);
    }
    for (const { id } of SWITCHES) {
      const el = this.root.querySelector<HTMLElement>(`[data-switch="${id}"]`)!;
      el.setAttribute('aria-checked', String(s[id]));
      el.querySelector('b')!.textContent = s[id] ? 'Uključeno' : 'Isključeno';
    }
  }
}

const PAD: Record<Button, string> = { left: 'Gljivica', right: 'Gljivica', jump: 'A', attack: 'X', special: 'B', swap: 'Y', pause: 'Start' };
const TOUCH: Record<Button, string> = { left: '◀', right: '▶', jump: '▲', attack: 'Mač ili šaka', special: 'Moć', swap: 'Lice junaka', pause: 'Gore desno' };

/** Popis kontrola; klik na tipku čeka novu tipku. */
export class ControlsScreen {
  private waiting: { button: Button; slot: number } | null = null;

  constructor(private root: HTMLElement) {
    root.innerHTML = `
      <h2>Kontrole</h2>
      <div class="tablica kontrole"><table>
        <thead><tr><th>Radnja</th><th colspan="2">Tipkovnica</th><th>Gamepad</th><th>Dodir</th></tr></thead>
        <tbody>${ACTIONS.map((a) => `<tr><th>${a.name}</th>${[0, 1].map((slot) => `<td><button class="tipka" data-key="${a.id}" data-slot="${slot}"></button></td>`).join('')}<td>${PAD[a.id]}</td><td>${TOUCH[a.id]}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="poruka" role="status"></p>
      <nav class="red-gumba"><button class="daska" data-act="default-keys">Vrati zadane tipke</button><button class="daska glavna" data-act="back">Natrag</button></nav>`;
    root.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-key]');
      if (!el) return;
      this.waiting = { button: el.dataset.key as Button, slot: Number(el.dataset.slot) };
      this.render();
      this.say('Pritisni novu tipku. Esc odustaje.');
    });
    // Hvata tipku prije ostatka igre.
    addEventListener('keydown', (e) => {
      if (!this.waiting || root.hidden) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      const { button, slot } = this.waiting;
      if (e.code === 'Escape' && button !== 'pause') { this.stop(''); return; }
      if (!usable(e.code)) { this.say('Tu tipku koristi računalo. Odaberi drugu.', true); return; }
      const { keys } = app.progress.data.settings, key = keyFrom(e.code, e.key);
      const owner = ACTIONS.find((a) => a.id !== button && keys[a.id].some((k) => k.code === key.code));
      app.progress.setting('keys', assign(keys, button, slot, key));
      applySettings();
      this.stop(owner ? `${key.label} je dosad bila za „${owner.name}“, pa su tipke zamijenile mjesta.` : 'Spremljeno.');
    }, { capture: true });
  }
  open() { this.waiting = null; this.render(); this.say('Klikni tipku koju želiš promijeniti. Udarac je uvijek i na lijevom kliku miša.'); }
  reset() { app.progress.setting('keys', defaultKeys()); applySettings(); this.waiting = null; this.render(); this.say('Vraćene su zadane tipke.'); }

  private stop(text: string) { this.waiting = null; this.render(); this.say(text); }
  private say(text: string, bad = false) { const el = this.root.querySelector('.poruka')!; el.textContent = text; el.classList.toggle('lose', bad); }
  private render() {
    const { keys } = app.progress.data.settings;
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-key]')) {
      const id = el.dataset.key as Button, slot = Number(el.dataset.slot), on = this.waiting?.button === id && this.waiting.slot === slot;
      el.textContent = on ? '…' : keys[id][slot].label;
      el.classList.toggle('ceka', on);
      el.setAttribute('aria-label', `${ACTIONS.find((a) => a.id === id)!.name}, ${slot + 1}. tipka: ${keys[id][slot].label}`);
    }
  }
}
