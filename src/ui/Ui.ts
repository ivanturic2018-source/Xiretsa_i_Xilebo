import { app } from '../app';
import { HEROES, POTION, type HeroId } from '../config/balance';
import { INTRO, type Panel } from '../config/story';
import { LEVELS, isOpen, levelInfo, nextLevel, shopIsOpen, worldOf } from '../config/worlds';
import { WorldMap } from './Map';
import { setIcon } from '../systems/pixel';
import { COINS } from '../config/economy';
import { ControlsScreen, SettingsScreen } from './Settings';
import { Shop } from './Shop';
import { Story } from './Story';
import { Fullscreen } from '../systems/fullscreen';
import type { Button, Device } from '../systems/input';

const LABELS: Record<Exclude<Device, 'keys'>, Record<string, string>> = {
  touch: { kretanje: '◀ ▶', skok: '▲', napad: 'Udarac', moc: 'Moć', zamjena: 'Lice junaka' },
  pad: { kretanje: 'Gljivica', skok: 'A', napad: 'X', moc: 'B', zamjena: 'Y' },
};
const ARROW = (deg: number) => `<svg viewBox="0 0 10 10" shape-rendering="crispEdges" style="rotate:${deg}deg"><path d="M4 1h2v1h1v1h1v1h1v2h-2v3h-4v-3h-2v-2h1v-1h1v-1h1z"/></svg>`;

export interface UiActions {
  play(): void; resume(): void; restart(): void; pause(): void; refresh(): void;
  /** Pokreće zadani level, odnosno vraća se na naslovni prizor. */
  start(level: string): void; home(): void;
}

/** Izbornici, HUD i dodirni gumbi kao običan HTML iznad platna. */
export class Ui {
  private story: Story;
  private shop: Shop;
  private settings: SettingsScreen;
  private controls: ControlsScreen;
  /** Zaslon na koji se vraća iz trgovine. */
  private before: 'title' | 'win' | 'map' = 'title';
  private map: WorldMap;
  /** Zaslon koji se otvori kad se scena vrati na naslov. */
  landing: 'title' | 'map' = 'title';
  private hintText: string | null = null;
  private toastTimer = 0;
  private $ = <T extends HTMLElement>(sel: string) => this.root.querySelector<T>(sel)!;

  constructor(private root: HTMLElement, private actions: UiActions) {
    root.innerHTML = `
      <div class="hud" hidden>
        <div class="stanje">
          <div class="junak"><img alt="" /><span class="samo-citac"></span>
            <div class="srca" role="img"></div>
            <div class="blago"><span class="novci"><img alt="Sesterciji:" /><b>0</b></span><span class="amuleti"><img alt="Amuleti:" /><b>0/3</b></span></div>
          </div>
          <div class="napitak" role="img" hidden><img alt="" /><div class="traka"><i></i></div><b></b></div>
        </div>
        <div class="ikone"><button class="ikona puni" data-act="fullscreen"><svg viewBox="0 0 40 40"><path shape-rendering="crispEdges"/></svg></button>
        <button class="ikona" data-act="pause" aria-label="Pauza"><svg viewBox="0 0 40 40"><path shape-rendering="crispEdges" d="M10 10h8v20h-8zM22 10h8v20h-8z"/></svg></button></div>
      </div>
      <div class="pravilo" hidden><img alt="" /><span></span><div class="traka"><i></i></div></div>
      <div class="sef" role="img" hidden><span>Zavidotep</span><div class="traka"><i></i></div></div>
      <p class="savjet" aria-live="polite" hidden></p>
      <div class="razgovor" aria-live="polite" hidden><img alt="" /><span></span></div>
      <p class="obavijest" role="status" hidden></p>
      <div class="dodir" hidden>
        <div class="lijevo">
          <span class="gumb" data-btn="left">${ARROW(-90)}</span>
          <span class="gumb" data-btn="jump">${ARROW(0)}</span>
          <span class="gumb" data-btn="right">${ARROW(90)}</span>
        </div>
        <div class="desno">
          <span class="gumb" data-btn="swap"><img alt="" /></span>
          <span class="gumb" data-btn="special"><b>Moć</b></span>
          <span class="gumb veliki" data-btn="attack"><img alt="" /></span>
        </div>
      </div>
      <section class="zaslon naslov" data-screen="title" hidden>
        <h1><span class="mali">Xiretsa</span> <span class="i">i</span> <span class="golemi">Xilebo</span></h1>
        <nav><button class="daska glavna" data-act="play">Igraj</button><button class="daska" data-act="shop">Trgovina</button><button class="daska" data-act="settings">Postavke</button><button class="daska" data-act="help">Kontrole</button></nav>
        <button class="ikona puni" data-act="fullscreen"><svg viewBox="0 0 40 40"><path shape-rendering="crispEdges"/></svg></button>
        <button class="tekst-gumb nova" data-act="reset" hidden>Nova igra</button>
      </section>
      <section class="zaslon karta" data-screen="map" aria-label="Karta" hidden></section>
      <section class="zaslon trgovina" data-screen="shop" role="dialog" aria-label="Trgovina" hidden></section>
      <section class="zaslon" data-screen="reset" role="alertdialog" aria-label="Nova igra" hidden>
        <h2>Nova igra?</h2>
        <p class="vrijeme">Izbrisat će se svi sesterciji, amuleti i kupnje. To se ne može vratiti.</p>
        <nav><button class="daska glavna" data-act="back">Zadrži napredak</button><button class="daska" data-act="wipe">Izbriši i kreni ispočetka</button></nav>
      </section>
      <section class="zaslon" data-screen="defeat" role="dialog" aria-label="Poraz" hidden>
        <h2>Ponestalo je srca</h2>
        <p class="vrijeme">Level kreće ispočetka. Skupljeni novčići i amuleti ostaju tvoji.</p>
        <nav><button class="daska glavna" data-act="restart">Kreni ispočetka</button><button class="daska" data-act="map">Karta</button></nav>
      </section>
      <section class="zaslon prica" data-screen="story" role="dialog" aria-label="Priča" hidden></section>
      <section class="zaslon" data-screen="pause" role="dialog" aria-label="Pauza" hidden>
        <h2>Pauza</h2>
        <p class="gdje"></p>
        <nav>
          <button class="daska glavna" data-act="resume">Nastavi</button>
          <button class="daska" data-act="restart">Igraj ispočetka</button>
          <button class="daska" data-act="settings">Postavke</button>
          <button class="daska" data-act="help">Kontrole</button>
          <button class="daska" data-act="map">Karta</button>
          <button class="daska" data-act="main-menu">Glavni izbornik</button>
        </nav>
      </section>
      <section class="zaslon" data-screen="help" role="dialog" aria-label="Kontrole" hidden></section>
      <section class="zaslon" data-screen="settings" role="dialog" aria-label="Postavke" hidden></section>
      <section class="zaslon" data-screen="win" role="dialog" aria-label="Kraj levela" hidden>
        <h2 class="pobjeda"></h2>
        <dl class="rezultat"><div><dt>Sesterciji</dt><dd data-r="coins"></dd></div><div><dt>Amuleti</dt><dd data-r="amulets"></dd></div><div><dt>Vrijeme</dt><dd data-r="time"></dd></div></dl>
        <p class="nagrada"></p>
        <nav><button class="daska" data-act="shop">Otvori trgovinu</button><button class="daska" data-act="next-level">Sljedeći level</button><button class="daska" data-act="map">Karta</button><button class="daska" data-act="restart">Igraj ponovno</button><button class="daska" data-act="main-menu">Nova igra od početka</button></nav>
      </section>
      <output class="fps" hidden></output>
      <div class="zavjesa" aria-hidden="true"></div>
      <div class="okreni" role="alert"><svg viewBox="0 0 30 22" shape-rendering="crispEdges"><path fill="#4a5580" d="M3 7h24v1h1v12h-1v1h-24v-1h-1v-12h1zM11 3h1v-1h6v1h1v-1h1v3h-3v-1h1v-1h-6v1h-1z"/><path fill="#f0b94a" d="M4 9h20v10h-20z"/></svg><p>Okreni uređaj vodoravno za igru.</p><button class="daska glavna" data-act="fullscreen" hidden>Cijeli zaslon</button></div>`;

    root.addEventListener('click', (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (el) this.act(el.dataset.act!);
    });
    root.addEventListener('keydown', (e) => {
      // Na klizaču lijevo i desno mijenjaju vrijednost.
      if ((e.target as HTMLElement).matches('input') && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return;
      if (e.code === 'ArrowDown' || e.code === 'ArrowRight') this.moveFocus(1);
      else if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') this.moveFocus(-1);
      else return;
      e.preventDefault();
    });
    this.story = new Story(this.$('.prica'));
    this.settings = new SettingsScreen(this.$('[data-screen="settings"]'));
    this.controls = new ControlsScreen(this.$('[data-screen="help"]'));
    this.shop = new Shop(this.$('.trgovina'));
    this.map = new WorldMap(this.$('.karta'));
    this.bindTouch();
    this.full.onChange = () => this.renderFull();
    this.renderFull();
  }

  private full = new Fullscreen();
  private renderFull() {
    const { on, supported, useful } = this.full;
    for (const b of this.root.querySelectorAll<HTMLElement>('.puni')) {
      b.hidden = !useful;
      b.setAttribute('aria-label', on ? 'Izađi iz cijelog zaslona' : 'Cijeli zaslon');
      b.querySelector('path')!.setAttribute('d', on ? 'M14 8h4v10h-10v-4h6zM22 8h4v6h6v4h-10zM8 22h10v10h-4v-6h-6zM22 22h10v4h-6v6h-4z' : 'M8 8h10v4h-6v6h-4zM22 8h10v10h-4v-6h-6zM8 22h4v6h6v4h-10zM28 22h4v10h-10v-4h6z');
    }
    this.$('.okreni button').hidden = !supported || on;
  }

  private act(name: string) {
    app.audio.unlock();
    if (['play', 'go', 'next-level', 'resume', 'restart'].includes(name)) this.full.auto();
    switch (name) {
      case 'fullscreen': if (this.full.supported) this.full.toggle(); else this.toast('Na iPhoneu: Podijeli, pa „Dodaj na početni zaslon“. Odande se igra otvara preko cijelog zaslona.', 7000); break;
      // Uvod se sam prikazuje samo jednom; dok prolog nije prijeđen, karta bi bila prazna.
      case 'play': {
        const begin = () => (LEVELS[0].id in app.progress.data.done ? this.openMap() : this.actions.play());
        if (app.progress.firstTime('uvod')) this.playStory(INTRO, begin); else begin();
        break;
      }
      case 'map': this.landing = 'map'; this.actions.home(); break;
      case 'title': this.show('title'); break;
      case 'go': this.enter(this.map.level); break;
      case 'next-level': this.enter(nextLevel(app.level)!.id); break;
      case 'story': { const id = this.map.level; this.playStory(worldOf(id).intro, () => this.openMap(id)); break; }
      case 'shop': this.before = !this.$('[data-screen="map"]').hidden ? 'map' : app.mode === 'title' ? 'title' : 'win'; this.shop.open(); this.show('shop'); break;
      case 'leave': if (this.before === 'map') this.openMap(); else this.show(this.before); break;
      case 'reset': this.show('reset'); break;
      case 'wipe': app.progress.reset(); this.landing = 'title'; this.actions.home(); this.toast('Krenula je nova igra.'); break;
      case 'next': app.audio.play('swap'); this.story.next(); break;
      case 'skip': this.story.finish(); break;
      case 'resume': this.actions.resume(); break;
      case 'pause': this.actions.pause(); break;
      case 'main-menu': this.landing = 'title'; this.actions.home(); break;
      case 'restart': this.actions.restart(); break;
      case 'help': this.controls.open(); this.show('help'); break;
      case 'back': this.show(app.mode === 'title' ? 'title' : 'pause'); break;
      case 'settings': this.settings.open(); this.show('settings'); break;
      case 'defaults': this.settings.reset(); break;
      case 'default-keys': this.controls.reset(); break;
    }
  }
  private openMap(select?: string) { this.map.open(select); this.show('map'); }
  /** Ulazak u level; prije prvog levela svijeta ide njegova priča. */
  private enter(id: string) {
    if (!isOpen(id, app.progress.data.done)) return;
    const world = worldOf(id), go = () => this.actions.start(id);
    if (world.levels[0].id === id && world.id !== 'prolog' && app.progress.firstTime(world.id)) this.playStory(world.intro, go);
    else go();
  }
  private playStory(panels: Panel[], done: () => void) {
    this.story.start(panels, 'Krenimo!', done);
    this.show('story');
  }
  levelDone(seconds: number, reward: number) {
    this.reward = reward;
    const world = worldOf(app.level), last = world.levels[world.levels.length - 1].id === app.level;
    // Zadnji level cijele igre: napredak se vraća na nulu, pa se sve može igrati ispočetka.
    this.total = nextLevel(app.level) ? null : app.progress.completeGame();
    if (last && app.progress.firstTime(`${world.id}-kraj`)) this.playStory(world.outro, () => this.showWin(seconds)); else this.showWin(seconds);
  }
  private reward = 0;
  private total: { coins: number; amulets: number } | null = null;

  // ---------- HUD ----------

  setHearts(now: number, max: number) {
    const el = this.$('.srca');
    el.setAttribute('aria-label', `Zdravlje: ${now} od ${max}`);
    const lost = now < el.querySelectorAll('.puno').length;
    el.replaceChildren(...Array.from({ length: max }, (_, i) => {
      const img = new Image();
      img.alt = '';
      if (i < now) img.className = 'puno';
      else if (lost && i === now) img.className = 'izgubljeno';
      setIcon(img, i < now ? 'srce' : 'srce-prazno', 2);
      return img;
    }));
  }
  /** Novčanik i amuleti; `gained` kratko istakne što je upravo skupljeno. */
  setPurse(gained?: 'coin' | 'amulet') {
    const { progress } = app;
    setIcon(this.$<HTMLImageElement>('.novci img'), 'sestercij-0', 2);
    setIcon(this.$<HTMLImageElement>('.amuleti img'), 'amulet', 1.25);
    this.$('.amuleti').hidden = Boolean(levelInfo(app.level).boss);
    this.$('.novci b').textContent = String(progress.wallet);
    this.$('.amuleti b').textContent = `${progress.amuletsIn(app.level)}/${COINS.amulets}`;
    const el = gained && this.$(gained === 'coin' ? '.novci' : '.amuleti');
    if (el) { el.getAnimations().forEach((a) => a.cancel()); el.animate([{ transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 140, easing: 'steps(3)' }); }
  }
  /** Posebno pravilo kušnje: plamen, val ili broj guski. */
  setRule(rule: { icon: string; label: string; fill?: number } | null) {
    const el = this.$('.pravilo');
    el.hidden = !rule;
    if (!rule) return;
    const text = el.querySelector('span')!;
    if (text.textContent !== rule.label) { text.textContent = rule.label; setIcon(el.querySelector('img')!, rule.icon, rule.icon === 'guska' ? 0.7 : rule.icon === 'sob' ? 0.6 : rule.icon === 'bacva' ? 0.75 : rule.icon === 'pcela-0' ? 3 : rule.icon === 'gradnja-5' || rule.icon === 'barikada-5' ? 0.6 : 2.5); }
    el.querySelector<HTMLElement>('.traka')!.hidden = rule.fill === undefined;
    el.classList.toggle('kraj', rule.fill !== undefined && rule.fill < 0.35);
    el.style.setProperty('--ostalo', String(rule.fill ?? 0));
  }
  setBoss(boss: { hp: number; phase: number; name: string } | null) {
    const el = this.$('.sef');
    el.hidden = !boss;
    if (!boss) return;
    el.style.setProperty('--zivot', String(boss.hp));
    el.querySelector('span')!.textContent = boss.name;
    el.setAttribute('aria-label', `${boss.name}, faza ${boss.phase} od 3`);
  }
  setPotion(left: number) {
    const el = this.$('.napitak');
    el.hidden = left <= 0;
    if (left <= 0) return;
    const seconds = String(Math.ceil(left)), label = el.querySelector('b')!;
    if (label.textContent !== seconds) {
      label.textContent = seconds;
      setIcon(el.querySelector('img')!, 'bocica', 1.5);
      el.setAttribute('aria-label', `Čarobni napitak djeluje još ${seconds} s`);
      el.classList.toggle('kraj', left <= 3);
    }
    el.style.setProperty('--ostalo', String(left / POTION.time));
  }

  /** Oblačić iznad junaka; x i y su udio širine i visine zaslona. */
  talk(line: { hero: string; text: string } | null, x = 0, y = 0) {
    const el = this.$('.razgovor');
    el.hidden = !line || !app.input.enabled;
    if (!line) return;
    const text = this.$('.razgovor span');
    if (text.textContent !== line.text) {
      text.textContent = line.text;
      setIcon(this.$<HTMLImageElement>('.razgovor img'), `${line.hero}-lice`, 1);
    }
    el.style.left = `clamp(170px, ${x * 100}%, 100% - 170px)`;
    el.style.top = `${y * 100}%`;
  }


  ready() {
    this.root.classList.add('spremno');
    document.body.classList.add('gotovo');
    if (app.mode !== 'title') { this.show(null); this.toast(levelInfo(app.level).name); }
    else if (this.landing === 'map') this.openMap();
    else this.show('title');
    this.landing = 'title';
  }

  /** Prikazuje jedan izbornik ili, bez argumenta, igru. */
  show(screen: 'title' | 'story' | 'pause' | 'help' | 'win' | 'shop' | 'defeat' | 'reset' | 'map' | 'settings' | null) {
    const { done } = app.progress.data;
    this.$('[data-screen="title"] [data-act="shop"]').hidden = !shopIsOpen(done);
    this.$('.gdje').textContent = levelInfo(app.level).name;
    this.$('.nova').hidden = app.progress.isFresh;
    if (screen !== null && screen !== 'title') this.$('.obavijest').hidden = true;
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-screen]')) el.hidden = el.dataset.screen !== screen;
    const playing = screen === null;
    this.$('.hud').hidden = !playing;
    this.root.classList.toggle('izbornik', !playing);
    app.audio.duck(playing || screen === 'title' || screen === 'story' || screen === 'map' ? 1 : 0.4);
    app.input.enabled = playing;
    app.input.reset();
    if (!playing) this.hint(null);
    this.setDevice(app.input.device);
    this.root.querySelector<HTMLElement>(`[data-screen="${screen}"] .glavna:not([hidden])`)?.focus({ preventScroll: true });
    if (playing) (document.activeElement as HTMLElement | null)?.blur();
  }

  private moveFocus(step: number) {
    const buttons = [...this.root.querySelectorAll<HTMLElement>('.zaslon:not([hidden]) button:not([disabled]):not([hidden]), .zaslon:not([hidden]) input')];
    if (!buttons.length) return;
    const i = buttons.indexOf(document.activeElement as HTMLElement);
    buttons[(i + step + buttons.length) % buttons.length].focus();
  }
  /** Upravljanje izbornikom pomoću gamepada. */
  padMenu(pressed: Set<number>) {
    const slider = document.activeElement as HTMLInputElement | null, turn = pressed.has(15) ? 1 : pressed.has(14) ? -1 : 0;
    if (turn && slider?.type === 'range') { if (turn > 0) slider.stepUp(); else slider.stepDown(); slider.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (turn) this.moveFocus(turn);
    if (pressed.has(13)) this.moveFocus(1);
    if (pressed.has(12)) this.moveFocus(-1);
    if (pressed.has(0)) (document.activeElement as HTMLElement | null)?.click?.();
  }

  setHero(hero: HeroId) {
    const other: HeroId = hero === 'xiretsa' ? 'xilebo' : 'xiretsa';
    setIcon(this.$<HTMLImageElement>('.junak > img'), `${hero}-lice`, innerHeight < 480 ? 1 : 1.5);
    this.$('.junak .samo-citac').textContent = HEROES[hero].name;
    setIcon(this.$<HTMLImageElement>('[data-btn="attack"] img'), hero === 'xilebo' ? 'saka' : 'mac', hero === 'xilebo' ? 3 : 1.25);
    setIcon(this.$<HTMLImageElement>('[data-btn="swap"] img'), `${other}-lice`, 1);
  }

  setDevice(device: Device) {
    this.$('.dodir').hidden = device !== 'touch' || !app.input.enabled;
    this.renderHint();
  }

  hint(text: string | null) {
    if (text === this.hintText) return;
    this.hintText = text;
    this.renderHint();
  }
  private renderHint() {
    const el = this.$('.savjet');
    el.hidden = !this.hintText;
    if (!this.hintText) return;
    const { device } = app.input, k = app.progress.data.settings.keys;
    const labels = device === 'keys' ? { kretanje: `${k.left[0].label} ${k.right[0].label}`, skok: k.jump[0].label, napad: 'Lijevi klik', moc: k.special[0].label, zamjena: k.swap[0].label } as Record<string, string> : LABELS[device];
    el.replaceChildren(...this.hintText.split(/(\{\w+\}[.,:]?)/).map((part) => {
      const key = part.match(/^\{(\w+)\}/)?.[1];
      if (!key) return document.createTextNode(part);
      const kbd = document.createElement('kbd');
      kbd.textContent = labels[key] ?? key;
      // Točka ostaje uz tipku i kad se tekst prelomi.
      const group = document.createElement('span');
      group.style.whiteSpace = 'nowrap';
      group.append(kbd, part.slice(key.length + 2));
      return group;
    }));
  }

  toast(text: string, time = 2400) {
    const el = this.$('.obavijest');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (el.hidden = true), time);
  }
  setFps(fps: number | null) { const el = this.$('.fps'); el.hidden = fps === null; if (fps !== null) el.textContent = `${fps} FPS`; }
  curtain(closed: boolean) { this.root.classList.toggle('zatvoreno', closed); }

  showWin(seconds: number) {
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
    const { progress } = app, cell = (name: string, text: string) => { this.$(`[data-r="${name}"]`).textContent = text; };
    const info = levelInfo(app.level), world = worldOf(app.level), last = world.levels[world.levels.length - 1].id === app.level;
    this.$('.pobjeda').textContent = last ? world.victory : 'Level prijeđen!';
    cell('coins', info.boss ? `+${this.reward}` : `${progress.coinsIn(app.level)} od ${COINS.perLevel}`);
    cell('amulets', info.boss ? 'nema' : `${progress.amuletsIn(app.level)} od ${COINS.amulets}`);
    // Glavni gumb: trgovina kad se otvara, inače sljedeći level, a na kraju karta.
    const next = nextLevel(app.level), win = this.$('[data-screen="win"]');
    win.querySelector<HTMLElement>('[data-act="shop"]')!.hidden = !info.shop;
    win.querySelector<HTMLElement>('[data-act="next-level"]')!.hidden = !next;
    const main = info.shop ? 'shop' : next ? 'next-level' : 'map';
    for (const b of win.querySelectorAll<HTMLElement>('nav .daska')) b.classList.toggle('glavna', b.dataset.act === main);
    cell('time', `${m} min ${s} s`);
    this.$('.nagrada').textContent = this.reward ? `${info.boss ? ({ rim: 'Cezar nevoljko', britanija: 'Čajomir', amerika: 'Mika', noc: 'Kleopatra', sjever: 'Sigrun', grcka: 'Princeza Talija', obrana: 'Čajomir', istok: 'Carica' }[world.id] ?? 'Kleopatra') : 'Čudomiks'} vam daruje ${this.reward} sestercija. U novčaniku ih je sada ${progress.wallet}.` : `U novčaniku je ${progress.wallet} sestercija.`;
    if (this.total) {
      // Priča o završetku opet se smije prikazati i u sljedećem prolasku.
      app.progress.reset();
      this.$('.nagrada').textContent = `Cijela igra je prijeđena! Skupljeno: ${this.total.coins} novčića i ${this.total.amulets} amuleta. Sve kreće od nule, pa igraj opet.`;
    }
    for (const b of win.querySelectorAll<HTMLElement>('nav .daska')) {
      const fresh = b.dataset.act === 'main-menu';
      if (this.total) { b.hidden = !fresh; b.classList.toggle('glavna', fresh); } else if (fresh) b.hidden = true; else if (b.dataset.act === 'map' || b.dataset.act === 'restart') b.hidden = false;
    }
    this.show('win');
  }

  /**
   * Svaki prst ima svoj gumb i smije kliziti s jednoga na drugi. Prst koji s
   * lijeve ili desne strelice sklizne na skok drži oboje: trči i skače.
   */
  private bindTouch() {
    const pad = this.$('.dodir');
    const fingers = new Map<number, HTMLElement>();
    const set = (id: number, el: HTMLElement | null) => {
      const old = fingers.get(id) ?? null;
      if (old === el) return;
      app.input.up(`skok${id}`);
      this.$('[data-btn="jump"]').classList.remove('stisnut');
      app.input.up(`prst${id}`);
      if (el) { fingers.set(id, el); app.input.down(`prst${id}`, el.dataset.btn as Button); navigator.vibrate?.(8); }
      else fingers.delete(id);
      if (old && ![...fingers.values()].includes(old)) old.classList.remove('stisnut');
      el?.classList.add('stisnut');
    };
    const under = (e: PointerEvent) =>
      (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-btn]') ?? null) as HTMLElement | null;
    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      app.audio.unlock();
      app.input.use('touch');
      const el = under(e);
      if (!el) return;
      e.preventDefault();
      set(e.pointerId, el);
    });
    addEventListener('pointermove', (e) => {
      if (!fingers.has(e.pointerId)) return;
      const el = under(e), now = fingers.get(e.pointerId)!, jump = this.$('[data-btn="jump"]');
      const running = now.dataset.btn === 'left' || now.dataset.btn === 'right';
      if (running && (el === jump || el === now)) {
        if (el === jump) app.input.down(`skok${e.pointerId}`, 'jump'); else app.input.up(`skok${e.pointerId}`);
        jump.classList.toggle('stisnut', el === jump || [...fingers.values()].includes(jump));
      } else if (el) set(e.pointerId, el);
    });
    for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => set(e.pointerId, null));
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }

}
