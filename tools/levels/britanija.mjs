import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 3, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['stitonosa', 'legionar'], 'grmalj', [2, 2, 2, 3, 3, 3, 4, 4, 4][n - 1], n === 1 ? ['xilebo', 'Kakav grmalj! Kad udari o tlo, skoči.'] : undefined);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [1, 2, 2, 3, 3, 3, 4, 4, 5][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];
/** Neprijatelj iz vala: [vrsta, pomak, val]. */
const V = (kind, dx, val) => [kind, dx, 9, 0, val];

/**
 * Svijet 3: bačva se nosi od početka do cilja. Na 5. i 7. levelu treba je
 * najprije pronaći, a na 6. junaci bježe pred rojem pčela dok bačvu nosi Čajomir.
 */
export const britain = [
  make('3-1', 'Prijelaz kanala', 'brit-more', (l) => l.start()
    .sign('Xilebo podigne bačvu čim je dotakne. {napad} je baci, {moc} je spusti.', -2).barrel().flat(8, { enemies: [L(5)] })
    .sign('Bačena bačva obara neprijatelje i ruši napukle zidove.', 0).wall().flat(8, { enemies: [S(3), S(5)] }).raft(22).flat(8, { enemies: [L(4)] }).gap(3).pots(1).flat(8, { enemies: [L(4), S(6)] })
    .up(2).flat(6).ledge().check().talk('xilebo', 'Napitka ne smijem ni kap. Samo ga nosim. Okrutno.').scaffold(9, { speed: 110 }).flat(8, { enemies: [T(5)] }).down(2).flat(5).river('s').flat(8, { enemies: [L(4)] })
    .errand().flat(8, { enemies: [L(3), S(5)] }).lift(6).flat(8, { enemies: [B(6)] }).descend(17, { niche: true }).raft(26, [12]).flat(8, { enemies: [L(5)] }).skyLedge().gap(3).flat(8, { enemies: [T(4)] }).finish()),

  make('3-2', 'Bijele litice', 'brit-litice', (l) => l.start()
    .sign('Neprijatelji napadaju bačvu dok stoji na tlu. Izdrži tri udarca.', -2).barrel().flat(7, { enemies: [L(4)] }).up(2).flat(6).up(2).flat(8, { enemies: [L(3), S(5)] }).lift(5).flat(8, { enemies: [B(6)] })
    .gap(6, [[2, 0]]).pots(2).flat(8, { enemies: [L(3), T(5)] }).ledge().down(3).flat(6).errand().flat(7, { enemies: [L(4)] }).check().talk('xiretsa', 'Bijele kao tvoj trbuh, Xilebo.')
    .descend(17, { niche: true }).wall().flat(8, { enemies: [L(3), L(5)] }).awning(5).flat(8, { enemies: [S(3), S(5)] }).scaffoldPair(11, 2).flat(8, { enemies: [L(4), B(6)] }).skyLedge()
    .gap(3).flat(8, { enemies: [T(4)] }).descend(17).plate(5).flat(8, { enemies: [L(3), S(5)] }).finish()),

  make('3-3', 'Magleni putovi', 'brit-magla', (l) => l.start()
    .sign('U magli neprijatelje vidiš tek izbliza. Uskličnik ih odaje!', -2).barrel().flat(8, { enemies: [L(5)] }).gap(3).flat(8, { enemies: [S(3), L(5)] }).up(2).flat(6).errand().pots(1).flat(8, { enemies: [L(3), T(5)] })
    .scaffold(9, { speed: 115 }).flat(8, { enemies: [L(4), S(6)] }).ledge().descend(17).wall().check().talk('xilebo', 'Tko je ugasio Britaniju?').flat(8, { enemies: [L(3), B(6)] })
    .river('s').flat(8, { enemies: [T(4)] }).lift(6).flat(8, { enemies: [L(3), S(5)] }).gap(6, [[2, -1]]).flat(8, { enemies: [L(5)] }).descend(17, { niche: true }).pots(1).arena(13, [L(4), T(7), L(10)]).skyLedge()
    .cart(22, [11]).flat(9, { enemies: [L(3), S(5), S(7, 1)] }).finish(), { magla: 1 }),

  make('3-4', 'Krovovi Londiniuma', 'brit-krov', (l) => l.start()
    .sign('Topli zrak iz dimnjaka diže i Xilebu s bačvom.', -2).barrel().flat(5).steamLift(5).flat(8, { enemies: [L(3), L(5)] }).gap(3).flat(8, { enemies: [S(3), B(6)] }).awning(4).pots(1).flat(8, { enemies: [T(4), S(6)] }).ledge()
    .down(3).flat(5).scaffold(10, { speed: 125 }).flat(8, { enemies: [L(3), L(5)] }).errand().flat(8, { enemies: [L(3), S(5)] }).check().talk('xiretsa', 'Pazi na crijep! Netko dolje spava.')
    .gap(6, [[2, 0]]).flat(8, { enemies: [L(3), T(5)] }).steamLift(4).flat(8, { enemies: [B(6), S(3)] }).descend(17, { niche: true }).wall().flat(8, { enemies: [L(4), S(6)] }).steamLift(6).flat(6).scaffoldPair(12, 2, 125)
    .flat(8, { enemies: [L(4), L(6)] }).skyLedge().pots(1).descend(17).gap(3).flat(9, { enemies: [L(3), T(5), S(7, 1)] }).finish()),

  make('3-5', 'Rimsko skladište', 'brit-skladiste', (l) => l.start()
    .sign('Rimljani su zaplijenili bačvu. Negdje je u skladištu!', -2).flat(5).vault(24, { block: 'zid', up: [L(9, 1)], down: [L(12)] }).flat(8, { enemies: [S(3), L(5)] }).tunnel(4).flat(8, { enemies: [L(3), T(5)] }).ledge()
    .arena(14, [L(4), T(7), L(10)]).talk('xilebo', 'Bačvice moja! Jesu li ti što napravili?', 0).barrel().flat(6).check().wall().pots(1).flat(8, { enemies: [L(3), B(6)] }).errand().flat(8, { enemies: [L(3), S(5)] })
    .lift(6).flat(8, { enemies: [T(4), S(6)] }).gap(3).flat(7, { enemies: [L(4)] }).descend(17, { niche: true }).vents(2).flat(8, { enemies: [L(3), L(5)] }).check().plate(6).flat(8, { enemies: [T(4), B(6)] }).skyLedge()
    .scaffold(10, { speed: 130 }).pots(1).arena(14, [L(4), T(8), S(6)]).wall().flat(8, { enemies: [L(4)] }).finish()),

  make('3-6', 'Bijeg pred rojem', 'brit-cesta', (l) => l.start()
    .sign('Čajomir je s bačvom otišao prečacem, a Xilebo je gurnuo nos u košnicu. Trči!', -2).flat(7).gap(3).flat(9, { enemies: [L(3), L(5)] }).up(2).flat(7, { enemies: [L(4)] }).cart(22, [11]).flat(8, { enemies: [L(5)] }).crumbling(1).flat(8, { enemies: [S(4), S(6)] })
    .pots(1).wall().flat(8, { enemies: [L(3), L(5)] }).tunnel(4).ledge().check().talk('xiretsa', 'Xilebo, rekao sam ti: med nije besplatan!').flat(8, { enemies: [T(5)] }).awning(5).flat(8, { enemies: [L(3), S(5)] }).cart(26, [9, 17]).flat(8, { enemies: [L(5)] })
    .descend(17, { niche: true }).gap(6, [[2, 0]]).flat(8, { enemies: [L(3), T(5)] }).crumbling(2).flat(8, { enemies: [B(6), L(3)] }).check().pots(2).flat(8, { enemies: [L(3), L(5), S(6, 1)] }).cart(30, [9, 16, 23]).flat(8, { enemies: [T(4), L(6)] })
    .wall().flat(8, { enemies: [L(3), S(5)] }).skyLedge().gap(3).flat(9, { enemies: [L(3), T(5), L(7, 1)] }).finish(), { pravilo: 'potjera' }),

  make('3-7', 'Podzemne tamnice', 'brit-tamnica', (l) => l.start()
    .sign('Rođak je u tamnici, a s njim i nova bačva.', -2).flat(5).lever().flat(8, { enemies: [L(3), L(5)] }).vents(2).flat(8, { enemies: [T(4), S(6)] }).crumbling(1).pots(1).flat(8, { enemies: [L(3), B(6)] }).ledge()
    .vault(26, { block: 'tunel', up: [L(16), S(18)], down: [T(12)] }).check().arena(14, [T(4), L(7), T(10)]).barrel().flat(7, { enemies: [L(4)] }).errand().flat(8, { enemies: [L(3), S(5)] }).lift(6).flat(8, { enemies: [L(3), B(6)] })
    .descend(17).talk('xilebo', 'Ovdje je tako tamno da ne vidim ni svoj ručak.').vents(2).check().wall().flat(8, { enemies: [T(4), L(6)] }).gap(3).pots(1).flat(8, { enemies: [L(3), L(5)] })
    .lift(6).flat(8, { enemies: [S(3), T(5)] }).descend(17, { niche: true }).arena(15, [L(4), T(8), L(11)]).skyLedge().flat(8, { enemies: [L(3), T(5)] }).finish()),

  make('3-8', 'Splavarenje Temzom', 'brit-temza', (l) => l.start()
    .sign('Splav plovi do kraja. Drži bačvu i preskači stupove mosta!', -2).barrel().flat(8, { enemies: [L(3), L(5)] }).raft(30, [10, 20]).flat(8, { enemies: [T(4), L(6)] }).pots(1).flat(8, { enemies: [L(3), B(6)] }).river('s').flat(9, { enemies: [L(4), L(6)] }).ledge()
    .wall().raft(34, [9, 17, 25]).flat(8, { enemies: [L(4), T(6)] }).check().talk('xiretsa', 'Lijevo! Ne, drugo lijevo!').errand().flat(8, { enemies: [L(3), L(5)] }).lift(6).flat(8, { enemies: [T(4), B(6)] }).gap(3).flat(9, { enemies: [L(3), L(5), S(7, 1)] }).descend(17, { niche: true })
    .river('s').pots(1).arena(15, [L(4), T(7), L(10), S(12, 1)]).flat(5).check().raft(38, [9, 16, 23, 30]).flat(9, { enemies: [L(3), T(5), S(7, 1)] }).skyLedge().scaffold(10, { speed: 140 }).flat(9, { enemies: [L(3), L(5), B(7)] })
    .wall().flat(9, { enemies: [T(3), L(5), L(7, 1)] }).finish()),

  make('3-9', 'Opsjednuto selo', 'brit-selo', (l) => l.start()
    .sign('Napadači dolaze u valovima i jure na bačvu. Ne ostavljaj je samu!', -2).barrel().flat(6).arena(16, [V('legionar', 10, 1), V('skarabej', 12, 1), V('legionar', 11, 2), V('legionar', 13, 2)]).flat(8, { enemies: [L(3), T(5)] }).pots(2).gap(3).flat(8, { enemies: [L(3), B(6)] })
    .errand().flat(8, { enemies: [L(3), L(5)] }).ledge().wall().check().arena(16, [V('stitonosa', 11, 1), V('legionar', 13, 1), V('skarabej', 11, 2), V('skarabej', 13, 2), V('legionar', 12, 2)]).talk('xilebo', 'Tko dira bačvu, dobije bačvom.', 0)
    .flat(6).lift(6).flat(9, { enemies: [L(3), T(5), B(7)] }).gap(6, [[2, 0]]).flat(9, { enemies: [L(3), L(5), S(7, 1)] }).descend(17, { niche: true }).plate(5).pots(1).flat(9, { enemies: [L(3), T(5), L(7, 1)] }).check().cart(26, [9, 17]).flat(6).skyLedge().pots(2)
    .arena(17, [V('legionar', 11, 1), V('stitonosa', 13, 1), V('legionar', 12, 2), V('legionar', 14, 2), V('stitonosa', 12, 3), V('skarabej', 14, 3)]).wall().flat(8, { enemies: [L(3), T(5)] }).finish()),

  make('3-10', 'Carinik Grabežije', 'brit-luka', (l) => l.start()
    .talk('xiretsa', 'Vrati bačvu, Grabežije!', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Kad carinik baci bačvu, neka je Xilebo podigne i baci natrag na njega!', -3).check().lair(20, 'carinik').finish(), { nagrada: 200, kolicine: { coins: 0, amulets: 0 } }),
];
