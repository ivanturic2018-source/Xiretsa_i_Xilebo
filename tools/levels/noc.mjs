import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 5, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['legionar', 'stitonosa'], 'mumija', [2, 3, 4, 4, 4, 5, 5, 5, 6][n - 1], n === 1 ? ['xiretsa', 'Mumija! Kad padne, udari hrpu prije nego ustane.'] : undefined);
    l.promote(['stitonosa', 'legionar'], 'grmalj', [1, 1, 1, 1, 2, 2, 2, 3, 3][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [1, 1, 2, 2, 2, 2, 3, 3, 3][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gusar', [0, 1, 1, 1, 2, 2, 2, 2, 3][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];
const K = (dx, dr = 0) => ['katapult', dx, 0, dr];

/** Svijet 5: mrak, baklje, zrcala, zamke i obrana gradilišta. */
export const night = [
  make('5-1', 'Noćna pustinja', 'noc-pustinja', (l) => l.start()
    .sign('Mrak je pun očiju. Baklju upališ čim je dotakneš.', -2).flat(5).torch().flat(9, { enemies: [L(4), S(6)] }).torches(2).flat(9, { enemies: [L(4), L(6)] }).gap(3).flat(9, { enemies: [S(4), T(6)] }).torch().up(2).flat(9, { enemies: [L(5)] }).ledge().pots(1).crumbling(1).flat(9, { enemies: [L(4), B(7)] })
    .descend(17).check().talk('xilebo', 'Tko je ugasio Egipat?').torch(1).spikes(2).flat(9, { enemies: [L(4), S(6)] }).torches(3, [L(6)]).lift(6).flat(9, { enemies: [T(4), L(6)] }).torch().descend(17, { niche: true }).wall().flat(9, { enemies: [L(4), L(6)] }).pots(2).scaffold(10, { speed: 125 })
    .flat(9, { enemies: [T(5), S(7, 1)] }).torch().skyLedge().flat(9, { enemies: [L(5)] }).finish(), { mrak: 0.72 }),

  make('5-2', 'Ulaz u piramidu', 'grob-plavi', (l) => l.start()
    .sign('Šiljci izlaze u ritmu. Pričekaj ili ih preskoči.', -2).flat(5).torch(1).spikes(3).flat(9, { enemies: [L(4), L(6)] }).torches(2, [S(5)]).tunnel(5).flat(9, { enemies: [T(5)] }).torch().ledge().pots(1).flat(9, { enemies: [L(4), L(6)] }).darts(11).flat(9, { enemies: [L(4), B(7)] })
    .check().talk('xiretsa', 'Piše: tko uđe, neka obriše noge.').torch(1).torches(3, [L(4)]).crumbling(1).flat(9, { enemies: [T(4), L(6)] }).lift(6).flat(9, { enemies: [L(5)] }).torch().chamber([L(8, 1), S(9, 1)]).flat(5).descend(17).spikes(3).pots(2).flat(9, { enemies: [L(4), T(6)] })
    .wall().flat(9, { enemies: [L(5)] }).skyLedge().torch().shaft(6).flat(9, { enemies: [L(5)] }).descend(17, { niche: true }).flat(9, { enemies: [T(5), S(7, 1)] }).finish(), { mrak: 0.86 }),

  make('5-3', 'Dvorana zamki', 'grob-zlatni', (l) => l.start()
    .sign('Kip puca niske strelice. Preskoči ih!', -2).flat(5).darts(11).flat(9, { enemies: [L(4), L(6)] }).spikes(3).darts(12).flat(9, { enemies: [T(4), S(6)] }).pots(1).crumbling(2).flat(9, { enemies: [L(4), B(7)] }).ledge().vents(2).flat(9, { enemies: [L(4), T(6)] }).tunnel(4)
    .flat(9, { enemies: [L(4), L(6)] }).check().talk('xilebo', 'Zašto nitko ne gradi hodnike s jastucima?').spikes(4).flat(9, { enemies: [S(4), L(6)] }).lift(6).darts(11).flat(9, { enemies: [T(4), L(6)] }).descend(17, { niche: true }).pots(2).arena(14, [L(4), T(7), L(10)]).flat(5).darts(12).spikes(3)
    .flat(9, { enemies: [L(4), S(6)] }).skyLedge().wall().vents(3).flat(9, { enemies: [L(4), T(6)] }).crumbling(1).flat(9, { enemies: [L(4), L(6)] }).finish()),

  make('5-4', 'Zrcala i svjetlo', 'grob-zlatni', (l) => l.start()
    .sign('Udari zrcalo da ga okreneš. Zraka mora stići do kristala.', -2).flat(5).mirrors(2).flat(9, { enemies: [L(4), L(6)] }).torch().spikes(2).flat(9, { enemies: [T(4), S(6)] }).up(2).flat(5).mirrors(2).flat(9, { enemies: [L(4), B(7)] }).ledge().pots(1).crumbling(1).flat(9, { enemies: [L(4), T(6)] }).descend(17)
    .check().talk('xiretsa', 'Zrcalce, zrcalce, tko ima najljepše brkove?').torch(1).mirrors(3).flat(9, { enemies: [L(4), L(6)] }).darts(11).flat(9, { enemies: [T(4), S(6)] }).lever().pots(2).flat(9, { enemies: [L(4), L(6)] }).lift(6).flat(9, { enemies: [T(4), B(7)] }).torch().descend(17, { niche: true })
    .mirrors(3).flat(9, { enemies: [L(4), S(6)] }).wall().skyLedge().torches(3, [T(5), L(9)]).flat(9, { enemies: [L(4), T(6)] }).spikes(3).flat(9, { enemies: [L(4), L(6)] }).finish(), { mrak: 0.66 }),

  make('5-5', 'Bijeg iz zatočeništva', 'grob-plavi', (l) => l.start()
    .sign('Kugla! Trči i ne osvrći se!', -2).flat(9).flat(9, { enemies: [L(5)] }).up(1).flat(9, { enemies: [L(5)] }).wall().flat(9, { enemies: [L(4), T(6)] }).down(1).flat(9, { enemies: [L(5)] }).ledge().tunnel(4).flat(9, { enemies: [L(5), B(7)] }).up(1).flat(9, { enemies: [T(5)] }).check()
    .talk('xilebo', 'Ja se ne kotrljam tako brzo. Jesam li?').flat(9, { enemies: [L(4), L(6)] }).awning(5).flat(8, { enemies: [L(5)] }).descend(17, { niche: true }).pots(2).flat(9, { enemies: [T(4), L(6)] }).wall().flat(9, { enemies: [L(5)] }).up(1).flat(9, { enemies: [L(4), L(6)] }).down(1).tunnel(4)
    .flat(9, { enemies: [T(5)] }).check().flat(9, { enemies: [L(4), L(6)] }).up(1).flat(9, { enemies: [L(4), T(6)] }).skyLedge().pots(1).wall().flat(9, { enemies: [L(4), B(7)] }).up(1).flat(9, { enemies: [L(4), T(6)] }).flat(9, { enemies: [L(5)] }).finish(), { pravilo: 'kugla' }),

  make('5-6', 'Podzemna rijeka', 'grob-rijeka', (l) => l.start()
    .sign('Podzemna rijeka nosi trupce, a krokodili ne spavaju.', -2).flat(5).torch(1).logs(14).flat(10, { enemies: [L(4), L(6), S(8, 1)] }).river('k').flat(9, { enemies: [T(4), S(6)] }).torches(2, [L(5)]).raft(26, [9, 17]).flat(9, { enemies: [L(4), B(7)] }).ledge().pots(1).river('kk').flat(10, { enemies: [L(4), T(6), S(8, 1)] })
    .torch().lift(6).flat(9, { enemies: [L(4), L(6)] }).darts(11).descend(17, { niche: true }).check().talk('xiretsa', 'Netko ovdje pjeva. Ah, to si ti, Xilebo.').torch(1).logs(14, -1).flat(9, { enemies: [T(4), L(6)] }).torches(3, [S(5), L(9)]).raft(30, [9, 17, 24]).pots(2).arena(14, [L(4), T(7), L(10)]).flat(5)
    .river('kok').flat(9, { enemies: [T(4), T(6)] }).wall().skyLedge().logs(15, 1, 125).flat(10, { enemies: [L(4), T(6), S(8, 1)] }).torch().spikes(3).flat(10, { enemies: [L(4), L(6), S(8, 1)] }).finish(), { mrak: 0.84 }),

  make('5-7', 'Kiša kamenja', 'noc-gradiliste', (l) => l.start()
    .sign('Oznaka na tlu znači: makni se! Pod krovom si siguran.', -2).flat(7).flat(9, { enemies: [L(4), L(6)] }).wall().flat(9, { enemies: [S(4), T(6)] }).gap(3).flat(9, { enemies: [L(4), L(6)] }).up(2).flat(9, { enemies: [L(5), B(7)] }).crumbling(1).pots(1).flat(9, { enemies: [L(4), T(6)] }).ledge()
    .descend(17).tunnel(5).flat(9, { enemies: [L(4), S(6)] }).check().talk('xilebo', 'Pada kamenje. Uobičajeno za ovo doba godine?').scaffold(10, { speed: 135 }).flat(9, { enemies: [T(4), L(6)] }).plate(5).flat(9, { enemies: [L(4), L(6)] }).awning(5).flat(8, { enemies: [L(5)] }).descend(17, { niche: true })
    .pots(2).flat(9, { enemies: [T(4), L(6)] }).wall().gap(3).flat(9, { enemies: [L(4), L(6)] }).check().lift(6).flat(9, { enemies: [L(4), B(7)] }).crumbling(2).flat(9, { enemies: [T(4), S(6)] }).skyLedge().flat(9, { enemies: [L(4), L(6)] }).descend(17).flat(9, { enemies: [T(4), L(6)] }).finish(), { pravilo: 'kisa' }),

  make('5-8', 'Lov na katapulte', 'noc-gradiliste', (l) => l.start()
    .sign('Katapult baca bombe izdaleka. Priđi mu ili mu ih vrati!', -2).flat(6).arena(16, [L(6), K(12)]).flat(9, { enemies: [L(4), T(6)] }).up(2).flat(9, { enemies: [L(4), S(6)] }).crumbling(1).pots(1).arena(18, [T(6), L(9), K(14)]).flat(9, { enemies: [L(4), L(6)] }).ledge().descend(17)
    .darts(11).flat(9, { enemies: [L(4), T(6)] }).check().talk('xiretsa', 'Tko baca, taj i hvata. Pravilo je pravilo.').lift(6).flat(9, { enemies: [L(4), B(7)] }).scaffoldPair(11, 2).flat(9, { enemies: [T(4), L(6)] }).pots(2).arena(18, [L(5), T(9), K(14)]).flat(6).descend(17, { niche: true })
    .wall().flat(9, { enemies: [L(4), L(6)] }).spikes(3).flat(9, { enemies: [T(4), S(6)] }).check().crumbling(2).pots(2).arena(20, [L(5), L(8), K(12), K(17)]).flat(9, { enemies: [L(4), T(6)] }).skyLedge().flat(9, { enemies: [L(4), L(6)] }).finish()),

  make('5-9', 'Obrana palače', 'noc-gradiliste', (l) => l.start()
    .sign('Napadači jure na skelu. Izdrži pet udaraca, pa im stani na put!', -2).flat(6).defend(16, [['legionar', 12, 1], ['skarabej', 14, 1], ['legionar', 13, 2], ['stitonosa', 14, 2]]).flat(9, { enemies: [L(4), T(6)] }).pots(1).gap(3).flat(9, { enemies: [L(4), L(6)] }).torches(2, [S(5)]).flat(9, { enemies: [T(4), B(7)] }).ledge()
    .spikes(3).flat(9, { enemies: [L(4), L(6)] }).check().talk('xilebo', 'Tko dira skelu, dobije trbuh.').pots(2).defend(17, [['stitonosa', 13, 1], ['legionar', 15, 1], ['skarabej', 13, 2], ['legionar', 15, 2], ['mumija', 14, 2]]).flat(6).mirrors(2).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), L(6)] })
    .crumbling(2).flat(9, { enemies: [T(4), S(6)] }).descend(17, { niche: true }).wall().check().pots(2).arena(18, [L(5), T(9), K(14)]).flat(9, { enemies: [L(4), L(6)] }).skyLedge().pots(2).defend(18, [['legionar', 13, 1], ['stitonosa', 15, 1], ['mumija', 14, 2], ['legionar', 16, 2], ['gladijator', 14, 3], ['stitonosa', 16, 3]])
    .flat(9, { enemies: [L(4), T(6)] }).finish(), { mrak: 0.45 }),

  make('5-10', 'Opsadna tvrđava', 'noc-tvrdjava', (l) => l.start()
    .talk('xiretsa', 'Netko je dvorcu dodao kotače. Zašto?', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Udarcem vrati bombu tvrđavi. Kad zastane, udaraj!', -3).check().lair(20, 'tvrdjava').finish(), { nagrada: 200, kolicine: { coins: 0, amulets: 0 }, mrak: 0.35 }),
];
