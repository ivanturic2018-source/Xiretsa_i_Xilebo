/**
 * Graditelj levela: slaže level od dijelova i zapisuje običan Tiled JSON.
 * Uz level zapisuje i putne točke po kojima test provjerava da je prohodan.
 */
const T = 64, EMPTY = 0, GROUND = 1, PLANK = 3, CAVE = 4;

export class Level {
  constructor(meta) {
    this.meta = meta;
    this.rows = meta.redova ?? 22; this.base = this.rows - 5;
    this.x = 0; this.r = meta.pocetak ?? this.base;
    this.cells = new Map(); this.back = new Map();
    this.objects = []; this.id = 1; this.keys = 0;
    /** Putne točke i odvojci do amuleta. */
    this.route = [];
    this.coins = 0; this.amulets = 0;
    this.runs = [];
  }

  // ---------- osnovno ----------
  set(x0, x1, y0, y1, v, map = this.cells) { for (let y = Math.max(0, y0); y <= Math.min(this.rows - 1, y1); y++) for (let x = x0; x <= x1; x++) map.set(y * 4096 + x, v); }
  ground(x0, x1, r) { this.set(x0, x1, r, this.rows - 1, GROUND); }
  obj(type, x, y, w, h, props = {}) { const o = { id: this.id++, type, x, y, w, h, props }; this.objects.push(o); return o; }
  key() { return `k${++this.keys}`; }
  go(x, r, extra = {}) { this.route.push({ x: +(x + 0.5).toFixed(2), r, ...(this.carry ? { nosi: true } : {}), ...extra }); return this; }
  coin(x, y) { this.coins++; this.obj('coin', x + 0.3, y + 0.3, 0.4, 0.4); }
  coinRow(x, n, r) { for (let i = 0; i < n; i++) this.coin(x + i, r - 1); return this; }
  /** Novčić na vrhu skoka preko rupe: ondje ga i Xiretsa i Xilebo zahvate tijelom. */
  hopCoin(x, r) { this.coin(x - 0.5, r - 3.2); }
  coinArc(x, n, r, h) { for (let i = 0; i < n; i++) this.coin(x + i, r - 1.2 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * h); return this; }
  sign(text, dx = 1) { this.obj('sign', this.x + dx, this.r - 1, 1, 1, { tekst: text }); return this; }
  talk(who, text, dx = 1) { this.obj('talk', this.x + dx, this.r - 3, 2, 3, { tko: who, tekst: text }); return this; }
  enemy(kind, x, r = this.r, range = 3, props = {}) { return this.obj('enemy', x, r - 2, 1, 2, { vrsta: kind, domet: range, ...props }); }
  amulet(x, r, route) { this.amulets++; const o = this.obj('amulet', x + 0.2, r - 1.1, 0.6, 0.7); this.route.push({ side: true, x: x + 0.5, r, take: o.id, ...route }); }
  /** Luk iznad prolaza; `h` je visina prolaza. */
  arch(x0, x1, r, h = 2, top = 9) { this.set(x0, x1, r - top - h, r - h - 1, GROUND); this.set(x0, x1, r - h, r - 1, CAVE, this.back); }

  // ---------- dijelovi ----------
  start() {
    this.flat(8, { free: true });
    this.obj('spawn', 3, this.r - 2, 1, 2);
    return this;
  }
  /** Ravno tlo; neprijatelji su [vrsta, pomak, domet]. */
  flat(n, { enemies = [], free = false, coins } = {}) {
    this.ground(this.x, this.x + n - 1, this.r);
    this.go(this.x + 0.6, this.r);
    for (const [kind, dx, range] of enemies) this.enemy(kind, this.x + dx, this.r, range);
    if (coins) this.coinRow(this.x + coins[0], coins[1], this.r);
    else if (!free) this.runs.push([this.x, n, this.r]);
    this.x += n;
    return this.go(this.x - 1.5, this.r);
  }
  up(h) {
    if (this.back.get((this.r - 1) * 4096 + this.x - 1) === CAVE) throw new Error(`${this.meta.id}: stepenica odmah iza prolaza; strop ne da skočiti.`);
    this.r -= h;
    return this;
  }
  down(h) { this.r += h; return this; }
  check() { const n = 4; this.ground(this.x, this.x + n - 1, this.r); this.obj('checkpoint', this.x + 1, this.r - 2, 1, 2); this.x += n; return this.go(this.x - 2, this.r); }
  gap(n, planks = []) {
    for (const [dx, dr, w = 2] of planks) { this.set(this.x + dx, this.x + dx + w - 1, this.r + dr, this.r + dr, PLANK); this.coinRow(this.x + dx, w, this.r + dr); }
    if (!planks.length) { if (n > 4) throw new Error('Prazna provalija smije biti široka najviše 4.'); this.hopCoin(this.x + n / 2, this.r); }
    this.x += n;
    return this;
  }
  platform(kind, x, r, w, props = {}) { return this.obj('platform', x, r, w, 0.35, { vrsta: kind, ...props }); }
  /** Putna točka: junak stoji na platformi koja vozi. */
  ride(o) { this.route.push({ x: +(o.x + o.w / 2).toFixed(2), r: +o.y.toFixed(2), until: { on: o.id }, ...(this.carry ? { nosi: true } : {}) }); }
  /** Skela koja vozi preko provalije. */
  scaffold(n, { speed = 120, phase = 0, w = 3 } = {}) {
    this.ride(this.platform('skela', this.x + 0.2, this.r, w, { dx: n - w - 0.4, brzina: speed, pomak: phase }));
    this.coinRow(this.x + 3, n - 5, this.r); // skupljaju se tijekom vožnje
    this.x += n;
    return this;
  }
  /** Dvije skele s otočićem u zraku, druga ide gore-dolje. */
  scaffoldPair(n, rise = 3, speed = 110) {
    const half = Math.floor(n / 2);
    this.platform('skela', this.x + 0.2, this.r, 2.6, { dx: half - 3, brzina: speed });
    this.platform('skela', this.x + half + 0.6, this.r, 2.6, { dy: -rise, brzina: speed * 0.8 });
    this.coinRow(this.x + 2, half - 3, this.r);
    this.coinRow(this.x + half + 1, 2, this.r - rise);
    this.x += n;
    this.r -= rise;
    return this;
  }
  /** Dizalo uz liticu: `mode` je teret, stalno ili poluga (tada polugu stavlja sam). */
  lift(h, { mode = 'teret', speed = 130 } = {}) {
    const key = mode === 'poluga' ? this.key() : undefined;
    if (key) {
      this.flat(5, { free: true });
      this.obj('lever', this.x - 3, this.r - 0.6, 1, 0.6, { key });
      this.route.push({ x: this.x - 2.5, r: this.r, until: { solid: this.id - 1 }, hero: 'xilebo' });
    }
    this.ground(this.x, this.x + 2, this.r + 1);
    this.platform('dizalo', this.x, this.r, 3, { dy: -h, brzina: speed, nacin: mode, ...(key ? { key } : {}) });
    for (let i = 1; i < h; i += 2) this.coin(this.x + 1, this.r - i - 1);
    this.x += 3;
    this.r -= h;
    return this;
  }
  /**
   * Niz oslonaca iznad provalije ili vode, s pravim skokom između njih.
   * Najviše dva oslonca do sljedećeg čvrstog tla, inače ispadne most.
   */
  hops(kind, n, { first, w, between, last, dr, coin }) {
    if (this.carry) throw new Error(`${this.meta.id}: ${kind} - razmak je prevelik za nošenje bačve.`);
    if (n < 1 || n > 2) throw new Error(`${this.meta.id}: ${kind} smije doći jedan ili dva u nizu, a ne ${n}.`);
    let x = this.x + first;
    for (let i = 0; i < n; i++) {
      this.platform(kind, x, this.r + dr, w, kind === 'krokodil' ? { pomak: ((this.x * 7 + i * 4) % 10) / 10 } : {});
      coin(x + w / 2);
      x += w + (i < n - 1 ? between : last);
    }
    this.x = Math.round(x);
    return this;
  }
  /** Rijeka: k = krokodil, s = splav koji vozi, o = otočić. Između svega je otvorena voda. */
  river(seq) {
    const dr = this.base + 1.45 - this.r;
    for (const part of seq.split('o').flatMap((p, i) => (i ? ['o', p] : [p]))) {
      if (part === 'o') { this.ground(this.x, this.x + 3, this.r); this.x += 4; this.go(this.x - 2, this.r); }
      else if (part === 's') {
        // Splav pluta malo više od krokodila, da i Xilebo s bačvom lako skoči na obalu.
        this.ride(this.platform('splav', this.x + 0.8, this.r + dr - 0.25, 2.6, { dx: 6.8, brzina: 110 }));
        this.coinRow(this.x + 3, 5, this.r + dr - 0.25);
        this.x += 11;
      } else if (/^k+$/.test(part)) {
        this.hops('krokodil', part.length, { first: 3.3, w: 2.3, between: 3.2, last: 3.3, dr, coin: (x) => this.coin(x - 0.5, this.r + dr - 1) });
      } else throw new Error(`Nepoznat dio rijeke "${part}".`);
    }
    return this;
  }
  tunnel(n) {
    if (this.carry) throw new Error(`${this.meta.id}: Xilebo s bačvom ne može kroz uski prolaz.`);
    this.ground(this.x, this.x + n + 1, this.r);
    this.arch(this.x + 1, this.x + n, this.r, 1, 6);
    this.coinRow(this.x + 1, n, this.r);
    this.x += n + 2;
    return this.go(this.x - 1, this.r);
  }
  wall() {
    this.ground(this.x, this.x + 4, this.r);
    this.arch(this.x + 1, this.x + 4, this.r);
    const o = this.obj('wall', this.x + 2, this.r - 2, 1, 2);
    this.x += 5;
    this.route.push({ x: this.x - 2.5, r: this.r, until: { solid: o.id }, hero: 'xilebo' });
    return this.go(this.x - 1.5, this.r);
  }
  /** Vrč s novčićem. Kad se razbije, ponekad iz njega ispadne i napitak. */
  pots(n = 1, dx = 2) {
    const w = n * 2 + 3;
    this.ground(this.x, this.x + w - 1, this.r);
    for (let i = 0; i < n; i++) { this.obj('pot', this.x + dx + i * 2, this.r - 1, 1, 1); this.coin(this.x + dx + i * 2, this.r - 0.9); }
    this.x += w;
    return this.go(this.x - 1.5, this.r);
  }
  vine() {
    this.ground(this.x, this.x + 3, this.r);
    this.arch(this.x, this.x + 3, this.r);
    this.obj('vine', this.x + 1, this.r - 2, 1, 2);
    this.x += 4;
    return this.go(this.x - 1.5, this.r);
  }
  // ---------- Sjever ----------
  /** Ravno tlo prekriveno ledom. */
  ice(n, opt = {}) { this.obj('led', this.x + 0.2, this.r, n - 0.4, 0.3); return this.flat(n, opt); }
  /** Sante leda: pucaju pod nogama, ali sporije od dasaka. */
  floes(n) { return this.hops('santa', n, { first: 3.3, w: 2.4, between: 3.2, last: 3.3, dr: 0.5, coin: (x) => { this.coin(x - 0.9, this.r - 0.5); this.coin(x - 0.1, this.r - 0.5); } }); }
  /** Zmaj na stalku i provalija koju se može preletjeti samo njime; usred nje diže vjetar. */
  kite(n = 15) {
    if (n < 13 || n > 18) throw new Error('Let zmajem je od 13 do 18 pločica.');
    this.ground(this.x, this.x + 5, this.r);
    const o = this.obj('zmaj', this.x + 1.2, this.r - 2, 1.4, 2);
    this.route.push({ x: o.x + 0.7, r: this.r, until: { kite: true } });
    this.x += 6;
    this.go(this.x - 1.2, this.r);
    this.obj('para', this.x + n / 2 - 2.2, this.r - 5.5, 2.8, 9, { vrsta: 'dizi' });
    // Jedan novčić na vrhu skoka, ostali u stupu vjetra kroz koji se ionako prolazi.
    this.hopCoin(this.x + 2.2, this.r);
    for (let i = 0; i < 4; i++) this.coin(this.x + n / 2 - 2 + i * 0.75, this.r - 2.4 - i * 0.75); // ukoso, kako junak i leti
    this.x += n;
    return this;
  }
  /** Sige nad hodnikom: zatresu se i padnu kad junak prolazi ispod. */
  icicles(n) {
    const w = n * 4 + 2;
    this.go(this.x + 0.5, this.r);
    this.ground(this.x, this.x + w - 1, this.r);
    this.arch(this.x, this.x + w - 1, this.r, 5, 5);
    for (let i = 0; i < n; i++) { this.obj('siga', this.x + 2 + i * 4, this.r - 5, 0.8, 1.7); this.coin(this.x + 1.9 + i * 4, this.r - 1); this.go(this.x + 3.4 + i * 4, this.r); }
    this.x += w;
    return this;
  }
  /** Prepona na stazi za dvokolice: treba je preskočiti. */
  stump() { this.ground(this.x, this.x + 5, this.r); this.ground(this.x + 3, this.x + 3, this.r - 1); this.hopCoin(this.x + 3.5, this.r); this.x += 6; return this; }

  // ---------- Grčka ----------
  /** Skok udalj: na znak bubnja daska baca preko pijeska, a tko promaši, popne se natrag i pokuša opet. */
  longJump(n = 10) {
    if (n < 9 || n > 10) throw new Error('Pijesak je širok 9 ili 10 pločica.');
    const { x, r } = this, pit = x + 5;
    this.ground(x, x + 4, r);
    this.obj('daska', x + 3, r - 0.25, 2, 0.25);
    this.ground(pit, pit + n - 1, r + 5);
    this.set(pit + 2, pit + 3, r + 3, r + 3, PLANK); this.set(pit, pit + 1, r + 1, r + 1, PLANK);
    for (const t of [0.3, 0.54, 0.78]) this.coin(x + 3.5 + 11.56 * t, r - (20.3 * t - 18.75 * t * t) - 1.1);
    this.go(x + 3.5, r);
    this.x = pit + n;
    this.ground(this.x, this.x + 3, r);
    this.x += 4;
    return this.go(this.x - 2.5, r);
  }
  /** Bacanje diska: vrata se otvore kad su pogođene sve mete. Meta je [pomak, visina, njihanje]. */
  discus(targets = [[8, 0.8]]) {
    const key = this.key(), { x, r } = this, w = Math.max(...targets.map((t) => t[0])) + 3;
    this.ground(x, x + w - 1, r);
    this.obj('disk', x + 1.5, r - 1.3, 0.9, 1.3);
    const list = targets.map(([dx, high, dy]) => this.obj('meta', x + dx, r - high - 0.65, 0.8, 1.3, { key, ...(dy ? { dy, pomak: +((x * 0.13) % 1).toFixed(2) } : {}) }));
    this.coinRow(x + 4, 2, r);
    for (const o of list) { this.route.push({ x: x + 2, r, until: { disk: true } }); this.route.push({ x: x + 4, r, until: { meta: o.id } }); }
    this.x += w;
    return this.gate(key);
  }
  /** Bazen: pregrade su [pomak, 'd' (raste s dna) ili 'g' (visi odozgo)], a meduze plutaju gore-dolje. */
  pool(n, bars = [], jellies = []) {
    const { x, r } = this, end = x + n - 1;
    this.go(x - 1, r);
    this.ground(x, end, r + 6);
    this.obj('bazen', x, r + 0.4, n, 5.6);
    for (const [dx, from] of bars) {
      if (from === 'd') this.ground(x + dx, x + dx, r + 3); else this.set(x + dx, x + dx, r - 4, r + 2, GROUND);
      const y = r + (from === 'd' ? 1.7 : 4.4);
      this.coin(x + dx - 0.05, y - 0.5);
      this.route.push({ x: x + dx + 0.5, r: y, until: { swim: [x + dx + 0.5, y] } });
    }
    for (const dx of jellies) this.obj('meduza', x + dx, r + 2.6, 0.9, 1, { dy: 1.3, pomak: +((dx * 0.37) % 1).toFixed(2) });
    for (let i = 2; i < n - 1; i += 2) if (!bars.some(([dx]) => Math.abs(dx - i) < 2)) this.coin(x + i, r + 2 + Math.sin(i * 0.9) * 1.2);
    this.x += n;
    this.route.push({ x: this.x - 1.2, r: r + 1.2, until: { swim: [this.x - 1.2, r + 1.2] } });
    this.ground(this.x, this.x + 2, r);
    this.x += 3;
    return this.go(this.x - 1.5, r);
  }

  // ---------- obrana Britanije ----------
  /** Lopta na početku sljedećeg dijela puta. */
  ball(dx = 1) { this.obj('lopta', this.x + dx, this.r - 0.7, 0.7, 0.7); return this; }
  /** Naprava koja se pokrene udarcem: balvani ili katapult s kupusom. */
  device(vrsta, smjer = 1) { this.ground(this.x, this.x + 2, this.r); this.obj('naprava', this.x + 1, this.r - 1.5, 1.1, 1.5, { vrsta, smjer }); this.x += 3; return this; }
  mud(n, opt = {}) { this.obj('blato', this.x + 0.2, this.r, n - 0.4, 0.3); return this.flat(n, opt); }
  /** Loptom pogodi mete da se otvore vrata. Meta je [pomak, visina]. */
  goals(targets = [[8, 0.8]]) {
    const key = this.key(), { x, r } = this, w = Math.max(...targets.map((t) => t[0])) + 3;
    this.ground(x, x + w - 1, r);
    this.ball(2.2);
    const list = targets.map(([dx, high]) => this.obj('meta', x + dx, r - high - 0.65, 0.8, 1.3, { key }));
    this.coinRow(x + 4, 2, r);
    for (const o of list) this.route.push({ x: x + 2, r, until: { meta: o.id } });
    this.x += w;
    return this.gate(key);
  }
  /** Pokretni most: lopta u metu ga spusti preko vode. */
  bridge(n = 9) {
    const key = this.key(), { x, r } = this;
    this.ground(x, x + 9, r);
    this.ball(1.7);
    const o = this.obj('meta', x + 7.6, r - 1.45, 0.8, 1.3, { key });
    this.route.push({ x: x + 2, r, until: { meta: o.id } });
    this.x += 10;
    this.platform('most', this.x, r, n, { nacin: 'poluga', key });
    this.coinRow(this.x + 2, n - 4, r);
    this.x += n;
    return this;
  }

  // ---------- Daleki istok ----------
  /** Bambus iz provalije: uhvati se, savij ga držeći smjer i skoči. */
  bamboo(n = 1) {
    if (n < 1 || n > 2) throw new Error(`${this.meta.id}: najviše dva bambusa zaredom.`);
    this.go(this.x - 1, this.r);
    for (let i = 0; i < n; i++) {
      const cx = this.x + 3.6 + i * 6.6, o = this.obj('bambus', cx - 0.15, this.r - 3.3, 0.3, 5.6);
      this.coin(cx + 2.4, this.r - 2.6); this.coin(cx + 4.2, this.r - 2.6);
      this.route.push({ x: cx, r: this.r - 2, until: { stalk: o.id } });
    }
    this.x += 9 + (n - 1) * 7;
    return this;
  }
  /** Veliki bubanj: tko drži skok, svaki put odskoči više, a treći odskok stigne do police. */
  taiko(h = 5) {
    if (h > 5) throw new Error('Treći odskok nosi oba junaka najviše 5 redova.');
    this.go(this.x - 1, this.r);
    this.ground(this.x, this.x + 5, this.r);
    this.platform('taiko', this.x + 1.9, this.r - 0.95, 2.6);
    for (let i = 0; i < 3; i++) this.coin(this.x + 2.7, this.r - 2.8 - i);
    this.x += 6; this.r -= h;
    return this.go(this.x + 0.8, this.r);
  }
  /** Krov pagode: lijeva strana vuče natrag, desna naprijed. */
  roof() {
    this.go(this.x - 1, this.r);
    for (const [dx, w, up, smjer] of [[0, 4, 1, -1], [4, 3, 2, -1], [7, 3, 2, 1], [10, 4, 1, 1]]) {
      this.ground(this.x + dx, this.x + dx + w - 1, this.r - up);
      this.obj('kosina', this.x + dx, this.r - up, w, 0.4, { smjer });
    }
    this.coinRow(this.x + 5, 4, this.r - 2);
    this.x += 14;
    return this.go(this.x - 2, this.r - 1);
  }
  /** Lebdeći lampioni: pod težinom polako tonu. */
  lanterns(n) { return this.hops('lampion', n, { first: 3.3, w: 2.3, between: 3.2, last: 3.3, dr: 0, coin: (x) => { this.coin(x - 0.9, this.r - 1); this.coin(x - 0.1, this.r - 1); } }); }
  /** Raketa za vatromet: stani na nju i odveze te uvis. */
  rocket(h = 7) {
    this.ground(this.x, this.x + 3, this.r + 1);
    const o = this.platform('voznja', this.x + 0.6, this.r, 2.6, { dy: -h, brzina: 210, izgled: 'raketa' });
    this.ride(o);
    for (let i = 2; i < h; i += 2) this.coin(this.x + 1.4, this.r - i - 1);
    this.x += 4; this.r -= h;
    return this.go(this.x + 0.8, this.r);
  }

  // ---------- noćni Egipat ----------
  /** Dvorana s bakljama: vrata se otvore kad gore sve. Jedna je na visokoj polici, za Xiretsu. */
  torches(n = 2, enemies = []) {
    const key = this.key(), w = n * 4 + 3, high = n > 1 ? n - 1 : -1;
    this.ground(this.x, this.x + w - 1, this.r);
    for (const [kind, dx, range = 2] of enemies) this.enemy(kind, this.x + dx, this.r, range);
    this.runs.push([this.x, w, this.r]);
    for (let i = 0; i < n; i++) {
      const x = this.x + 2 + i * 4, r = i === high ? this.r - 4 : this.r;
      if (i === high) this.set(x - 1, x + 1, r, r, PLANK);
      const o = this.obj('baklja', x, r - 1.6, 1, 1.6, { key });
      this.route.push({ x: x + 0.5, r, until: { torch: o.id }, ...(i === high ? { hero: 'xiretsa' } : {}) });
    }
    this.x += w;
    return this.gate(key);
  }
  /** Baklja uz put, bez vrata: samo da se vidi. */
  torch(lit = 0) {
    const at = (x) => this.cells.get(this.r * 4096 + x) === GROUND && !this.cells.get((this.r - 1) * 4096 + x);
    // Iza provalije nema tla pod nogama: baklja tada stoji na početku sljedećeg dijela.
    this.obj('baklja', at(this.x - 2) ? this.x - 2 : this.x + 0.6, this.r - 1.6, 1, 1.6, { gori: lit });
    return this;
  }
  /** Šiljci iz poda: izlaze u ritmu, a mogu se i preskočiti. */
  spikes(n) { return this.vents(n, 'siljci'); }
  /** Kip na kraju hodnika puca niske strelice; treba ih preskakati. */
  darts(n = 11) {
    this.go(this.x + 0.6, this.r);
    this.ground(this.x, this.x + n + 1, this.r);
    this.obj('strijelac', this.x + n, this.r - 1, 1, 0.9, { smjer: -1, pomak: +((this.x * 0.17) % 1).toFixed(2) });
    this.coinRow(this.x + 2, n - 4, this.r - 1);
    this.x += n + 2;
    return this.go(this.x - 0.6, this.r);
  }
  /**
   * Svjetlo i zrcala: svako zrcalo stoji krivo i treba ga udariti. Zraka ide
   * udesno, gore pa udesno, a s tri zrcala još i natrag dolje do kristala.
   */
  mirrors(n = 2) {
    const key = this.key(), { x, r } = this, w = n === 3 ? 15 : 14;
    this.ground(x, x + w - 1, r);
    this.obj('izvor', x + 1, r - 1, 1, 1);
    const add = (mx, my, cilj) => { const o = this.obj('zrcalo', mx, my, 1, 1, { cilj }); return o.id; };
    const a = add(x + 5, r - 1, '/'), b = add(x + 5, r - 5, '/');
    this.set(x + 3, x + 3, r - 3, r - 3, PLANK); this.set(x + 7, x + 7, r - 3, r - 3, PLANK);
    this.coin(x + 3, r - 4); this.coin(x + 7, r - 4);
    this.route.push({ x: x + 4.4, r, until: { mirror: a } });
    this.route.push({ x: x + 4.4, r: r - 3, until: { mirror: b }, hero: 'xiretsa' });
    if (n === 3) {
      const c = add(x + 11, r - 5, '\\');
      this.set(x + 9, x + 9, r - 3, r - 3, PLANK); this.set(x + 13, x + 13, r - 3, r - 3, PLANK);
      this.route.push({ x: x + 10.4, r: r - 3, until: { mirror: c }, hero: 'xiretsa' });
      this.obj('kristal', x + 11, r - 1, 1, 1, { key });
    } else this.obj('kristal', x + 11, r - 5, 1, 1, { key });
    this.x += w;
    return this.gate(key);
  }
  /** Obrana gradilišta: neprijatelji u valovima jure na skelu u sredini. */
  defend(n, enemies, device) {
    const key = this.key();
    const a = this.obj('arena', this.x, this.r - 6, n, 6, { key });
    this.ground(this.x, this.x + n - 1, this.r);
    if (device) this.obj('naprava', this.x + 3, this.r - 1.5, 1.1, 1.5, { vrsta: device, smjer: 1 });
    this.obj('gradnja', this.x + 6, this.r - 2.4, 2.4, 2.4, { key });
    for (const [kind, dx, val = 1] of enemies) this.enemy(kind, this.x + dx, this.r, 9, { val, juri: 1 });
    this.x += n;
    this.route.push({ x: this.x - n / 2, r: this.r, until: { arena: a.id }, arena: [this.x - n, this.x] });
    return this.gate(key);
  }

  // ---------- Amerika ----------
  /** Lijane (ili brodska užad) iznad provalije: uhvati se, zanjiši i odskoči. */
  lianas(n = 1) {
    if (n < 1 || n > 2 || this.carry) throw new Error(`${this.meta.id}: najviše dvije lijane zaredom, i nikad s bačvom.`);
    this.go(this.x - 1, this.r);
    for (let i = 0; i < n; i++) {
      const cx = this.x + 4.6 + i * 9;
      const o = this.obj('lijana', cx - 0.1, this.r - 7, 0.2, 5.4, { pomak: i * 0.5 });
      this.coin(cx - 0.5, this.r - 2); this.coin(cx - 2.2, this.r - 2.4); this.coin(cx + 1.2, this.r - 2.4);
      this.route.push({ x: cx, r: this.r, until: { hang: o.id } });
    }
    this.x += 9 + (n - 1) * 9;
    return this;
  }
  /** Struja nosi trupce nizvodno (dir 1) ili prema junaku (dir -1). U rijeci su najviše dva odjednom. */
  logs(w = 14, dir = 1, speed = 105) {
    this.go(this.x - 1, this.r);
    const len = w - 3.6, ids = [0, 0.5].map((pomak) => this.platform('trupac', dir > 0 ? this.x + 0.6 : this.x + 0.6 + len, this.r + 1.2, 2.4, { dx: dir * len, brzina: speed, pomak }).id);
    this.coinRow(this.x + 3, w - 7, this.r + 1.2);
    this.route.push({ x: this.x + 2, r: this.r + 1.2, until: { onAny: ids } });
    this.x += w;
    return this;
  }

  // ---------- Britanija ----------
  /** Bačva: odavde je treba nositi do cilja. */
  barrel() {
    this.ground(this.x, this.x + 3, this.r);
    this.obj('bacva', this.x + 1.5, this.r - 1, 1, 1);
    this.x += 4;
    this.carry = true;
    return this.go(this.x - 1.5, this.r);
  }
  /**
   * Zadatak za Xiretsu: bačva ostane pred vratima, a on kroz uski prolaz iznad
   * njih dođe do ključa s druge strane.
   */
  errand() {
    const key = this.key(), { x, r } = this;
    this.ground(x, x + 11, r);
    this.set(x + 3, x + 7, r - 8, r - 5, GROUND);
    this.set(x + 3, x + 7, r - 4, r - 4, CAVE, this.back);
    this.set(x + 2, x + 7, r - 3, r - 3, GROUND);
    this.set(x + 3, x + 7, r - 2, r - 1, CAVE, this.back);
    this.obj('gate', x + 5, r - 2, 1, 2, { key });
    const k = this.obj('kljuc', x + 9.2, r - 1, 0.6, 0.8, { key });
    this.go(x + 0.5, r);
    this.route.push({ x: x + 2.5, r: r - 3, hero: 'xiretsa' });
    this.route.push({ x: k.x + 0.3, r, take: k.id, hero: 'xiretsa' });
    this.coinRow(x + 4, 3, r - 3);
    this.x += 12;
    return this.go(this.x - 1.5, r);
  }

  // ---------- rimske kušnje ----------
  /** Mozaik: ploče treba dotaknuti redom koji piše na zidu iznad njih. */
  mosaic(order, signs = [...order].sort()) {
    const key = this.key(), w = signs.length * 3 + 4;
    this.ground(this.x, this.x + w - 1, this.r);
    const tiles = signs.map((znak, i) => this.obj('ploca', this.x + 3 + i * 3, this.r - 0.25, 1.5, 0.25, { znak, key }));
    this.obj('mozaik', this.x + w / 2 - order.length * 0.8, this.r - 6.2, order.length * 1.6, 1.6, { niz: order.join(), key });
    this.x += w;
    for (const n of order) { const t = tiles[signs.indexOf(n)]; this.route.push({ x: t.x + 0.75, r: this.r, until: { lit: t.id } }); }
    return this.gate(key);
  }
  /** Tor: vrata se otvore kad su sve guske uhvaćene. */
  pen(n, geese, enemies = []) {
    const key = this.key();
    this.ground(this.x, this.x + n - 1, this.r);
    const o = this.obj('tor', this.x, this.r - 5, n, 5, { key });
    for (const dx of geese) this.obj('guska', this.x + dx, this.r - 1, 1, 1, { key });
    for (const [kind, dx, range = 2] of enemies) this.enemy(kind, this.x + dx, this.r, range);
    this.runs.push([this.x + 1, n - 2, this.r]);
    this.x += n;
    this.route.push({ x: this.x - n / 2, r: this.r, until: { pen: o.id } });
    return this.gate(key);
  }
  /** Bijela para diže na visoku policu. */
  steamLift(h) {
    this.ground(this.x, this.x + 5, this.r);
    this.obj('para', this.x + 2.4, this.r - h - 1.3, 2.6, h + 1.3, { vrsta: 'dizi' });
    for (let i = 2; i < h; i += 2) this.coin(this.x + 3.2, this.r - i - 1);
    this.x += 6; this.r -= h;
    return this.go(this.x + 0.6, this.r);
  }
  /** Vrela para iz poda, ili svjetlo straže: treba pričekati pa proći. */
  vents(n, kind = 'peci') {
    const small = kind !== 'straza', w = small ? 1.4 : 3, step = small ? 4 : 6, high = { peci: 3.4, siljci: 0.8 }[kind] ?? 5;
    this.go(this.x + 0.5, this.r);
    this.ground(this.x, this.x + n * step + 1, this.r);
    for (let i = 0; i < n; i++) {
      this.obj('para', this.x + 2 + i * step, this.r - high, w, high, { vrsta: kind, pomak: ((i * 0.45 + this.x * 0.13) % 1).toFixed(2) * 1 });
      this.coin(this.x + 2 + i * step + w / 2 - 0.5, this.r - 1);
      this.go(this.x + 1.2 + (i + 1) * step, this.r);
    }
    this.x += n * step + 2;
    return this;
  }
  /** Zeravnik vrati plamen svjetiljke, a zidić iza njega zaklanja od vjetra. */
  brazier() {
    this.ground(this.x, this.x + 3, this.r);
    this.obj('zeravnik', this.x + 1, this.r - 2, 2, 2);
    this.x += 4;
    return this.go(this.x - 2, this.r);
  }
  shelter() {
    this.go(this.x + 2.5, this.r, { rest: true });
    this.ground(this.x, this.x + 7, this.r);
    this.ground(this.x + 4, this.x + 5, this.r - 2);
    this.coin(this.x + 4, this.r - 3); this.coin(this.x + 5, this.r - 3);
    this.x += 8;
    return this.go(this.x - 1, this.r);
  }
  /**
   * Skladište na dva kata: ključ je na gornjem, iza napuklog zida ili uskog
   * prolaza, a vrata su na kraju donjeg.
   */
  vault(w = 24, { block = 'zid', up = [], down = [] } = {}) {
    const key = this.key(), { x, r } = this, right = x + w - 1;
    this.ground(x, right, r);
    this.set(x, right, r - 13, r - 10, GROUND);
    this.set(x, right, r - 9, r - 1, CAVE, this.back);
    this.set(right, right, r - 9, r - 3, GROUND);
    this.set(x + 6, right - 4, r - 5, r - 5, GROUND);
    this.set(x + 2, x + 3, r - 3, r - 3, PLANK);
    for (const [kind, dx, range = 2] of up) this.enemy(kind, x + dx, r - 5, range);
    for (const [kind, dx, range = 2] of down) this.enemy(kind, x + dx, r, range);
    this.runs.push([x + 7, w - 13, r]);
    this.go(x + 3, r - 3);
    this.go(x + 7, r - 5);
    if (block === 'zid') {
      const o = this.obj('wall', x + 12, r - 7, 1, 2);
      this.set(x + 11, x + 13, r - 9, r - 8, GROUND);
      this.route.push({ x: x + 11, r: r - 5, until: { solid: o.id }, hero: 'xilebo' });
    } else {
      this.set(x + 11, x + 13, r - 9, r - 7, GROUND);
      this.coinRow(x + 11, 3, r - 5);
    }
    const k = this.obj('kljuc', right - 5.3, r - 6, 0.6, 0.8, { key });
    this.coin(right - 7, r - 6); this.coin(right - 8, r - 6);
    this.route.push({ x: k.x + 0.3, r: r - 5, take: k.id });
    this.x += w;
    this.go(right - 1, r);
    this.ground(this.x, this.x + 3, r);
    this.arch(this.x, this.x + 3, r, 2, 9);
    this.obj('gate', this.x + 1, r - 2, 1, 2, { key });
    this.x += 4;
    return this.go(this.x - 1.5, r);
  }
  /** Okno: police naizmjence lijevo i desno; pad samo vraća na dno okna. */
  shaft(h) {
    this.ground(this.x, this.x + 7, this.r);
    const x = this.x;
    for (let i = 1, y = 3; y < h; i++, y += 3) {
      const px = i % 2 ? x + 4 : x + 1;
      this.set(px, px + 1, this.r - y, this.r - y, PLANK);
      this.coin(px + (i % 2 ? 0 : 1), this.r - y - 1);
      this.go(px + 0.5, this.r - y);
    }
    this.x += 8; this.r -= h;
    return this.go(this.x + 0.6, this.r);
  }
  /** Zvona iznad provalije: čvrsta su samo u svojem taktu. */
  bells(n) {
    const first = this.x, from = this.objects.length;
    this.go(first - 1, this.r);
    this.hops('zvono', n, { first: 3, w: 2.4, between: 2.6, last: 3, dr: 0, coin: (x) => this.coin(x - 0.5, this.r - 1) });
    this.objects.slice(from).filter((o) => o.type === 'platform').forEach((o, i) => { o.props = { vrsta: 'zvono', takt: i % 2 }; this.route.push({ x: +(o.x + 1.2).toFixed(2), r: this.r, until: { on: o.id } }); });
    return this;
  }
  /** Skela koja krene pod junakom i vozi do kraja; stupove treba preskočiti i dočekati se na njoj. */
  cart(n, pillars = []) { return this.voyage(n, pillars, { w: 3, dr: 0, speed: 165 }); }
  /** Isto, ali splav na vodi; stupovi mosta vire do visine obale. */
  raft(n, pillars = []) { return this.voyage(n, pillars, { w: 2.6, dr: 1.2, speed: 150, izgled: 'splav' }); }
  voyage(n, pillars, { w, dr, speed, izgled }) {
    const carry = this.carry ? { nosi: true } : {}, y = this.r + dr;
    const o = this.platform('voznja', this.x + 0.3, y, w, { dx: +(n - w - 0.7).toFixed(2), brzina: speed, izgled });
    this.ride(o);
    for (const dx of pillars) {
      this.ground(this.x + dx, this.x + dx, dr ? this.r : this.r - 1);
      this.hopCoin(this.x + dx + 0.5, y);
      this.route.push({ x: this.x + dx + 3, r: y, until: { on: o.id, past: this.x + dx + 1.5 }, ...carry });
    }
    for (let i = 4; i < n - 2; i += 2) if (!pillars.some((p) => Math.abs(p - i) < 2)) this.coin(this.x + i, y - 1);
    this.x += n;
    return this;
  }
  /** Dio običnih neprijatelja zamijeni novom vrstom, ravnomjerno kroz level; prvog u svijetu junak najavi. */
  promote(from, to, count, warning) {
    // Ne uz mjesto doskoka: tko sa splavi ili skele tek stiže, mora imati kamo stati.
    const landing = this.objects.filter((o) => o.type === 'platform' && !['dizalo', 'most'].includes(o.props.vrsta)).flatMap((o) => [o.x, o.x + (o.props.dx ?? 0) + o.w]);
    const list = this.objects.filter((o) => o.type === 'enemy' && from.includes(o.props.vrsta) && !o.props.val && !landing.some((x) => Math.abs(x - o.x) < 7));
    // Najprije prva navedena vrsta, a tek ako je nema dovoljno, i ostale.
    const first = list.filter((o) => o.props.vrsta === from[0]);
    if (first.length >= count) list.splice(0, list.length, ...first);
    if (list.length < count) throw new Error(`${this.meta.id}: nema ${count} neprijatelja vrste ${from}.`);
    for (let i = 0; i < count; i++) {
      const o = list[Math.floor(((i + 0.5) * list.length) / count)];
      o.props.vrsta = to;
      if (!i && warning) this.obj('talk', o.x - 7, o.y - 1, 2, 3, { tko: warning[0], tekst: warning[1] });
    }
  }
  /** Opsadna kula: tri napukla zida jedan za drugim. */
  siege() {
    const key = this.key();
    this.ground(this.x, this.x + 9, this.r);
    this.arch(this.x + 1, this.x + 9, this.r, 2, 6);
    this.obj('kula', this.x + 1, this.r - 9, 9, 9, { key });
    for (const dx of [2, 5, 8]) {
      const o = this.obj('wall', this.x + dx, this.r - 2, 1, 2, { key });
      this.route.push({ x: this.x + dx + 0.5, r: this.r, until: { solid: o.id }, hero: 'xilebo' });
    }
    this.x += 10;
    return this.gate(key);
  }

  gate(key) {
    this.ground(this.x, this.x + 3, this.r);
    this.arch(this.x, this.x + 3, this.r);
    this.obj('gate', this.x + 1, this.r - 2, 1, 2, { key });
    this.x += 4;
    return this.go(this.x - 1.5, this.r);
  }
  lever() {
    const key = this.key();
    this.ground(this.x, this.x + 5, this.r);
    const o = this.obj('lever', this.x + 2, this.r - 0.6, 1, 0.6, { key });
    this.x += 6;
    this.route.push({ x: this.x - 3, r: this.r, until: { solid: o.id }, hero: 'xilebo' });
    return this.gate(key);
  }
  /** Kamen treba dogurati na postolje da se otvore vrata. */
  plate(dist = 5) {
    const key = this.key(), n = dist + 8;
    this.ground(this.x, this.x + n - 1, this.r);
    const block = this.obj('block', this.x + 2, this.r - 2, 2, 2);
    const plate = this.obj('plate', this.x + 2 + dist, this.r - 2, 2, 2, { key });
    this.x += n;
    this.route.push({ x: plate.x + 1, r: this.r, until: { plate: plate.id }, push: block.id, hero: 'xilebo' });
    return this.gate(key);
  }
  /** Kamen se gurne s ruba na postolje u podnožju. */
  plateBelow(h = 3) {
    const key = this.key();
    this.ground(this.x, this.x + 7, this.r);
    const block = this.obj('block', this.x + 2.5, this.r - 2, 2, 2);
    this.x += 8; this.r += h;
    this.ground(this.x, this.x + 5, this.r);
    const plate = this.obj('plate', this.x, this.r - 2, 2, 2, { key });
    this.route.push({ x: plate.x + 1, r: this.r - h, until: { plate: plate.id }, push: block.id, hero: 'xilebo' });
    this.x += 6;
    return this.gate(key);
  }
  /** Kamen kao stuba do police visoke 5 pločica. */
  blockStep() {
    this.ground(this.x, this.x + 8, this.r);
    const block = this.obj('block', this.x + 2, this.r - 2, 2, 2);
    this.x += 9;
    this.route.push({ x: this.x - 1, r: this.r, until: { block: block.id, atLeast: this.x - 2.6 }, push: block.id, hero: 'xilebo' });
    this.r -= 5;
    return this;
  }
  /** Trošne daske: jedna za uži, dvije za širi kanal. */
  crumbling(n) { return this.hops('trosna', n, { first: 3.4, w: 2, between: 3.2, last: 3.4, dr: 0, coin: (x) => { this.coin(x - 0.9, this.r - 1); this.coin(x - 0.1, this.r - 1); } }); }
  /** Tenda odbacuje na visoku policu. */
  awning(h = 6) {
    this.ground(this.x, this.x + 4, this.r);
    this.platform('tenda', this.x + 1.4, this.r - 0.95, 2.6);
    for (let i = 0; i < 3; i++) this.coin(this.x + 2.2, this.r - 3 - i);
    this.x += 5; this.r -= h;
    return this;
  }
  /** Niz tendi iznad provalije. */
  awnings(n) { return this.hops('tenda', n, { first: 3.3, w: 2.4, between: 3.9, last: 3.4, dr: 0.2, coin: (x) => { this.coin(x - 0.5, this.r - 2.6); this.coin(x - 0.5, this.r - 3.6); } }); }
  /** Zatvorena borba: vrata se otvore kad padnu svi neprijatelji. */
  arena(n, enemies) {
    // Između povišenja i vrata mora ostati mjesta i za Xilebu.
    for (const [, dx, , dr = 0] of enemies) if (dr) n = Math.max(n, dx + 5);
    const key = this.key();
    const a = this.obj('arena', this.x, this.r - 6, n, 6, { key });
    this.ground(this.x, this.x + n - 1, this.r);
    for (const [kind, dx, range = 4, dr = 0, val] of enemies) this.enemy(kind, this.x + dx, this.r - dr, range, val ? { val, juri: 1 } : {});
    for (const [, dx, , dr = 0] of enemies) if (dr) this.set(this.x + dx - 1, this.x + dx + 1, this.r - dr, this.r - 1, GROUND);
    this.x += n;
    this.route.push({ x: this.x - n / 2, r: this.r, until: { arena: a.id }, arena: [this.x - n, this.x] });
    return this.gate(key);
  }
  /** Bacač na povišenju. */
  tower(h = 2) {
    this.ground(this.x, this.x + 2, this.r);
    this.ground(this.x + 3, this.x + 6, this.r - h);
    this.enemy('bacac', this.x + 5, this.r - h);
    this.coinRow(this.x + 3, 3, this.r - h);
    this.x += 7;
    this.go(this.x - 2, this.r - h);
    return this;
  }
  /** Napukli pod vodi u prostoriju ispod. */
  chamber(enemies = []) {
    const r = this.r, w = 12;
    if (this.carry) throw new Error(`${this.meta.id}: bačva bi mogla ostati iznad podzemne prostorije.`);
    if (r + 5 > this.base) throw new Error(`${this.meta.id}: prostorija ispod poda bila bi ispod vode.`);
    this.ground(this.x, this.x + w - 1, r);
    this.set(this.x + 2, this.x + w - 1, r + 1, r + 4, EMPTY);
    this.set(this.x + 2, this.x + w - 1, r + 1, r + 4, CAVE, this.back);
    this.set(this.x + 3, this.x + 4, r, r, EMPTY); this.set(this.x + 3, this.x + 4, r, r, CAVE, this.back);
    const o = this.obj('floor', this.x + 3, r, 2, 1);
    this.set(this.x + 7, this.x + w - 1, r - 9, r - 1, GROUND);
    for (const [kind, dx, range] of enemies) this.enemy(kind, this.x + dx, r + 5, range);
    this.coinRow(this.x + 5, 4, r + 5);
    this.route.push({ x: this.x + 4, r, until: { solid: o.id }, hero: 'xilebo' });
    this.x += w; this.r += 5;
    return this.go(this.x - 2, this.r);
  }
  /** Napitak, krdo neprijatelja i žilavi kamen. */
  potion(enemies = 2) {
    const n = 9;
    this.ground(this.x, this.x + n + 3, this.r);
    const bottle = this.obj('potion', this.x + 1.25, this.r - 0.8, 0.5, 0.7);
    for (let i = 0; i < enemies; i++) this.enemy('legionar', this.x + 5 + i * 2, this.r, 1.5);
    this.arch(this.x + n, this.x + n + 3, this.r);
    const rock = this.obj('rock', this.x + n + 1, this.r - 2, 1, 2);
    this.route.push({ x: bottle.x + 0.3, r: this.r, until: { potion: true }, hero: 'xiretsa' });
    this.route.push({ x: this.x + n + 0.5, r: this.r, until: { solid: rock.id }, hero: 'xiretsa' });
    this.x += n + 4;
    return this.go(this.x - 1.5, this.r);
  }
  /** Silazak u stepenicama do zadanog reda; niša iza zida krije amulet. */
  descend(to = this.base, { niche = false } = {}) {
    if (niche && to - this.r < 4) throw new Error('Niša traži silazak od barem 4 reda.');
    if (niche) {
      const top = this.r;
      this.ground(this.x, this.x + 3, top);
      this.x += 4;
      this.set(this.x - 3, this.x - 1, to - 2, to - 1, EMPTY); this.set(this.x - 3, this.x - 1, to - 2, to - 1, CAVE, this.back);
      this.obj('wall', this.x - 1, to - 2, 1, 2);
      this.r = to;
      this.flat(6);
      this.amulet(this.x - 9, to, { hero: 'xilebo' });
      return this;
    }
    while (this.r < to) { this.r = Math.min(to, this.r + 3); this.flat(4); }
    return this;
  }
  /** Amulet na visokoj polici: dvostruki skok. */
  ledge() {
    this.flat(7, { free: true });
    const x = this.x - 4;
    this.set(x, x + 1, this.r - 4, this.r - 4, PLANK);
    this.amulet(x + 0.5, this.r - 4, { hero: 'xiretsa' });
    this.route.push({ side: true, back: true });
    return this;
  }
  /** Amulet previsok za skok: treba odskočiti s tende. */
  skyLedge() {
    this.flat(9, { free: true });
    this.platform('tenda', this.x - 8, this.r - 0.95, 2.6);
    this.set(this.x - 5, this.x - 3, this.r - 7, this.r - 7, PLANK);
    this.amulet(this.x - 4.2, this.r - 7, {});
    return this;
  }
  /** Arena s bossom: skele za bijeg od juriša i vrata koja se otvore nakon pobjede. */
  lair(n = 20, vrsta) {
    this.ground(this.x, this.x + n - 1, this.r);
    const o = this.obj('boss', this.x, this.r - 8, n, 8, { vrsta });
    // Kod tvrđave bi police hvatale bombe koje igrač mora vratiti.
    if (vrsta === 'varalica') for (const dx of [0.6, n - 1.6]) this.obj('disk', this.x + dx, this.r - 1.3, 0.9, 1.3);
    if (vrsta === 'dvojac') this.obj('gong', this.x + n / 2 - 0.7, this.r - 2.3, 1.4, 2.3);
    if (vrsta === 'galija') {
      this.ball(5);
      for (const [kind, dx, val] of [['bacac', n - 7, 2], ['bacac', n - 7, 3], ['skarabej', n - 9, 3]]) this.enemy(kind, this.x + dx, this.r, 9, { val });
    }
    if (vrsta === 'galija') for (const dx of [2, 8]) this.set(this.x + dx, this.x + dx + 1, this.r - 3, this.r - 3, PLANK);
    else if (vrsta !== 'tvrdjava') for (const [dx, dr, w] of [[3, 2, 2], [5, 4, 3], [n - 5, 2, 2], [n - 8, 4, 3]]) this.set(this.x + dx, this.x + dx + w - 1, this.r - dr, this.r - dr, PLANK);
    this.x += n;
    void o;
    return this.gate('boss');
  }
  finish() {
    this.flat(12, { free: true });
    this.route.pop(); // zadnja točka je iza cilja
    this.obj('goal', this.x - 6, this.r - 2, 2, 2);
    this.route.push({ x: this.x - 5, r: this.r, until: { won: true } });
    return this;
  }

  // ---------- zapis ----------
  /**
   * Dopuni novčiće do točno 100: na svakom ravnom dijelu jedan zbijeni niz u
   * sredini, a kad ga ima previše, iznad njega kraći red. Sve stoji nad tlom.
   */
  fillCoins(total = 100) {
    if (this.coins > total) throw new Error(`${this.meta.id}: previše novčića (${this.coins}).`);
    const taken = (x, r) => this.objects.some((o) => ['sign', 'wall', 'lever', 'coin', 'block', 'plate', 'checkpoint', 'pot', 'potion', 'amulet'].includes(o.type) && o.x < x + 1 && o.x + o.w > x && Math.abs(o.y + o.h - r) < 1.4);
    const runs = this.runs.map(([x, n, r]) => {
      const free = Array.from({ length: Math.max(0, n - 2) }, (_, i) => x + 1 + i).filter((c) => !taken(c, r));
      const middle = x + (n - 1) / 2;
      free.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || a - b);
      return { r, spots: [...free.map((c) => [c, 0]), ...free.slice(0, Math.max(0, free.length - 2)).map((c) => [c, 1])], used: 0, size: free.length };
    }).filter((q) => q.size);
    const need = total - this.coins, room = runs.reduce((n, q) => n + q.spots.length, 0);
    if (room < need) throw new Error(`${this.meta.id}: nema mjesta za ${need} novčića (slobodno ${room}).`);
    for (let i = 0; i < need; i++) {
      const q = runs.filter((o) => o.used < o.spots.length).sort((a, b) => a.used / a.size - b.used / b.size)[0];
      const [x, row] = q.spots[q.used++];
      this.coin(x, q.r - 1 - row);
    }
  }
  /** Novčići i amuleti dobiju stalne brojeve po redu, da spremljeni napredak preživi preinake levela. */
  number() {
    const order = (type, from) => this.objects.filter((o) => o.type === type).sort((a, b) => a.x - b.x || a.y - b.y).forEach((o, i) => {
      for (const t of this.route) if (t.take === o.id) t.take = -(from + i);
      o.id = from + i;
    });
    order('coin', 1001); order('amulet', 1201);
    for (const t of this.route) if (t.take < 0) t.take = -t.take;
  }
  toTiled({ coins = 100, amulets = 3 } = {}) {
    this.fillCoins(coins);
    this.number();
    if (this.amulets !== amulets) throw new Error(`${this.meta.id}: ${this.amulets} amuleta umjesto ${amulets}.`);
    const W = this.x, grid = (map) => Array.from({ length: W * this.rows }, (_, i) => map.get(Math.floor(i / W) * 4096 + (i % W)) ?? 0);
    const prop = (name, value) => ({ name, type: typeof value === 'string' ? 'string' : 'float', value });
    const layer = (id, name, data) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: this.rows, opacity: 1, visible: true, data });
    const { naziv, tema, vjetar, nagrada, tezina, svijet, pravilo, magla, ljuljanje, mrak, cisto } = this.meta;
    return {
      type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down', infinite: false, compressionlevel: -1,
      width: W, height: this.rows, tilewidth: T, tileheight: T, nextlayerid: 4, nextobjectid: 1300,
      properties: Object.entries({ naziv, tema, vjetar, nagrada, tezina, svijet, pravilo, magla, ljuljanje, mrak, cisto }).filter(([, v]) => v !== undefined).map(([k, v]) => prop(k, v)),
      tilesets: [{ firstgid: 1, name: 'plocice', image: '../assets/plocice.png', imagewidth: 256, imageheight: 64, tilewidth: 64, tileheight: 64, tilecount: 4, columns: 4, margin: 0, spacing: 0 }],
      layers: [layer(1, 'pozadina', grid(this.back)), layer(2, 'teren', grid(this.cells)), {
        id: 3, name: 'objekti', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true,
        objects: this.objects.map((o) => ({ id: o.id, name: '', type: o.type, x: +(o.x * T).toFixed(2), y: +(o.y * T).toFixed(2), width: +(o.w * T).toFixed(2), height: +(o.h * T).toFixed(2), rotation: 0, visible: true, properties: Object.entries(o.props).filter(([, v]) => v !== undefined).map(([k, v]) => prop(k, v)) })),
      }],
    };
  }
}
