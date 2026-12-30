import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 9, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['legionar', 'stitonosa'], 'sjenka', [2, 3, 3, 4, 4, 5, 5, 6, 6][n - 1], n === 1 ? ['xiretsa', 'Kad nestane u dimu, okreni se! Bit će ti iza leđa.'] : undefined);
    l.promote(['stitonosa', 'legionar'], 'grmalj', [2, 2, 3, 3, 3, 3, 4, 4, 5][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [2, 2, 2, 2, 3, 3, 3, 4, 4][n - 1]);
    l.promote(['legionar', 'stitonosa'], ['gusar', 'gusar', 'hrvac', 'trubac', 'hrvac', 'trubac', 'gusar', 'hrvac', 'trubac'][n - 1], [1, 2, 2, 2, 2, 3, 3, 3, 4][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];
const W = (dx, val = 1, kind = 'legionar') => [kind, dx, val];

/** Svijet 9: bambus, bubnjevi, krovovi i lampioni, uz najbolje iz svih prijašnjih svjetova. */
export const east = [
  make('9-1', 'Put svile', 'ist-put', (l) => l.start()
    .sign('Uhvati bambus, drži desno da se savije, pa {skok}!', -2).flat(5).bamboo(1).flat(9, { enemies: [L(4), L(6)] }).crumbling(1).flat(9, { enemies: [T(4), S(6)] }).sign('Na bubnju drži {skok}: svaki je odskok viši!', 0).flat(4).taiko(5).flat(9, { enemies: [L(4), B(7)] }).ledge().descend(17).pots(1).flat(9, { enemies: [L(4), T(6)] }).bamboo(1).flat(9, { enemies: [L(4), L(6)] })
    .check().talk('xilebo', 'Devetnaest dana hoda. I osam ručkova. To se ne radi.').kite(15).flat(9, { enemies: [L(4), S(6)] }).lift(6).flat(9, { enemies: [T(4), L(6)] }).descend(17, { niche: true }).wall().pots(2).flat(9, { enemies: [L(4), L(6)] }).skyLedge().bamboo(2).flat(12, { enemies: [L(4), T(6), L(9)] }).finish()),

  make('9-2', 'Pustinjski karavan', 'ist-pustinja', (l) => l.start()
    .sign('Pijesak leti! U naletu stani iza zida.', -2).flat(6).shelter().flat(9, { enemies: [L(4), L(6)] }).gap(3).flat(9, { enemies: [T(4), S(6)] }).shelter().crumbling(1).flat(9, { enemies: [L(4), L(6)] }).ledge().pots(1).taiko(5).flat(9, { enemies: [L(4), B(7)] }).shelter().flat(9, { enemies: [T(4), L(6)] }).descend(17).device('vatromet').flat(13, { enemies: [L(6), T(9)] })
    .check().talk('xiretsa', 'Deva me pljunula. Mislim da smo sada prijatelji.').flat(9, { enemies: [L(4), S(6)] }).shelter().gap(3).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), L(6)] }).descend(17, { niche: true }).wall().shelter().pots(2).crumbling(1).flat(9, { enemies: [T(4), L(6)] }).skyLedge().arena(14, [L(4), T(7), L(10)]).flat(9, { enemies: [L(5)] }).finish(), { vjetar: -165 }),

  make('9-3', 'Bambusova šuma', 'ist-bambus', (l) => l.start()
    .talk('xiretsa', 'Tiho. Šuma sluša.', -2).flat(5).bamboo(2).flat(9, { enemies: [L(4), T(6)] }).ball(1).flat(11, { enemies: [L(5), L(8)] }).bamboo(1).flat(9, { enemies: [L(4), S(6)] }).taiko(5).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).bamboo(1).flat(9, { enemies: [L(4), B(7)] }).crumbling(1).flat(9, { enemies: [L(4), T(6)] }).descend(17).arena(14, [L(4), T(7), L(10)])
    .check().talk('xilebo', 'Panda žvače i gleda. Najpametnija životinja koju sam sreo.').flat(5).bamboo(2).flat(9, { enemies: [L(4), L(6)] }).device('balvani').flat(13, { enemies: [L(6), T(8), L(10)] }).lianas(1).flat(9, { enemies: [L(4), S(6)] }).pots(2).lift(6).flat(9, { enemies: [T(4), L(6)] }).descend(17, { niche: true }).wall().skyLedge().bamboo(2).flat(9, { enemies: [L(4), L(6)] }).finish()),

  make('9-4', 'Rižina polja', 'ist-riza', (l) => l.start()
    .sign('Polja su mokra, a terase visoke. Polako.', -2).flat(5).mud(12, { enemies: [L(5), L(8)] }).up(1).mud(10, { enemies: [T(5)] }).up(1).flat(9, { enemies: [L(4), S(6)] }).bamboo(1).flat(9, { enemies: [L(4), L(6)] }).descend(17).pool(12, [[6, 'd']], [9]).flat(9, { enemies: [T(4), B(7)] }).ledge().pots(1).taiko(5).flat(9, { enemies: [L(4), T(6)] }).mud(10, { enemies: [L(5)] }).descend(17)
    .check().talk('xilebo', 'Znači, sve ovo je prilog? Kakva zemlja!').device('vatromet').flat(13, { enemies: [L(6), T(8), L(10)] }).bamboo(2).flat(9, { enemies: [L(4), L(6)] }).mud(12, { enemies: [S(4), T(7)] }).pool(14, [[4, 'g'], [9, 'd']], [12]).flat(9, { enemies: [L(4), L(6)] }).pots(2).arena(14, [L(4), T(7), L(10)]).flat(5).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).wall().skyLedge().lanterns(1).flat(9, { enemies: [L(4), L(6)] }).finish(), { redova: 28, pocetak: 17 }),

  make('9-5', 'Grad lampiona', 'ist-grad', (l) => l.start()
    .sign('Lampioni tonu pod nogama, a krovovi vuku prema strehi.', -2).flat(5).lanterns(1).flat(9, { enemies: [L(4), L(6)] }).roof().down(1).flat(9, { enemies: [T(4), S(6)] }).taiko(5).flat(9, { enemies: [L(4), L(6)] }).roof().flat(9, { enemies: [L(4), B(7)] }).ledge().lanterns(2).flat(9, { enemies: [T(4), L(6)] }).descend(17).pots(1).vents(2, 'straza').flat(9, { enemies: [L(4), T(6)] }).arena(14, [L(4), T(7), L(10)])
    .check().talk('xiretsa', 'Tisuću svjetala, a nijedno za čitanje karte.').flat(5).lanterns(2).flat(9, { enemies: [L(4), L(6)] }).roof().flat(9, { enemies: [T(4), S(6)] }).device('vatromet').flat(16, { enemies: [L(6), T(8), L(10), L(13)] }).pots(2).bamboo(1).flat(9, { enemies: [L(4), L(6)] }).taiko(5).flat(4).roof().flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).wall().skyLedge().lanterns(1).flat(9, { enemies: [L(4), B(7)] }).finish(), { mrak: 0.3 }),

  make('9-6', 'Veliki zid', 'ist-zid', (l) => l.start()
    .talk('xilebo', 'Tko je ovo gradio, nije imao pauzu za ručak.', -2).flat(5).taiko(5).flat(9, { enemies: [L(4), T(6)] }).defend(18, [W(12), W(15, 1, 'stitonosa'), W(13, 2), W(16, 2)], 'vatromet').flat(9, { enemies: [L(4), L(6)] }).crumbling(2).flat(9, { enemies: [T(4), S(6)] }).ledge().shaft(6).flat(4).roof().flat(9, { enemies: [L(4), B(7)] }).pots(1).down(4).flat(9, { enemies: [L(4), L(6)] }).kite(16).flat(9, { enemies: [L(4), T(6)] })
    .check().sign('Raketa je brža od stuba. Stani na nju!', -1).rocket(7).flat(9, { enemies: [L(4), L(6)] }).down(5).flat(6).goals([[8, 0.8]]).flat(9, { enemies: [T(4), L(6)] }).arena(16, [L(4), T(8), L(11), L(13)]).flat(9, { enemies: [L(4), S(6)] }).pots(2).device('balvani').flat(16, { enemies: [L(5), T(7), L(10), L(13)] }).lanterns(2).flat(9, { enemies: [L(4), L(6)] })
    .check().rocket(7).flat(9, { enemies: [T(4), B(7)] }).skyLedge().roof().flat(9, { enemies: [L(4), T(6)] }).wall().flat(9, { enemies: [L(4), L(6)] }).descend(33, { niche: true }).flat(9, { enemies: [L(4), S(6)] }).finish(), { redova: 48, pocetak: 33 }),

  make('9-7', 'Radionica vatrometa', 'ist-radionica', (l) => l.start()
    .sign('Netko je zapalio fitilj. Bježi!', -2).flat(9).flat(9, { enemies: [L(4), L(6)] }).rocket(6).flat(9, { enemies: [T(4), L(6)] }).crumbling(1).flat(9, { enemies: [L(4), S(6)] }).descend(17).device('vatromet').flat(13, { enemies: [L(6), T(8), L(10)] }).ledge().wall().flat(9, { enemies: [L(4), L(6)] }).taiko(5).flat(9, { enemies: [L(4), T(6)] }).lanterns(1).flat(9, { enemies: [L(4), B(7)] }).descend(17)
    .check().talk('xilebo', 'Nisam ja! Samo sam pitao čemu služi ovaj konopac.').flat(9, { enemies: [L(4), L(6)] }).flat(9, { enemies: [T(4), L(6)] }).rocket(7).flat(9, { enemies: [L(4), S(6)] }).bamboo(1).flat(9, { enemies: [L(4), L(6)] }).pots(1).descend(17, { niche: true }).wall().flat(9, { enemies: [T(4), L(6)] }).crumbling(1).flat(9, { enemies: [L(4), T(6)] }).tunnel(4).flat(9, { enemies: [L(4), L(6)] })
    .check().flat(9, { enemies: [L(4), T(6)] }).device('vatromet').flat(16, { enemies: [L(6), T(8), L(10), L(13)] }).rocket(6).flat(9, { enemies: [L(4), B(7)] }).skyLedge().lanterns(1).flat(9, { enemies: [L(4), L(6)] }).pots(2).flat(9, { enemies: [T(4), L(6)] }).flat(9).finish(), { pravilo: 'fitilj' }),

  make('9-8', 'Dvorski vrtovi', 'ist-vrt', (l) => l.start()
    .sign('Vrtovi su mirni samo naizgled.', -2).flat(5).mosaic([2, 4, 1, 3]).flat(9, { enemies: [L(4), T(6)] }).bridge(9).flat(12, { enemies: [L(4), T(6), L(9)] }).roof().flat(9, { enemies: [T(4), S(6)] }).pool(14, [[4, 'd'], [9, 'g']], [12]).flat(9, { enemies: [L(4), L(6)] }).ledge().pots(1).bamboo(2).flat(9, { enemies: [L(4), B(7)] }).mirrors(2).flat(9, { enemies: [L(4), T(6)] }).taiko(5).flat(9, { enemies: [L(4), L(6)] }).descend(17)
    .check().talk('xiretsa', 'Ne gazi po mahovini! Mahovina ništa nije kriva.').arena(16, [L(4), T(8), L(11), T(13)]).flat(9, { enemies: [L(4), L(6)] }).lanterns(2).flat(9, { enemies: [T(4), L(6)] }).discus([[8, 0.8], [11, 2.6]]).flat(9, { enemies: [L(4), S(6)] }).roof().flat(9, { enemies: [L(4), T(6)] }).pots(2).device('balvani').flat(16, { enemies: [L(6), T(8), L(10), L(13)] }).lift(6).flat(9, { enemies: [L(4), B(7)] }).descend(17, { niche: true })
    .check().wall().bridge(10).flat(12, { enemies: [L(4), T(6), L(9)] }).bamboo(1).flat(9, { enemies: [L(4), L(6)] }).skyLedge().vents(2, 'straza').flat(9, { enemies: [T(4), L(6)] }).flat(12, { enemies: [L(4), T(6), L(9)] }).finish(), { redova: 28, pocetak: 17 }),

  make('9-9', 'Tamnica carice', 'ist-tamnica', (l) => l.start()
    .talk('xilebo', 'Zadnja tamnica. Obećavam da neću pojesti ključ.', -2).flat(5).torches(2, [L(5)]).spikes(2).flat(9, { enemies: [L(4), T(6)] }).darts(11).flat(9, { enemies: [L(4), L(6)] }).lever().crumbling(2).flat(9, { enemies: [T(4), S(6)] }).ledge().pots(1).taiko(5).flat(9, { enemies: [L(4), B(7)] }).icicles(3).flat(9, { enemies: [L(4), T(6)] }).torch().descend(17).arena(16, [L(4), T(8), L(11), T(13)]).flat(9, { enemies: [L(4), L(6)] })
    .check().sign('Carica je iza zadnjih vrata. Ključ je na katu.', -1).vault(24, { block: 'zid', up: [L(9, 1)], down: [T(12)] }).flat(9, { enemies: [L(4), L(6)] }).lanterns(2).torch().flat(9, { enemies: [T(4), L(6)] }).mirrors(3).flat(9, { enemies: [L(4), S(6)] }).vents(3, 'straza').device('vatromet').flat(16, { enemies: [L(6), T(8), L(10), L(13)] }).pots(2).bamboo(1).torch().flat(9, { enemies: [L(4), T(6)] }).rocket(6).flat(9, { enemies: [L(4), L(6)] }).descend(17, { niche: true })
    .check().wall().defend(18, [W(12), W(15, 1, 'stitonosa'), W(13, 2), W(16, 2), W(14, 3, 'stitonosa')], 'kupus').flat(9, { enemies: [L(4), T(6)] }).darts(11).flat(9, { enemies: [L(4), B(7)] }).skyLedge().torch().roof().flat(9, { enemies: [L(4), L(6)] }).flat(12, { enemies: [T(4), L(6), L(9)] }).finish(), { mrak: 0.45 }),

  make('9-10', 'Prijestolna dvorana', 'ist-dvorana', (l) => l.start()
    .talk('xiretsa', 'Dvojica protiv dvojice. Napokon pošteno.', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Kad ti priđu blizu gonga, udari ga! Zvuk ih ošamuti.', -3).check().lair(20, 'dvojac').finish(), { nagrada: 300, kolicine: { coins: 0, amulets: 0 } }),
];
