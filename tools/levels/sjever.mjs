import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 6, ...extra });
  build(l);
  if (n < 10) {
    l.promote(['legionar', 'stitonosa'], 'viking', [2, 3, 3, 4, 4, 4, 5, 5, 6][n - 1], n === 1 ? ['xiretsa', 'Sjekira mu se vraća! Preskoči je dvaput.'] : undefined);
    l.promote(['stitonosa', 'legionar'], 'grmalj', [1, 1, 2, 2, 2, 2, 2, 3, 3][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gladijator', [1, 1, 1, 2, 2, 2, 3, 3, 3][n - 1]);
    l.promote(['legionar', 'stitonosa'], 'gusar', [0, 1, 1, 1, 2, 2, 2, 2, 3][n - 1]);
  }
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];
/** Svijet 6: led, sante, zmajevi, sige, lavina i polarna svjetlost. */
export const north = [
  make('6-1', 'Hladno more', 'sj-more', (l) => l.start()
    .sign('Santa puca pod nogama. Ne zadržavaj se!', -2).flat(5).floes(1).flat(9, { enemies: [L(4), L(6)] }).floes(1).flat(9, { enemies: [S(4), L(6)] }).sign('Led je sklizak: zaustavi se na vrijeme.', 0).ice(10, { enemies: [L(5)] }).up(2).flat(9, { enemies: [T(4), S(6)] }).ledge().pots(1).river('s').flat(9, { enemies: [L(4), B(7)] })
    .check().talk('xilebo', 'Brrr. Čak se i juha smrzla.').floes(2).flat(9, { enemies: [L(4), S(6)] }).ice(12, { enemies: [L(6)] }).lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).raft(26, [9, 17]).pots(2).flat(9, { enemies: [T(4), L(6)] }).wall().floes(1).skyLedge().ice(10, { enemies: [L(5)] }).flat(9, { enemies: [L(5)] }).finish()),

  make('6-2', 'Ledena obala', 'sj-obala', (l) => l.start()
    .sign('Uzmi zmaja, skoči i drži {skok}. Lebdjet ćeš preko provalije!', -2).flat(5).kite(14).flat(9, { enemies: [L(4), L(6)] }).ice(10, { enemies: [S(5)] }).floes(1).flat(9, { enemies: [T(4), L(6)] }).up(2).flat(5).kite(15).pots(1).flat(9, { enemies: [L(4), B(7)] }).ledge().descend(17).ice(12, { enemies: [L(5), S(8)] })
    .check().talk('xiretsa', 'Letim! Ne gledaj dolje. Ti ne gledaj ni gore.').floes(2).flat(9, { enemies: [L(4), T(6)] }).lift(6).flat(9, { enemies: [L(4), L(6)] }).kite(16).flat(9, { enemies: [L(4), S(6)] }).descend(17, { niche: true }).wall().pots(2).ice(10, { enemies: [L(5)] }).crumbling(1).flat(9, { enemies: [T(4), L(6)] }).skyLedge().kite(15).flat(9, { enemies: [L(4), L(6)] }).finish()),

  make('6-3', 'Borova šuma', 'sj-suma', (l) => l.start()
    .sign('Snijeg prigušuje korake. I njihove!', -2).flat(5).ice(11, { enemies: [L(4), L(7)] }).lianas(1).flat(9, { enemies: [L(4), T(6)] }).tunnel(5).flat(9, { enemies: [S(4), L(6)] }).crumbling(1).pots(1).flat(9, { enemies: [L(4), B(7)] }).ledge().shaft(6).flat(9, { enemies: [L(4), L(6)] }).kite(15).flat(9, { enemies: [T(4), S(6)] })
    .descend(17).check().talk('xilebo', 'Ovaj snjegović ima bolji trbuh od mene.').ice(12, { enemies: [L(4), L(8)] }).lever().flat(9, { enemies: [L(4), T(6)] }).lianas(2).pots(2).flat(9, { enemies: [L(4), S(6)] }).wall().floes(1).flat(9, { enemies: [L(4), L(6)] }).lift(6).ice(10, { enemies: [T(5)] }).descend(17, { niche: true })
    .flat(9, { enemies: [L(4), B(7)] }).skyLedge().crumbling(2).flat(9, { enemies: [L(5)] }).finish()),

  make('6-4', 'Vikinško selo', 'sj-selo', (l) => l.start()
    .talk('xiretsa', 'Mirišu li to oni ribu? Ili sami sebe?', -2).flat(5).arena(14, [L(4), T(7), L(10)]).flat(5).ice(10, { enemies: [L(5)] }).floes(1).flat(9, { enemies: [L(4), S(6)] }).plate(5).pots(1).flat(9, { enemies: [L(4), L(6)] }).ledge().lift(6).flat(9, { enemies: [T(4), B(7)] }).kite(16).flat(9, { enemies: [L(4), L(6)] })
    .descend(17).check().sign('Vikinzi dobro gađaju. Klizni ispod sjekire ili je preskoči.', -1).vault(24, { block: 'zid', up: [L(9, 1)], down: [S(12)] }).flat(9, { enemies: [L(4), T(6)] }).ice(12, { enemies: [L(5), L(8)] }).crumbling(1).pots(2).flat(9, { enemies: [T(4), S(7)] }).awning(5).flat(8, { enemies: [L(5)] }).descend(17, { niche: true })
    .wall().flat(9, { enemies: [L(4), S(6)] }).skyLedge().floes(2).flat(9, { enemies: [L(4), T(6)] }).finish()),

  make('6-5', 'Snježna lavina', 'sj-planina', (l) => l.start()
    .sign('Lavina! Ne viči. Trči!', -2).flat(9).flat(9, { enemies: [L(5)] }).ice(10, { enemies: [L(5)] }).up(1).flat(9, { enemies: [L(4), L(6)] }).wall().flat(9, { enemies: [T(4), L(6)] }).down(1).ice(11, { enemies: [S(5)] }).ledge().flat(9, { enemies: [L(4), T(6)] }).tunnel(4).flat(9, { enemies: [L(5), B(7)] }).check()
    .talk('xilebo', 'Tko je kihnuo? Dobro, ja sam.').flat(9, { enemies: [L(4), L(6)] }).up(1).ice(10, { enemies: [L(5)] }).awning(5).flat(8, { enemies: [L(5)] }).descend(17, { niche: true }).pots(2).flat(9, { enemies: [T(4), L(6)] }).wall().ice(12, { enemies: [L(6)] }).flat(9, { enemies: [L(4), L(6)] }).tunnel(4)
    .flat(9, { enemies: [T(5)] }).check().ice(11, { enemies: [L(5)] }).up(1).flat(9, { enemies: [L(4), T(6)] }).skyLedge().pots(1).wall().flat(9, { enemies: [L(4), B(7)] }).ice(10, { enemies: [L(5)] }).flat(9).finish(), { pravilo: 'lavina' }),

  make('6-6', 'Špilja siga', 'sj-spilja', (l) => l.start()
    .sign('Kad se siga zatrese, makni se!', -2).flat(5).torch(1).icicles(3).flat(9, { enemies: [L(4), L(6)] }).ice(10, { enemies: [S(5)] }).torches(2, [L(5)]).icicles(3).flat(9, { enemies: [T(4), L(6)] }).ledge().pots(1).floes(1).flat(9, { enemies: [L(4), B(7)] }).lift(6).icicles(3).flat(9, { enemies: [L(4), T(6)] }).torch().descend(17)
    .check().talk('xiretsa', 'Echo! ...cho! ...o! Tko je odgovorio?').torch(1).logs(14).flat(9, { enemies: [L(4), T(6)] }).ice(12, { enemies: [L(5), L(8)] }).crumbling(2).pots(2).flat(9, { enemies: [L(4), L(6)] }).mirrors(2).icicles(4).flat(9, { enemies: [T(4), L(6)] }).lift(6).flat(9, { enemies: [L(4), S(6)] }).torch().descend(17, { niche: true })
    .wall().flat(9, { enemies: [L(4), T(6)] }).skyLedge().floes(2).torch().icicles(3).flat(10, { enemies: [L(4), L(6), S(8, 1)] }).ice(10, { enemies: [L(5)] }).flat(9, { enemies: [L(4), T(6)] }).finish(), { mrak: 0.6 }),

  make('6-7', 'Polarna svjetlost', 'sj-noc', (l) => l.start()
    .sign('Svjetlost gradi mostove. Kad zatreperi, skoči dalje!', -2).flat(5).bells(1).flat(9, { enemies: [L(4), L(6)] }).torches(2, [L(5)]).flat(9, { enemies: [T(4), S(6)] }).sign('Sobovi su odlutali. Dotakni svakog da se vrati u tor.', 1).pen(16, [6, 12], [L(9)]).ice(10, { enemies: [L(5)] }).ledge().bells(2).pots(1).flat(9, { enemies: [L(4), B(7)] }).lift(6).kite(16).flat(9, { enemies: [L(4), T(6)] }).descend(17)
    .check().talk('xiretsa', 'Nebo pleše. Xilebo, nemoj i ti.').bells(2).flat(9, { enemies: [L(4), L(6)] }).arena(14, [L(4), T(7), L(10)]).flat(5).icicles(3).flat(9, { enemies: [T(4), L(6)] }).pots(2).mirrors(3).flat(9, { enemies: [L(4), S(6)] }).lift(6).bells(2).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true })
    .check().wall().pen(18, [5, 10, 15], [L(12)]).flat(9, { enemies: [L(4), B(7)] }).skyLedge().bells(2).flat(9, { enemies: [L(4), T(6)] }).ice(10, { enemies: [L(5)] }).flat(10, { enemies: [L(4), L(6)] }).finish(), { mrak: 0.3 }),

  make('6-8', 'Pucajući fjord', 'sj-obala', (l) => l.start()
    .sign('Fjord puca na sve strane. Zmaj, sante i splavi redom!', -2).flat(5).floes(2).flat(9, { enemies: [L(4), L(6)] }).kite(16).flat(9, { enemies: [T(4), L(6)] }).ice(11, { enemies: [L(4), S(7)] }).floes(1).pots(1).arena(14, [L(4), T(7), L(10)]).flat(5).raft(26, [9, 17]).flat(9, { enemies: [L(4), B(7)] }).ledge()
    .lift(6).kite(17).flat(9, { enemies: [L(4), T(6)] }).descend(17).check().talk('xilebo', 'Ako padnem, bit će to najveća santa u fjordu.').floes(2).ice(12, { enemies: [L(5), L(8)] }).logs(15, 1, 125).flat(9, { enemies: [T(4), L(6)] }).pots(2).crumbling(2).flat(9, { enemies: [L(4), L(6)] }).wall().flat(9, { enemies: [L(4), S(6)] })
    .lift(6).flat(9, { enemies: [L(4), T(6)] }).descend(17, { niche: true }).check().floes(2).flat(9, { enemies: [L(4), L(6)] }).kite(16).flat(9, { enemies: [T(4), B(7)] }).skyLedge().ice(11, { enemies: [L(4), S(7)] }).floes(1).flat(10, { enemies: [L(4), T(6), S(8, 1)] }).finish()),

  make('6-9', 'Uspon na liticu', 'sj-planina', (l) => l.start()
    .talk('xiretsa', 'Gore je tvrđava. Naravno da je gore. Uvijek je gore.', -2).flat(6).shaft(8).ice(10, { enemies: [L(5)] }).flat(9, { enemies: [L(4), T(6)] }).awning(5).flat(9, { enemies: [L(4), S(6)] }).kite(15).flat(9, { enemies: [L(4), L(6)] }).ledge().pots(1).down(4).flat(5).steamLift(7).flat(9, { enemies: [T(4), B(7)] })
    .arena(14, [L(4), T(7), L(10)]).check().talk('xilebo', 'Ako još jednom kažeš "skoro smo gore", sjedam.').down(3).icicles(3).flat(9, { enemies: [L(4), L(6)] }).shaft(8).ice(11, { enemies: [L(4), T(7)] }).crumbling(1).flat(9, { enemies: [L(4), S(6)] }).pots(2).down(5).flat(9, { enemies: [L(4), T(6)] }).lift(7, { mode: 'poluga' }).flat(9, { enemies: [L(4), L(6)] })
    .kite(17).flat(9, { enemies: [T(4), B(7)] }).skyLedge().check().down(4).flat(9, { enemies: [L(4), T(6)] }).shaft(8).ice(10, { enemies: [L(5)] }).pots(2).arena(16, [T(4), L(7), L(10), L(13, 1)]).flat(5).wall().flat(9, { enemies: [L(4), T(6)] }).descend(33, { niche: true }).flat(9, { enemies: [L(4), T(6)] }).finish(), { redova: 52 }),

  make('6-10', 'Poglavica Ledobrad', 'sj-tvrdjava', (l) => l.start()
    .talk('xilebo', 'Taj ima bradu veću od moje. To je osobno.', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).down(2).flat(5, { free: true })
    .sign('Namami Ledobrada da doskoči na napuklu ploču, pa udaraj!', -3).check().lair(20, 'ledobrad').finish(), { nagrada: 200, kolicine: { coins: 0, amulets: 0 } }),
];
