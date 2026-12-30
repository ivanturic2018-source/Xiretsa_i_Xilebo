import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 8, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['legionar', 'stitonosa'], 'trubac', [2, 2, 3, 3, 4, 4, 4, 5, 5][n - 1], n === 1 ? ['xiretsa', 'Trubač! Njegov rog razbjesni ostale. Njega prvog!'] : undefined);
    l.promote(['stitonosa', 'legionar'], 'grmalj', [2, 2, 2, 3, 3, 3, 3, 4, 4][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [1, 2, 2, 2, 3, 3, 3, 3, 4][n - 1]);
    if (n === 7) l.promote(['legionar', 'stitonosa'], 'viking', 5); else l.promote(['legionar', 'stitonosa'], 'gusar', [1, 1, 2, 2, 2, 3, 3, 3, 3][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];
/** Napadači u valovima za obranu barikade. */
const W = (dx, val = 1, kind = 'legionar') => [kind, dx, val];

/** Svijet 8: loptanje u neprijatelje, naprave, blato, pokretni mostovi i valovi napadača. */
export const defense = [
  make('8-1', 'Iskrcavanje', 'obr-obala', (l) => l.start()
    .sign('Udari loptu tipkom {napad}. Leti ravno u Rimljane!', -2).ball(2).flat(11, { enemies: [L(6), L(8)] }).crumbling(1).flat(9, { enemies: [L(4), S(6)] }).sign('Udarac u poluge naprave pusti balvane.', 0).device('balvani').flat(12, { enemies: [L(5), T(7), L(9)] }).up(2).flat(9, { enemies: [T(4), S(6)] }).ledge().pots(1).raft(26, [9, 17]).flat(9, { enemies: [L(4), B(7)] })
    .check().talk('xilebo', 'Opet kiša. Opet Rimljani. Opet bez ručka.').defend(18, [W(12), W(15), W(13, 2), W(16, 2)], 'balvani').flat(9, { enemies: [L(4), L(6)] }).descend(17).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).wall().pots(2).ball(1).flat(11, { enemies: [L(5), L(8)] }).skyLedge().flat(9).finish()),

  make('8-2', 'Živice i polja', 'obr-polja', (l) => l.start()
    .talk('xiretsa', 'Živice visoke, polja mokra, a legije posvuda.', -2).flat(5).vine().ball(1).flat(11, { enemies: [L(5), T(8)] }).mud(10, { enemies: [L(5)] }).flat(9, { enemies: [L(4), S(6)] }).awning(5).flat(9, { enemies: [T(4), B(7)] }).ledge().descend(17).pots(1).sign('Loptom u metu, pa kroz vrata.', 0).goals([[8, 0.8]]).flat(9, { enemies: [L(4), L(6)] })
    .check().talk('xilebo', 'Ovca me gleda kao da znam što radim.').vine().device('kupus').flat(13, { enemies: [L(6), T(8), L(10)] }).crumbling(2).flat(9, { enemies: [L(4), T(6)] }).mud(12, { enemies: [L(5), L(8)] }).lift(6).flat(9, { enemies: [L(4), S(6)] }).descend(17, { niche: true }).wall().pots(2).ball(1).flat(11, { enemies: [T(5), L(8)] }).skyLedge().vine().flat(9, { enemies: [L(4), L(6), S(7, 1)] }).finish()),

  make('8-3', 'Kameni krug', 'obr-krug', (l) => l.start()
    .sign('Kamenje pamti red. Slijedi znakove.', -2).flat(5).mosaic([2, 1, 3]).ball(1).flat(11, { enemies: [L(5), L(8)] }).mirrors(2).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).flat(9, { enemies: [L(4), B(7)] }).crumbling(1).goals([[8, 0.8], [6, 1.9]]).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), S(6)] }).descend(17)
    .check().talk('xiretsa', 'Tko je ovo slagao? I tko mu je pomagao dizati?').device('balvani').flat(13, { enemies: [T(6), L(8), L(10)] }).plate(5).flat(9, { enemies: [L(4), L(6)] }).arena(14, [L(4), T(7), L(10)]).flat(5).pots(2).crumbling(2).flat(9, { enemies: [T(4), L(6)] }).lift(6).flat(9, { enemies: [L(4), S(6)] }).descend(17, { niche: true }).wall().skyLedge().ball(1).flat(11, { enemies: [L(5), T(8)] }).finish()),

  make('8-4', 'Blatni teren', 'obr-blato', (l) => l.start()
    .sign('Blato usporava. Xiretsa ga preklizi, Xilebo projuri zaletom!', -2).flat(5).mud(12, { enemies: [L(5), L(8)] }).ball(1).flat(11, { enemies: [L(5), T(8)] }).crumbling(1).mud(10, { enemies: [S(4), L(6)] }).goals([[8, 0.8]]).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).lift(6).flat(9, { enemies: [L(4), B(7)] }).descend(17).mud(14, { enemies: [L(4), T(7)] })
    .check().talk('xilebo', 'Ovo mi godi koži. Izgubio sam cipelu.').defend(18, [W(12), W(15, 1, 'stitonosa'), W(13, 2), W(16, 2)], 'kupus').flat(9, { enemies: [L(4), S(6)] }).crumbling(2).mud(12, { enemies: [L(5), L(8)] }).awning(5).flat(9, { enemies: [T(4), L(6)] }).descend(17, { niche: true }).wall().pots(2).ball(1).flat(11, { enemies: [L(5), L(8)] }).skyLedge().mud(10, { enemies: [T(5)] }).flat(9, { enemies: [L(4)] }).finish()),

  make('8-5', 'Gradska straža', 'obr-grad', (l) => l.start()
    .sign('Straža svijetli po ulicama. Pričekaj mrak.', -2).flat(5).vents(2, 'straza').ball(1).flat(11, { enemies: [L(5), T(8)] }).arena(16, [L(4), T(8), L(11), L(13)]).flat(5).goals([[8, 0.8]]).flat(9, { enemies: [T(4), S(6)] }).ledge().pots(1).lift(6).flat(9, { enemies: [L(4), B(7)] }).vents(2, 'straza').flat(9, { enemies: [L(4), T(6)] }).descend(17).vault(24, { block: 'zid', up: [L(9, 1)], down: [S(12)] })
    .check().talk('xiretsa', 'Oni čuvaju grad od nas, mi od njih. Tko čuva pekarnicu?').device('kupus').flat(13, { enemies: [L(6), T(8), L(10)] }).crumbling(2).flat(9, { enemies: [L(4), L(6)] }).vents(3, 'straza').flat(9, { enemies: [T(4), L(6)] }).pots(2).torches(2, [T(5)]).flat(9, { enemies: [L(4), S(6)] }).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).wall().skyLedge().ball(1).flat(12, { enemies: [L(5), T(7), B(10)] }).finish(), { mrak: 0.35 }),

  make('8-6', 'Rimski tabor', 'obr-tabor', (l) => l.start()
    .talk('xilebo', 'Šatori u nizu, svi isti. Kako nađu svoj?', -2).flat(5).ball(1).flat(11, { enemies: [L(5), T(8)] }).spikes(2).flat(9, { enemies: [L(4), L(6)] }).arena(16, [L(4), T(8), L(11), L(13)]).flat(9, { enemies: [L(4), S(6)] }).goals([[8, 0.8], [6, 1.9]]).flat(9, { enemies: [T(4), B(7)] }).ledge().pots(1).mud(10, { enemies: [L(5)] }).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17)
    .check().sign('Iza ove ograde je cijela kohorta. Pusti balvane!', -1).device('balvani').flat(16, { enemies: [L(5), T(7), L(10), L(13)] }).siege().flat(9, { enemies: [L(4), L(6)] }).darts(11).flat(9, { enemies: [T(4), S(6)] }).crumbling(2).pots(2).defend(18, [W(12), W(15, 1, 'stitonosa'), W(13, 2), W(16, 2), W(14, 3, 'stitonosa')], 'kupus').flat(9, { enemies: [L(4), B(7)] }).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).wall().skyLedge().flat(9, { enemies: [L(4), L(6)] }).finish()),

  make('8-7', 'Sjevernjački brod', 'obr-brod', (l) => l.start()
    .sign('Sjevernjaci su oteli mladog Keksimira. Paluba se ljulja, drži se!', -2).flat(5).ball(1).flat(11, { enemies: [L(5), L(7)] }).flat(5).lianas(1).flat(9, { enemies: [L(4), T(6)] }).arena(14, [L(4), T(7), L(10)]).flat(9, { enemies: [L(4), S(6)] }).ledge().pots(1).lift(6).flat(9, { enemies: [L(4), B(7)] }).lianas(2).flat(9, { enemies: [T(4), L(6)] }).descend(17).goals([[8, 0.8]])
    .check().talk('xiretsa', 'Zašto uvijek otimaju? Mogli bi jednom i pitati.').flat(9, { enemies: [L(4), L(6)] }).device('balvani').flat(16, { enemies: [L(5), T(7), L(10), L(13)] }).crumbling(2).flat(9, { enemies: [L(4), T(6)] }).vault(24, { block: 'zid', up: [L(9, 1)], down: [S(12)] }).flat(9, { enemies: [L(4), L(6)] }).pots(2).lianas(1).flat(9, { enemies: [T(4), B(7)] }).lift(6).flat(9, { enemies: [L(4), S(6)] }).descend(17, { niche: true })
    .check().wall().arena(16, [L(4), T(8), L(11), L(13)]).flat(9, { enemies: [L(4), L(6)] }).skyLedge().lianas(1).flat(10, { enemies: [L(4), T(6), S(8, 1)] }).finish(), { ljuljanje: 1 }),

  make('8-8', 'Mostovi preko Temze', 'obr-temza', (l) => l.start()
    .sign('Most je dignut. Pogodi metu loptom da se spusti!', -2).flat(5).bridge(9).flat(9, { enemies: [L(4), T(6)] }).arena(16, [L(4), T(8), L(11), T(13)]).flat(5).raft(26, [9, 17]).flat(9, { enemies: [T(4), L(6)] }).bridge(10).flat(9, { enemies: [L(4), B(7)] }).ledge().pots(1).lift(6).flat(9, { enemies: [L(4), T(6)] }).crumbling(1).flat(9, { enemies: [L(4), S(6)] }).descend(17)
    .check().talk('xilebo', 'Dobar most. Čvrst. Skoro kao moja teta.').device('kupus').flat(16, { enemies: [L(5), T(7), L(10), L(13)] }).bridge(11).flat(9, { enemies: [T(4), L(6)] }).logs(15, 1, 125).flat(9, { enemies: [L(4), L(6)] }).pots(2).defend(18, [W(12), W(15, 1, 'stitonosa'), W(13, 2), W(16, 2), W(14, 3, 'stitonosa')], 'balvani').flat(9, { enemies: [L(4), S(6)] }).lift(6).flat(9, { enemies: [L(4), B(7)] }).descend(17, { niche: true })
    .check().wall().bridge(10).flat(12, { enemies: [L(4), T(6), L(9)] }).crumbling(2).flat(9, { enemies: [L(4), L(6)] }).skyLedge().bridge(9).flat(10, { enemies: [L(4), T(6), S(8, 1)] }).finish()),

  make('8-9', 'Zadnja crta obrane', 'obr-selo', (l) => l.start()
    .talk('xiretsa', 'Selo je iza nas. Dalje ne prolazi nitko.', -2).flat(5).ball(1).flat(11, { enemies: [L(5), T(8)] }).defend(18, [W(12), W(15), W(13, 2, 'stitonosa'), W(16, 2)], 'balvani').flat(9, { enemies: [L(4), L(6)] }).mud(12, { enemies: [T(5), L(8)] }).goals([[8, 0.8], [6, 1.9]]).flat(9, { enemies: [L(4), B(7)] }).ledge().pots(1).lift(6).flat(9, { enemies: [T(4), S(6)] }).crumbling(2).flat(9, { enemies: [L(4), L(6)] }).descend(17)
    .check().talk('xilebo', 'Čajomir je u rovu poslužio kekse. Ovo je civilizacija.').device('kupus').flat(16, { enemies: [L(5), T(7), L(10), L(13)] }).bridge(10).flat(9, { enemies: [L(4), T(6)] }).arena(16, [T(4), L(8), L(11), L(13)]).flat(9, { enemies: [L(4), S(6)] }).vents(2, 'straza').pots(2).defend(18, [W(12), W(15, 1, 'stitonosa'), W(13, 2), W(16, 2), W(14, 3, 'stitonosa'), W(16, 3)], 'kupus').flat(9, { enemies: [L(4), B(7)] }).lift(6).flat(9, { enemies: [T(4), L(6)] }).descend(17, { niche: true })
    .check().wall().ball(1).flat(11, { enemies: [L(5), L(8)] }).mud(10, { enemies: [L(5)] }).skyLedge().device('balvani').flat(16, { enemies: [L(5), T(7), L(10), T(13)] }).flat(9, { enemies: [L(4), T(6)] }).finish()),

  make('8-10', 'General Naredbius', 'obr-luka', (l) => l.start()
    .talk('xilebo', 'Lijep brod. Šteta što ćemo ga nabiti loptom.', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Loptom skini štitove s galije, pa udaraj! Odbije ti se natrag.', -3).check().lair(20, 'galija').finish(), { nagrada: 240, kolicine: { coins: 0, amulets: 0 } }),
];
