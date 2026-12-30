/**
 * Sve vrijednosti koje utječu na osjećaj igre nalaze se ovdje.
 * Jedinice: pikseli i sekunde. Jedna pločica = 64 px.
 */
export const TILE = 64;
/** Jedan nacrtani piksel svijeta pokriva 2,7 × 2,7 jedinica. */
export const PIXEL = 2.7;
/** Točno pola piksela svijeta: mreže se poklapaju, a crtani likovi ostaju oštri. */
export const HERO_PIXEL = PIXEL / 2;

export type HeroId = 'xiretsa' | 'xilebo';

export interface HeroStats {
  name: string;
  /** Tijelo za sudare (crtež smije biti malo veći). */
  width: number;
  height: number;
  maxSpeed: number;
  accel: number;
  /** Usporavanje kad igrač pusti tipku. */
  friction: number;
  airAccel: number;
  jumpSpeed: number;
  /** Broj dodatnih skokova u zraku. */
  airJumps: number;
  airJumpSpeed: number;
}

export const HEROES: Record<HeroId, HeroStats> = {
  xiretsa: {
    name: 'Xiretsa', width: 40, // Crtež je visok 63. Tijelo ostaje malo više od pločice (64), inače bi kroz tunele prošao i bez klizanja.
    height: 66,
    maxSpeed: 340, accel: 2600, friction: 3000, airAccel: 2000,
    jumpSpeed: 880, airJumps: 1, airJumpSpeed: 800,
  },
  xilebo: {
    name: 'Xilebo', width: 76, height: 100,
    maxSpeed: 270, accel: 1700, friction: 2200, airAccel: 1300,
    jumpSpeed: 832, airJumps: 0, airJumpSpeed: 0, // skok oko 6,5 % niži nego prije
  },
};

export const PHYSICS = {
  step: 1 / 120,
  gravity: 2400,
  maxFall: 1100,
  /** Kad igrač rano pusti skok, brzina uvis množi se ovime. */
  jumpCut: 0.45,
  coyoteTime: 0.1,
  jumpBuffer: 0.13,
};

export const SLIDE = { height: 48, speed: 520, time: 0.42, crawlSpeed: 190 };
export const CHARGE = { speed: 520, time: 0.34, cooldown: 0.25 };
export const POUND = { hang: 0.13, speed: 1250, recover: 0.22, leverReach: 80 };
export const PUSH = { speed: 130 };
/** Xilebo ne nosi mač: udara šakama, malo kraćeg dosega. */
export const FIST = { reach: 54 };
export const SWORD = { time: 0.26, cooldown: 0.06, reach: 62, buffer: 0.15 };

export const HEALTH = {
  /** Neranjivost nakon udarca, u sekundama. */
  safeTime: 1.3,
  /** Koliko junak nakon udarca ne sluša tipke. */
  stunTime: 0.26,
  knockX: 300, knockY: 420,
};
/** Čarobni napitak: samo za Xiretsu. */
export const POTION = { time: 12, damage: 2, speed: 1.25, returnsAfter: 4 };
/**
 * Napitak iz vrča. Obično je rijedak, a kad je pred junakom više neprijatelja,
 * puno je vjerojatniji. Nakon `luckless` praznih vrčeva sljedeći ga sigurno ima.
 */
export const POT = { chance: 0.2, chanceBeforeFight: 0.75, crowd: 3, lookAhead: 16, luckless: 4 };
/**
 * Snaga neprijatelja je jedna krivulja kroz cijelu igru: `t` ide od 0 (prvi level
 * svijeta) do 1 (boss), a prvi level svakog svijeta uvijek je teži od zadnjeg u
 * prethodnom. Raste brže na početku, da se razlika osjeti već u prvim svjetovima.
 * Najava nikad ne padne ispod vremena potrebnog za reakciju.
 */
export const strength = (t: number, world = 1) => Math.sqrt((world - 1 + 0.9 * t) / 8.9);
export const hardness = (t: number, world = 1) => {
  const k = strength(t, world), p = world > 1 ? 0.45 + 0.55 * t : t; // platforme i zamke rastu unutar svijeta
  return { windup: 1.2 - 0.46 * k, cooldown: 1 - 0.68 * k, speed: 0.94 + 0.88 * k, platform: 0.9 + 0.2 * p, crumble: 1.15 - 0.47 * p, croc: 1.05 - 0.38 * p };
};
export type Hardness = ReturnType<typeof hardness>;
/**
 * Izdržljivost u bodovima štete (goli mač nanosi 2). Osnova raste +2 po svijetu i još
 * +1 u drugoj polovici svijeta, a sve zajedno je za četvrtinu više nego u prvoj verziji.
 * Najslabiji jačaju svaki drugi svijet, tako da ih redovito kupljen mač obara odjednom.
 */
export const toughness = (hp: number, world: number, t = 0) => (hp > 1 ? Math.round((hp + (world - 1) * 2 + (t >= 0.5 ? 1 : 0)) * 2.5) : (hp + Math.floor((world - 1) / 2)) * 2);
/**
 * Agresivnost: neprijatelj primijeti junaka iz veće daljine nego što napada i krene mu
 * ususret. Tko mu priđe s leđa, ima kratko vrijeme prije nego što se okrene; štitonoša je sporiji.
 */
export const AGGRO = { sight: 1.7, turn: 0.45, turnShield: 0.9, leash: 4, pace: 1.3, near: 26, ranged: 0.55 };
export const STOMP = { bounce: 620, highBounce: 860 };
/** Šteta posebnih moći dodaje se šteti mača odnosno šaka. */
export const POWER = { charge: 2, pound: 4, poundReach: 115 };

export type EnemyKind = 'legionar' | 'stitonosa' | 'bacac' | 'skarabej' | 'gladijator' | 'grmalj' | 'gusar' | 'mumija' | 'katapult' | 'viking' | 'hrvac' | 'trubac' | 'sjenka';
export interface EnemyStats {
  width: number; height: number; hp: number; shield: boolean;
  /** 0 = stoji na mjestu. */
  speed: number;
  /** Koliko daleko vidi junaka, vodoravno i okomito. */
  sight: number; sightY: number;
  /** Najava, napad, odmor i stanka do sljedećeg napada, u sekundama. */
  windup: number; strike: number; rest: number; cooldown: number;
  lunge: number;
}
export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  legionar: { width: 46, height: 84, hp: 2, shield: false, speed: 70, sight: 190, sightY: 80, windup: 0.5, strike: 0.26, rest: 0.6, cooldown: 0.7, lunge: 330 },
  stitonosa: { width: 50, height: 88, hp: 3, shield: true, speed: 45, sight: 150, sightY: 80, windup: 0.65, strike: 0.28, rest: 0.8, cooldown: 0.9, lunge: 260 },
  skarabej: { width: 46, height: 34, hp: 1, shield: false, speed: 125, sight: 0, sightY: 0, windup: 0, strike: 0, rest: 0, cooldown: 0, lunge: 0 },
  bacac: { width: 44, height: 82, hp: 1, shield: false, speed: 0, sight: 540, sightY: 230, windup: 0.6, strike: 0.2, rest: 0.4, cooldown: 1.4, lunge: 0 },
  // Od Rima: skoči na junaka u luku. Pod njim se može proklizati.
  gladijator: { width: 48, height: 86, hp: 3, shield: false, speed: 80, sight: 330, sightY: 130, windup: 0.6, strike: 1.2, rest: 0.7, cooldown: 1, lunge: 420 },
  // Od Britanije: udarcem o tlo pošalje val na obje strane, a tijekom zamaha ga ništa ne prekida.
  grmalj: { width: 74, height: 114, hp: 5, shield: false, speed: 40, sight: 230, sightY: 90, windup: 0.95, strike: 0.35, rest: 1.1, cooldown: 1.1, lunge: 0 },
  // Od Amerike: baca bombe u luku. Bomba se udarcem može vratiti.
  gusar: { width: 50, height: 90, hp: 3, shield: false, speed: 55, sight: 430, sightY: 220, windup: 0.65, strike: 0.25, rest: 0.6, cooldown: 1.9, lunge: 0 },
  // Od noćnog Egipta: kad padne, jednom ustane iz hrpe zavoja. Hrpu treba udariti prije toga.
  mumija: { width: 48, height: 88, hp: 4, shield: false, speed: 58, sight: 175, sightY: 80, windup: 0.6, strike: 0.32, rest: 0.75, cooldown: 0.8, lunge: 270 },
  // Stoji na mjestu i baca bombe jako daleko.
  katapult: { width: 96, height: 92, hp: 7, shield: false, speed: 0, sight: 760, sightY: 420, windup: 0.9, strike: 0.3, rest: 0.8, cooldown: 1.7, lunge: 0 },
  // Od Sjevera: baci sjekiru koja se vrati, pa pogađa u oba smjera.
  viking: { width: 54, height: 92, hp: 4, shield: false, speed: 60, sight: 400, sightY: 90, windup: 0.6, strike: 1.5, rest: 0.4, cooldown: 1.1, lunge: 0 },
  // Od Grčke: skupi se u loptu i kotrlja, a od zida se odbije. Mač ga tada ne može; kad stane, vrti mu se.
  hrvac: { width: 58, height: 86, hp: 5, shield: false, speed: 65, sight: 360, sightY: 80, windup: 0.65, strike: 1.25, rest: 1.35, cooldown: 1, lunge: 370 },
  // Od druge obrane Britanije: rog pošalje zvučni val i razbjesni sve oko sebe. Njega treba srediti prvog.
  trubac: { width: 52, height: 88, hp: 4, shield: false, speed: 45, sight: 430, sightY: 110, windup: 0.8, strike: 0.45, rest: 0.7, cooldown: 2.1, lunge: 0 },
  // Od Dalekog istoka: baci dimnu kuglicu, nestane i pojavi se junaku iza leđa. Kratko zastane prije udarca.
  sjenka: { width: 46, height: 84, hp: 4, shield: false, speed: 85, sight: 340, sightY: 90, windup: 0.6, strike: 0.95, rest: 0.75, cooldown: 1.3, lunge: 350 },
};
/** Sjenka: koliko iza junaka izroni i koliko zastane. */
export const SMOKE = { behind: 125, pause: 0.45 };
export const HORN = { speed: 300, life: 1.5, width: 26, height: 46, rouse: 560, rage: 4.5, faster: 1.55 };
/** Tko nosi šljem, njemu skok na glavu ne može ništa: junak se samo odbije. Udarac o tlo i dalje djeluje. */
export const HELMETS: ReadonlySet<EnemyKind> = new Set<EnemyKind>(['legionar', 'stitonosa', 'bacac', 'gladijator', 'grmalj', 'viking']);
/** Zadnji dio levela: koliko najviše pločica ispred cilja mora biti počišćeno i kolika se stepenica još smatra povratkom. */
export const FINALE = { reach: 40, step: 3 };
export const AXE = { speed: 400, reach: 300, size: 40 };
export const MUMMY = { sleep: 3.2 };
/** Sjever: led, zmaj i sige. */
export const FROST = {
  ice: { accel: 0.3, friction: 0.09 },
  kite: { fall: 105, speed: 330, back: 2 },
  icicle: { near: 85, warn: 0.6, back: 2.6 },
};
/** Grčka: bubanj i odskočna daska, disk, plivanje i dvokolica. */
export const GAMES = {
  drum: { every: 1.3, window: 0.55 },
  leap: { x: 740, y: 1300 },
  disk: { speed: 640, reach: 780, size: 34, damage: 4, back: 0.9 },
  water: { gravity: 620, sink: 170, stroke: 330, out: 800, speed: 0.78 },
  sway: 1.9,
  /** Dvokolica: stanka prije polaska, kočenje, obična vožnja i puni galop. */
  chariot: { wait: 1.1, slow: 0.8, cruise: 1.15, fast: 1.4 },
  /** Suparnik je sporiji u vodi nego na kolima. */
  rival: { swim: 125, drive: 262, lead: 11 },
};
/** Daleki istok: bambus, bubnjevi, krovovi, lampioni i gong. */
export const EAST = {
  bamboo: { bend: 0.8, give: 3.4, x: 480, y0: 540, y: 270, reach: 26 },
  taiko: [880, 1090, 1290],
  roof: 115,
  lantern: { sink: 66, rise: 90, deep: 100 },
  gong: { wait: 3, near: 250 },
};
/** Završni dvojac: rimski prvak juri, vojskovođa skače. Gong ošamuti onoga tko mu je blizu. */
export const DVOJAC = { hp: 288, width: 104, height: 150, dash: 440, warn: 1.05, tired: 3.4 };
/** Obrana Britanije: lopta, naprave i blato. */
export const DEFENSE = {
  ball: { size: 44, gravity: 1600, bounce: 0.55, wall: 0.7, friction: 210, mud: 1100, hot: 300, damage: 4, back: 3.5, slide: 800, rally: 430, xiretsa: { x: 640, y: 290 }, xilebo: { x: 730, y: 540 } },
  device: { wait: 7, range: 900 },
  log: { speed: 430, life: 2.6, damage: 6 },
  cabbage: { radius: 86, damage: 4 },
  mud: 0.52,
};
/** Zapovjedna galija: lopta joj skida štitove s boka, a kad ih nestane, general ostane bez zaklona. */
export const GALIJA = { hp: 252, width: 220, height: 260, tired: 3.7, shields: [2, 3, 3], arrow: 330, every: 0.8, flight: 1.2 };
/** Varalikos u zlatnim kolima: dok vozi, disk mu može izbiti kotač. */
export const VARALIKOS = { hp: 234, width: 176, height: 150, dash: 450, tired: 3.5, warn: 1.1, wheel: 340, puddle: 6, puddleW: 130 };
/** Ledobrad: bespomoćan je samo kad doskoči na napuklu ploču i propadne. */
export const LEDOBRAD = { hp: 216, width: 130, height: 190, leap: 0.95, leapHeight: 230, stuck: 3.6, plate: 92 };
/** Zamke i zagonetke noćnog Egipta. */
export const TRAPS = {
  dart: { speed: 290, every: 2.1, life: 3.2, w: 40, h: 12 },
  rain: { first: 2.5, every: 1.5, warn: 0.95, height: 700, size: 58, stays: 0.6 },
  site: { hp: 5, safe: 1.4, wake: 7 },
};
/** Opsadna tvrđava: ošamute je samo vlastite, vraćene bombe. */
export const TVRDJAVA = { hp: 189, width: 210, height: 288, tired: 3.6, every: 0.75, wait: 2.2, arrow: 360 };
export const BOMB = { size: 34, fuse: 1.5, radius: 92, air: 0.75, kickX: 470, kickY: -380, damage: 8 };
export const LEAP = { up: 600 };
export const QUAKE = { speed: 330, time: 0.8, width: 40, height: 38 };
export const PLATFORMS = {
  speed: 110,
  /** Stanka na krajevima puta i prije povratka praznog dizala. */
  pause: 0.7, liftReturn: 1.4,
  /** Trošna daska: koliko drži pod nogama i kad se vraća. */
  crumble: 0.55, crumbleBack: 2.4,
  /** Krokodil: mirovanje, najava i ugriz. */
  crocCalm: 2.6, crocWarn: 0.9, crocSnap: 0.7,
  /** Odskok s tende, običan i s držanjem skoka. */
  bounce: 1060, highBounce: 1260,
  /** Zvona: koliko traje jedan takt i koliko prije kraja platforma treperi. */
  beat: 1.9, beatWarn: 0.55,
  /** Skela ili splav vrati se po junaka ako ode bez njega. */
  cartReturn: 2.5,
  /** Trupac u struji: koliko je pod vodom prije nego opet izroni. */
  sunk: 0.6,
  /** Santa puca sporije od trošne daske. */
  floe: 1.05,
};
/** Lijane: najveći otklon u radijanima i zamah pri puštanju. */
export const LIANA = { gravity: 900, swing: 0.85, reach: 34, rest: 0.45, boost: 1.1, up: 620 };
/** Brod koji se ljulja: koliko brzo klizi palubom i koliko traje jedan njihaj. */
export const SWAY = { push: 95, period: 6.5 };
/** Kapetan otmičara. */
export const KAPETAN = { hp: 162, width: 96, height: 124, dash: 520, ball: 350, tired: 3.3, warn: 1.25 };
/** Bačva napitka u Britaniji. Bacanje leti oko četiri i pol pločice. */
export const BARREL = {
  size: 54, hp: 3, safe: 1.3, throwX: 490, throwY: -430, friction: 420,
  /** Nosač je malo sporiji i skače malo niže. */
  slow: 0.9, jump: 0.97,
  /** Koliko pločica smije biti daleko kad junak stigne na kontrolnu točku ili cilj. */
  near: 5,
};
/** Carinik Grabežije: baca zaplijenjenu robu, a obara ga vlastita bačva. */
export const CARINIK = { hp: 153, width: 190, height: 236, gravity: 1500, flight: 1.15, wait: 6.5, stunned: 3.4, wheel: 330 };
/** Pravila rimskih kušnji. */
export const TRIALS = {
  /** Utrka: val kreće kad se junak odmakne od kontrolne točke (u pločicama). */
  wave: { startAfter: 5, behind: 9, speed: 175, maxLead: 15 },
  /** Svjetiljka: koliko plamena odnosi nalet, a koliko se u zavjetrini oporavi (u sekundi). */
  flame: { loss: 0.38, gain: 0.08 },
  goose: { w: 46, h: 50, sight: 250, run: 215, walk: 45, flap: 480, rest: 1.1 },
  /** Para: mirovanje, najava i mlaz; `lift` je brzina uvis u bijeloj pari. */
  vent: { calm: 1.7, warn: 0.7, on: 1.3, lift: 430, push: 2600 },
};
/** Bossovi. Zdravlje je za polovicu veće nego u prvoj verziji igre. Vremena su u sekundama; u 3. fazi množe se s `hurry`. */
export const BOSS = {
  hp: 72, width: 190, height: 240,
  /** Visina prostora ispod stroja: dovoljno za Xiretsino klizanje. */
  clearance: 62,
  idle: 0.8, aim: 1.1, between: 0.6, warn: 1, ram: 430, tired: 2.8, hurry: 0.78,
  stone: 74, dropFrom: 640, stoneGravity: 2600, stoneStays: 0.9,
};
/** Mehanički kolos: među nogama se može proći, a skok pošalje udarne valove po tlu. */
export const KOLOS = {
  hp: 144, width: 176, height: 290, clearance: 128,
  leap: 0.95, leapHeight: 210, shock: 390, shockW: 46, shockH: 44, secondShock: 0.75,
};
/** Pješčana oluja: zatišje, najava i nalet. Xilebo je pretežak da bi ga odnijela. */
export const WIND = { calm: 3.4, warn: 1.1, gust: 2.4, heavy: 0.25, shelter: 3 };

export const JAVELIN = { speed: 430, gravity: 240, width: 44, height: 8 };

export const RESPAWN = { delay: 0.7 };
/** Voda na dnu provalija, mjereno od dna levela. Tko upadne, vraća se na kontrolnu točku. */
export const WATER = { depth: 205 };

export const CAMERA = {
  /** Visina vidnog polja za koju su složeni slojevi pozadine. */
  viewHeight: 720,
  lookAhead: 90,
  follow: 6,
};
