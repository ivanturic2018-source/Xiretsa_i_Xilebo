import { Level } from './builder.mjs';

const make = (id, naziv, tema, build, extra = {}) => {
  const n = Number(id.split('-')[1]);
  const l = new Level({ id, naziv, tema, tezina: (n - 1) / 9, svijet: 1, ...extra });
  build(l);
  return l;
};
const S = (dx, d = 2) => ['skarabej', dx, d], L = (dx, d = 2) => ['legionar', dx, d], T = (dx, d = 2) => ['stitonosa', dx, d], B = (dx) => ['bacac', dx];

/**
 * Svijet 1. Svaki level je teži od prethodnog: 1-3 uvode po jednu novost s
 * malo neprijatelja, 4-6 dodaju širu provaliju i zatvorene borbe, 7-9 sve
 * miješaju. Test provjerava da težina stvarno raste.
 */
export const egypt = [
  make('1-1', 'Luka na Nilu', 'nil', (l) => l.start()
    .sign('Skela vozi amo-tamo. Pričekaj je pa zakorači.', -2).flat(5).scaffold(9, { speed: 95 }).flat(9, { enemies: [S(5)] })
    .sign('Skarabej je brz, ali krhak. Skoči na njega ili ga udari: {napad}').flat(8, { enemies: [S(6, 1)] })
    .up(2).flat(6).ledge().sign('U vrčevima ima novčića, a ponekad i čarobnog napitka.', 0).pots(2).flat(8, { enemies: [L(5)] })
    .talk('xilebo', 'Ova rijeka je veća od naše juhe.').down(2).flat(5).river('s').flat(8, { enemies: [L(5)] })
    .check().sign('Dizalo krene kad staneš na njega.', -1).lift(6).flat(8, { enemies: [S(5)] })
    .gap(6, [[2, -1]]).flat(6).descend(17, { niche: true }).tunnel(5).flat(8, { enemies: [L(5)] })
    .scaffold(9, { speed: 125, phase: 0.5 }).up(1).flat(6).skyLedge().down(1).wall().flat(8, { enemies: [S(5)] })
    .river('s').flat(10, { enemies: [L(6)] }).finish()),

  make('1-2', 'Kamenolom', 'dan', (l) => l.start()
    .sign('Kamen na postolju otvara vrata. Xilebo ga može dogurati.', -2).flat(3).plate(5).flat(8, { enemies: [L(5)] })
    .up(2).flat(5).up(2).flat(8, { enemies: [B(6)] }).plateBelow(3).flat(8, { enemies: [S(4), S(6)] })
    .ledge().pots(1).lift(6).flat(7, { enemies: [L(4)] }).chamber([L(9, 1)]).flat(6).check()
    .talk('xiretsa', 'Tko je naručio ovoliko kamenja?').blockStep().flat(8, { enemies: [L(5, 1.5)] }).scaffold(9, { speed: 120 }).flat(6)
    .descend(17, { niche: true }).wall().flat(7, { enemies: [S(4)] }).lever().pots(1).flat(8, { enemies: [T(5)] })
    .skyLedge().plate(7).flat(6).lift(5, { mode: 'stalno' }).flat(8, { enemies: [B(6)] }).descend(17).flat(5).finish()),

  make('1-3', 'Splavi među krokodilima', 'nil', (l) => l.start()
    .sign('Krokodil je dobar oslonac dok miruje. Kad se zatrese, skoči dalje!', -2).flat(5).river('k').flat(8, { enemies: [S(4)] })
    .river('s').flat(8, { enemies: [L(5)] }).ledge().river('kok').pots(1).flat(8, { enemies: [L(3), B(6)] })
    .up(3).flat(6).tunnel(4).flat(8, { enemies: [T(4)] }).down(3).flat(6, { enemies: [S(3)] }).check()
    .talk('xilebo', 'Lijepa torbica. Ajme, miče se!').river('kk').flat(8, { enemies: [L(4)] })
    .lift(6).flat(8, { enemies: [B(6)] }).descend(17, { niche: true }).river('sok').pots(1).flat(9, { enemies: [L(4), L(6, 1)] })
    .skyLedge().wall().flat(7, { enemies: [S(4)] }).river('kk').flat(9, { enemies: [T(5)] }).finish()),

  make('1-4', 'Skele', 'dan', (l) => l.start()
    .sign('Trošna daska izdrži samo trenutak. Ne zastajkuj!', -2).flat(5).crumbling(1).flat(8, { enemies: [L(4)] })
    .scaffoldPair(11, 3).flat(8, { enemies: [S(3), B(6)] }).lift(5).flat(8, { enemies: [S(4), S(6)] }).crumbling(1).flat(7, { enemies: [L(4)] })
    .descend(17, { niche: true }).flat(4).scaffold(11, { speed: 140 }).pots(2).flat(9, { enemies: [T(4), L(6)] }).ledge().check()
    .talk('xiretsa', 'Ovo drži samo dobra volja.').lift(6, { mode: 'poluga' }).flat(7).scaffoldPair(12, 2, 130).flat(9, { enemies: [L(4), L(6)] })
    .descend(17).tunnel(6).flat(7, { enemies: [S(3)] }).crumbling(2).flat(7).skyLedge()
    .scaffold(9, { speed: 130 }).pots(1).up(2).flat(6, { enemies: [T(3)] }).scaffold(9, { speed: 150, phase: 1 }).flat(8, { enemies: [B(6)] }).descend(17).flat(6).finish()),

  make('1-5', 'Pješčana oluja', 'oluja', (l) => l.start()
    .sign('Nalet vjetra nosi Xiretsu. Stani iza zida ili pusti Xilebu naprijed: {zamjena}', -2).flat(9).up(2).flat(4).down(2).flat(9, { enemies: [L(4), L(6)] })
    .gap(3).flat(7, { enemies: [S(4)] }).ledge().up(3).flat(6).down(3).flat(8, { enemies: [S(4), S(6)] }).wall().pots(1).flat(7, { enemies: [T(4)] })
    .crumbling(1).flat(9, { enemies: [L(4), T(6)] }).lift(5).flat(7, { enemies: [B(5)] }).descend(17, { niche: true }).check()
    .talk('xilebo', 'Pijesak u bradi. Opet.').scaffold(9, { speed: 120 }).flat(8, { enemies: [L(5)] }).up(2).flat(5).down(2).gap(3).flat(6)
    .plate(6).pots(2).flat(9, { enemies: [L(3), L(5), B(7)] }).skyLedge().tunnel(5).flat(8).up(4).flat(7, { enemies: [T(4)] })
    .gap(6, [[2, 0]]).flat(7).descend(17).lever().flat(9, { enemies: [S(4), S(6)] }).finish(), { vjetar: -165 }),

  make('1-6', 'Sabotirano gradilište', 'sumrak', (l) => l.start()
    .sign('Saboteri! Vrata se otvaraju tek kad padnu svi.', -2).flat(3).arena(12, [L(5), S(7), L(9)]).flat(6)
    .crumbling(2).flat(8, { enemies: [L(4), S(6)] }).lift(6, { mode: 'poluga' }).flat(7, { enemies: [B(5)] }).chamber([T(8, 1)]).flat(7)
    .check().ledge().plate(6).pots(2).flat(7, { enemies: [L(4)] }).talk('xiretsa', 'Netko ovdje pili grane na kojima svi stoje.')
    .arena(13, [T(5), L(7), ['bacac', 10, 0, 2]]).flat(6).potion(3).flat(6).scaffoldPair(11, 3).flat(7, { enemies: [L(4)] })
    .descend(17).check().blockStep().flat(6).descend(17, { niche: true }).skyLedge().crumbling(1).flat(9, { enemies: [T(5), S(3)] }).wall().flat(7, { enemies: [L(4)] }).finish()),

  make('1-7', 'Tržnica tkanina', 'trznica', (l) => l.start()
    .sign('Tenda te odbaci uvis. Drži {skok} za još viši odskok.', -2).flat(4).awning(5).flat(8, { enemies: [S(4), S(6)] }).descend(17).flat(6)
    .awnings(1).flat(9, { enemies: [L(4), L(6)] }).ledge().awning(6).flat(8, { enemies: [L(3), B(6)] }).scaffold(9).flat(6).chamber([L(9, 1), S(7, 1)])
    .check().pots(2).flat(9, { enemies: [T(4), L(6), S(7, 1)] }).talk('xilebo', 'Ima li ovdje štand s pečenim volom?').awnings(2).flat(9, { enemies: [T(5), S(7, 1)] })
    .skyLedge().tower(2).flat(8, { enemies: [L(4), L(6)] }).descend(17).check().tunnel(5).flat(8, { enemies: [S(3), S(5)] })
    .awning(6).flat(6).crumbling(2).flat(7, { enemies: [B(5)] }).descend(17, { niche: true }).lever().pots(1).flat(7).awnings(1).flat(9, { enemies: [L(3), L(5), B(7)] }).finish()),

  make('1-8', 'Legija na vratima', 'sumrak', (l) => l.start()
    .talk('xiretsa', 'Cijela legija? Samo jedna?', -2).flat(4).arena(13, [L(5), L(8), S(10, 1)]).flat(6).tower(2).flat(8, { enemies: [T(4), L(6)] })
    .ledge().descend(17).potion(3).flat(7).scaffold(9, { speed: 130 }).flat(6).check().pots(2).arena(14, [T(5), T(10), L(8)]).flat(6)
    .lift(6).flat(8, { enemies: [L(3, 1), B(6)] }).crumbling(2).flat(8, { enemies: [L(4)] }).descend(17, { niche: true }).check()
    .plate(5).pots(1).flat(6).arena(15, [L(4), S(7), T(9), ['bacac', 12, 0, 2]]).flat(7).skyLedge()
    .wall().flat(8, { enemies: [T(4), S(6)] }).awning(5).flat(8, { enemies: [L(4), L(6, 1)] }).descend(17).flat(6).finish()),

  make('1-9', 'Zadnja noć gradnje', 'noc', (l) => l.start()
    .talk('xilebo', 'Zar se noću ne spava?', -2).flat(4).scaffold(10, { speed: 140 }).flat(8, { enemies: [L(4), L(6)] }).plate(6).flat(6).lift(6).flat(8, { enemies: [T(4), B(6)] })
    .crumbling(2).flat(7, { enemies: [S(4)] }).descend(17, { niche: true }).river('kk').flat(8, { enemies: [T(4), L(6)] }).awning(6).flat(8, { enemies: [S(4), S(6)] }).chamber([L(8, 1), T(9, 1)]).flat(6)
    .ledge().check().pots(2).arena(15, [T(5), L(8), L(10), ['bacac', 12, 0, 2]]).flat(6).scaffoldPair(12, 3, 140).flat(6).tunnel(4).flat(8, { enemies: [L(3), S(5)] })
    .descend(17).check().blockStep().flat(7, { enemies: [L(4)] }).lift(4, { mode: 'stalno' }).flat(6).descend(17).river('sok').flat(8, { enemies: [T(4), L(6)] })
    .skyLedge().potion(3).flat(6).awnings(2).flat(8, { enemies: [L(3), B(6)] }).wall().flat(7, { enemies: [T(4)] }).finish()),

  make('1-10', 'Zavidni nadzornik', 'zora', (l) => l.start()
    .talk('xiretsa', 'Dakle, ti si nam rušio skele!', -2).flat(6, { free: true }).up(2).flat(5, { free: true }).up(2).flat(5, { free: true }).down(4).flat(5, { free: true })
    .sign('Kad se stroj zadiše, udaraj! Od juriša bježi na skele ili klizni ispod.', -3).check().lair(20).finish(), { nagrada: 200, kolicine: { coins: 0, amulets: 0 } }),
];
