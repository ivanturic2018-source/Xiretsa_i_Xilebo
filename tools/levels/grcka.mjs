import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 7, redova: 28, pocetak: 17, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['legionar', 'stitonosa'], 'hrvac', [2, 3, 3, 4, 4, 4, 5, 5, 6][n - 1], n === 1 ? ['xiretsa', 'Kotrlja se! Preskoči ga pa udari dok mu se vrti.'] : undefined);
    l.promote(['stitonosa', 'legionar'], 'grmalj', [1, 2, 2, 2, 2, 2, 3, 3, 3][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [1, 1, 2, 2, 2, 3, 3, 3, 4][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gusar', [1, 1, 1, 2, 2, 2, 2, 3, 3][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];
const clean = { cisto: 1 };

/** Svijet 7: skok udalj u ritmu, disk, plivanje i utrka dvokolica. Na natjecanjima nema napitka. */
export const greece = [
  make('7-1', 'Put do Olimpije', 'gr-obala', (l) => l.start()
    .talk('xilebo', 'Sunce, more, masline. Ostajem.', -2).flat(5).crumbling(1).flat(9, { enemies: [L(4), L(6)] }).raft(26, [9, 17]).flat(9, { enemies: [L(4), S(6)] }).up(2).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).lianas(1).flat(9, { enemies: [L(4), B(7)] }).descend(17).flat(9, { enemies: [L(4), T(6)] })
    .check().sign('U bazenu plivaš: svaki {skok} je jedan zaveslaj.', -1).pool(10).flat(9, { enemies: [L(4), S(6)] }).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).pots(2).flat(9, { enemies: [T(4), L(6)] }).wall().crumbling(2).flat(9, { enemies: [L(4), L(6)] }).skyLedge().flat(9, { enemies: [L(5)] }).finish()),

  make('7-2', 'Maslinici', 'gr-maslinik', (l) => l.start()
    .talk('xiretsa', 'Netko je pustio guske među masline. Opet.', -2).flat(5).pen(16, [6, 12], [L(9)]).flat(9, { enemies: [L(4), T(6)] }).awning(5).flat(9, { enemies: [L(4), S(6)] }).lianas(1).flat(9, { enemies: [T(4), B(7)] }).ledge().descend(17).pots(1).flat(9, { enemies: [L(4), L(6)] }).flat(9, { enemies: [S(5)] })
    .crumbling(2).check().talk('xilebo', 'Jedna maslina. Dobro, sedamnaest.').flat(9, { enemies: [L(4), T(6)] }).lianas(2).flat(9, { enemies: [L(4), S(6)] }).pool(12, [[6, 'd']]).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).wall().pots(2).flat(9, { enemies: [T(4), L(6)] }).skyLedge().crumbling(1).flat(9, { enemies: [L(4), L(6)] }).finish()),

  make('7-3', 'Trening', 'gr-stadion', (l) => l.start()
    .sign('Kad bubanj udari i daska zasja, skoči!', -2).flat(5).longJump(9).flat(9, { enemies: [L(5), L(7)] }).sign('Uzmi disk i baci ga u metu tipkom {napad}.', 0).discus([[8, 0.8]]).flat(9, { enemies: [L(4), T(6)] }).ledge().pots(1).pool(12, [[5, 'd']], [8]).flat(9, { enemies: [L(4), S(6)] }).lift(6).flat(9, { enemies: [T(4), B(7)] }).descend(17)
    .check().talk('xiretsa', 'Bez napitka? Onda ćemo pošteno. Čudan osjećaj.').longJump(10).flat(9, { enemies: [L(5), T(7)] }).discus([[8, 0.8], [11, 2.6]]).flat(9, { enemies: [L(4), L(6)] }).arena(14, [L(4), T(7), L(10)]).flat(5).pots(2).flat(9, { enemies: [T(4), S(6)] }).lift(6).flat(9, { enemies: [L(4), L(6)] }).descend(17, { niche: true }).wall().flat(9, { enemies: [L(4), T(6)] }).skyLedge().longJump(10).flat(9, { enemies: [L(6)] }).finish()),

  make('7-4', 'Skok udalj', 'gr-stadion', (l) => l.start()
    .sign('Natjecanje! Napitak je zabranjen, a suci njuše svaki vrč.', -2).flat(5).longJump(9).flat(9, { enemies: [L(5), L(7)] }).longJump(10).longJump(10).flat(9, { enemies: [T(5), L(7)] }).ledge().pots(1).awning(5).flat(9, { enemies: [L(4), B(7)] }).longJump(10).flat(9, { enemies: [L(5), T(7)] }).descend(17)
    .check().talk('xilebo', 'Ja ne skačem udalj. Ja slijećem udalj.').flat(9, { enemies: [L(4), L(6)] }).spikes(2).longJump(10).flat(9, { enemies: [T(5), S(7)] }).crumbling(2).flat(9, { enemies: [L(4), T(6)] }).lift(6).longJump(9).longJump(10).flat(9, { enemies: [L(5), L(7)] }).descend(17, { niche: true }).wall().pots(2).arena(14, [L(4), T(7), L(10)]).flat(5).longJump(10).flat(9, { enemies: [T(5), B(8)] }).skyLedge().flat(9, { enemies: [L(4), L(6)] }).finish(), clean),

  make('7-5', 'Bacanje diska', 'gr-stadion', (l) => l.start()
    .sign('Meta se njiše. Pričekaj pravi trenutak.', -2).flat(5).discus([[9, 1.7, 0.9]]).flat(9, { enemies: [L(4), L(6)] }).discus([[8, 0.8], [11, 2.6]]).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).longJump(10).flat(9, { enemies: [L(5), B(8)] }).lift(6).discus([[9, 2.6, 0.5]]).flat(9, { enemies: [L(4), T(6)] }).descend(17)
    .check().talk('xiretsa', 'Baci disk, ne tanjur s ručkom!').arena(16, [L(4), T(8), L(11), L(13)]).flat(9, { enemies: [L(4), S(6)] }).crumbling(1).discus([[8, 0.8], [11, 1.8, 0.8]]).flat(9, { enemies: [T(4), L(6)] }).pots(2).pool(12, [[6, 'g']], [9]).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), B(7)] }).descend(17, { niche: true }).wall()
    .discus([[7, 0.8], [10, 2.6], [13, 1.7, 0.9]]).flat(9, { enemies: [T(4), L(6)] }).skyLedge().longJump(10).flat(10, { enemies: [L(5), T(7), S(8, 1)] }).finish(), clean),

  make('7-6', 'Plivačka utrka', 'gr-obala', (l) => l.start()
    .sign('Suparnik pliva za tobom. Zaveslaj!', -2).flat(5).pool(16, [[6, 'd'], [11, 'g']]).flat(9, { enemies: [L(4), L(6)] }).pool(18, [[8, 'g']], [5, 13]).flat(9, { enemies: [T(4), L(6)] }).ledge().pool(16, [[5, 'd'], [9, 'g']], [13]).flat(9, { enemies: [L(4), S(6)] }).crumbling(1).flat(9, { enemies: [L(4), T(6)] })
    .check().talk('xilebo', 'Ja ne tonem. Ja istražujem dno.').pool(20, [[6, 'g'], [14, 'd']], [10]).flat(9, { enemies: [L(4), L(6)] }).flat(9, { enemies: [T(4), B(7)] }).pool(18, [[5, 'd'], [12, 'g']], [9]).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), L(6)] }).descend(17, { niche: true }).flat(9, { enemies: [L(4), S(6)] })
    .check().wall().pool(20, [[5, 'g'], [10, 'd'], [15, 'g']], [8, 13]).flat(9, { enemies: [T(4), L(6)] }).flat(9, { enemies: [L(4), T(6)] }).skyLedge().pool(18, [[9, 'd']], [5, 13]).flat(9, { enemies: [L(4), L(6)] }).flat(9, { enemies: [L(4), B(7)] }).finish(), { ...clean, pravilo: 'plivanje' }),

  make('7-7', 'Mramorni hram', 'gr-hram', (l) => l.start()
    .sign('Hram čuvaju zagonetke. I hrvači.', -2).flat(5).mosaic([2, 1, 3]).flat(9, { enemies: [L(4), T(6)] }).mirrors(2).flat(9, { enemies: [L(4), L(6)] }).shaft(6).flat(9, { enemies: [T(4), S(6)] }).ledge().discus([[8, 2.2, 0.8]]).flat(9, { enemies: [L(4), B(7)] }).descend(17).pots(1).pool(14, [[4, 'g'], [9, 'd']], [11])
    .check().talk('xiretsa', 'Toliko stupova, a nijedna klupa.').vault(24, { block: 'zid', up: [L(9, 1)], down: [S(12)] }).flat(9, { enemies: [L(4), T(6)] }).plate(5).flat(9, { enemies: [L(4), L(6)] }).spikes(3).flat(9, { enemies: [T(4), L(6)] }).pots(2).arena(16, [L(4), T(8), L(11), L(13)]).flat(9, { enemies: [L(4), S(6)] }).lift(6).flat(9, { enemies: [T(4), B(7)] }).descend(17, { niche: true })
    .check().wall().mosaic([3, 1, 2, 4]).flat(9, { enemies: [L(4), T(6)] }).crumbling(2).flat(9, { enemies: [L(4), L(6)] }).skyLedge().flat(9, { enemies: [T(4), L(6)] }).finish()),

  make('7-8', 'Noć varalica', 'gr-noc', (l) => l.start()
    .sign('Netko noću podmeće zamke po stadionu. Čuvaj se svjetla straže!', -2).flat(5).vents(2, 'straza').flat(9, { enemies: [L(4), L(6)] }).spikes(3).flat(9, { enemies: [T(4), L(6)] }).torches(2, [L(5)]).flat(9, { enemies: [L(4), S(6)] }).ledge().longJump(10).flat(9, { enemies: [L(5), B(8)] }).lift(6).discus([[8, 0.8], [11, 2.6]]).flat(9, { enemies: [T(4), L(6)] }).descend(17).pots(1)
    .check().talk('xilebo', 'Ulje na stazi? Kakvo rasipanje dobrog ulja.').arena(16, [L(4), T(8), L(11), L(13)]).flat(9, { enemies: [L(4), T(6)] }).darts(11).flat(9, { enemies: [L(4), L(6)] }).crumbling(2).vents(3, 'straza').flat(9, { enemies: [T(4), S(6)] }).pots(2).pool(14, [[4, 'd'], [9, 'g']], [12]).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), B(7)] }).descend(17, { niche: true })
    .check().wall().longJump(10).flat(9, { enemies: [L(5), T(7)] }).spikes(3).flat(9, { enemies: [L(4), L(6)] }).skyLedge().arena(14, [T(4), L(7), L(10)]).flat(9, { enemies: [L(4), T(6)] }).flat(9, { enemies: [L(4), L(6)] }).finish(), { mrak: 0.4 }),

  make('7-9', 'Utrka dvokolica', 'gr-hipodrom', (l) => {
    const lap = (...enemies) => l.flat(11, { enemies });
    l.start().sign('Dvokolica juri sama. Drži desno za galop, lijevo za kočenje, i skači preko prepona!', -2);
    l.flat(9).stump(); lap(L(4), L(8)); l.stump(); lap(T(4), L(8)); l.up(1); lap(L(5)); l.stump().spikes(1); lap(L(4), L(8)); l.ledge().down(1); lap(S(4), T(8)); l.stump().stump(); lap(L(4), B(9)); l.up(2); lap(L(4), T(8)); l.down(2).spikes(2);
    lap(L(4), L(8)); l.check().talk('xilebo', 'Zašto konji mene gledaju tako zabrinuto?'); l.flat(6).stump(); lap(T(4), L(8)); l.up(1); lap(L(4), L(8)); l.up(1).stump(); lap(L(4), T(8)); l.down(2).pots(1); lap(S(4), L(8)); l.spikes(2); lap(L(4), B(9)); l.stump().stump().ledge(); lap(T(4), L(8));
    l.check().flat(6).stump(); lap(L(4), L(8)); l.up(2); lap(L(4), T(8)); l.stump(); lap(L(5)); l.down(1).spikes(2); lap(L(4), L(8)); l.down(1).stump().stump(); lap(T(4), L(8)); l.ledge(); lap(L(4), B(9)); l.stump(); lap(L(4), T(8)); l.flat(8).finish();
  }, { ...clean, pravilo: 'dvokolica' }),

  make('7-10', 'Varalikos', 'gr-hipodrom', (l) => l.start()
    .talk('xiretsa', 'Zlatna kola, zlatni štit, a obraz od drveta.', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Kad kola jurnu, baci im disk u kotač!', -3).check().lair(20, 'varalica').finish(), { ...clean, nagrada: 220, kolicine: { coins: 0, amulets: 0 } }),
];
