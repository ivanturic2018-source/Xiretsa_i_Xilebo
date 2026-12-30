import type { HeroId } from './balance';

/** Sličica je platno od 216 × 112 piksela; x je sredina, y dno crteža. */
export const PANEL = { w: 216, h: 112, floor: 98 };

/** Priča je podatak: svaki svijet kasnije dobiva svoj niz sličica istog oblika. */
export interface Panel {
  scene: 'selo' | 'rim' | 'karta' | 'more' | 'pustinja' | 'gradiliste' | 'palaca' | 'forum' | 'arena' | 'litice' | 'britselo' | 'obala' | 'paluba' | 'grobnica' | 'snijeg' | 'olimpija' | 'istok' | 'dvorana';
  caption: string;
  art?: { name: string; x: number; y?: number; flip?: boolean }[];
  heroes?: { hero: HeroId; x: number; y?: number; flip?: boolean; arms?: [number, number] }[];
  /** Položaj i širina oblačića u pikselima sličice; `tail` je mjesto repa (0 lijevo, 1 desno). */
  speech?: { text: string; x: number; y: number; w: number; tail: number }[];
}

export const INTRO: Panel[] = [
  {
    scene: 'selo',
    caption: 'Na rubu velike šume stoji malo selo koje još nitko nije osvojio.',
    art: [{ name: 'stablo-1', x: 74 }, { name: 'koliba-0', x: 34 }, { name: 'koliba-1', x: 182 }],
    heroes: [{ hero: 'xiretsa', x: 98 }, { hero: 'xilebo', x: 128 }],
  },
  {
    scene: 'selo',
    caption: 'Njegova je tajna u kotlu druida Čudomiksa.',
    art: [{ name: 'druid', x: 154, flip: true }, { name: 'kotao', x: 112 }],
    heroes: [{ hero: 'xiretsa', x: 72 }, { hero: 'xilebo', x: 38, arms: [-1.2, -1] }],
    speech: [{ text: 'Gutljaj napitka i Xiretsa je jak kao deset volova!', x: 116, y: 6, w: 92, tail: 0.45 }, { text: 'Meni je dosta i juha.', x: 8, y: 22, w: 62, tail: 0.5 }],
  },
  {
    scene: 'rim',
    caption: 'U dalekom Rimu Cezar zbog toga već godinama loše spava.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'cezar', x: 78 }],
    speech: [{ text: 'Cijeli je svijet moj! Osim jednog sela?! Onda ću im uzeti prijatelje!', x: 100, y: 8, w: 78, tail: 0.05 }],
  },
  {
    scene: 'karta',
    caption: 'Uskoro stižu pisma sa svih strana svijeta. Prijatelji zovu u pomoć.',
    art: [{ name: 'karta', x: 108, y: 105 }, { name: 'pismo', x: 40, y: 44 }, { name: 'pismo', x: 180, y: 88 }, { name: 'pismo', x: 142, y: 106 }],
  },
  {
    scene: 'selo',
    caption: 'Dvojica prijatelja ne moraju dugo razmišljati.',
    art: [{ name: 'koliba-1', x: 186 }],
    heroes: [{ hero: 'xiretsa', x: 62, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 116 }],
    speech: [{ text: 'Idemo oko cijelog svijeta!', x: 14, y: 16, w: 76, tail: 0.55 }, { text: 'Ima li putem ručka?', x: 108, y: 12, w: 66, tail: 0.12 }],
  },
  {
    scene: 'selo',
    caption: 'No druid najprije želi vidjeti rade li zajedno.',
    art: [{ name: 'druid', x: 48 }, { name: 'putokaz', x: 182 }],
    speech: [{ text: 'Polako! Prođite seoski poligon i dođite do mog kotla. Uspjet ćete samo ako pomažete jedan drugome.', x: 72, y: 10, w: 124, tail: 0.02 }],
  },
];

export const OUTRO: Panel[] = [
  {
    scene: 'selo',
    caption: 'Kraj kotla ih čeka zadovoljan druid.',
    art: [{ name: 'druid', x: 160, flip: true }, { name: 'kotao', x: 118 }],
    heroes: [{ hero: 'xiretsa', x: 78, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 42, arms: [0.1, -1.9] }],
    speech: [{ text: 'Hitre noge i snažne šake. Spremni ste!', x: 116, y: 10, w: 90, tail: 0.5 }],
  },
  {
    scene: 'karta',
    caption: 'Prvo pismo stiglo je iz Egipta, od jednog očajnog arhitekta.',
    art: [{ name: 'karta', x: 108, y: 105 }, { name: 'pismo', x: 44, y: 98 }],
    speech: [{ text: 'Gradim palaču za Kleopatru, a netko mi noću ruši skele! Dođite brzo!', x: 58, y: 18, w: 118, tail: 0.03 }],
  },
  {
    scene: 'rim',
    caption: 'Tko li bi to mogao biti?',
    art: [{ name: 'stup', x: 24 }, { name: 'cezar', x: 148, flip: true }],
    speech: [{ text: 'Ta palača nikada neće biti gotova. He, he, he!', x: 44, y: 12, w: 78, tail: 0.92 }],
  },
  {
    scene: 'more',
    caption: 'Putovanje počinje. Nastavak slijedi u Svijetu 1.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Smjer: Egipat!', x: 152, y: 14, w: 58, tail: 0.08 }, { text: 'A gdje je kuhinja?', x: 6, y: 12, w: 58, tail: 0.85 }],
  },
];

export const EGYPT_INTRO: Panel[] = [
  {
    scene: 'pustinja',
    caption: 'Nakon duga puta junaci stižu u Egipat. Dočekuje ih arhitekt Nacrtis.',
    art: [{ name: 'palma-0', x: 186 }, { name: 'nacrtis', x: 150, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 40 }],
    speech: [{ text: 'Hvala nebu, stigli ste! Imam još samo devet dana!', x: 104, y: 8, w: 92, tail: 0.5 }],
  },
  {
    scene: 'palaca',
    caption: 'Kraljica Kleopatra okladila se s Cezarom da će njezina palača biti gotova na vrijeme.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'kleopatra', x: 84 }],
    speech: [{ text: 'Moji graditelji su najbolji na svijetu. Dokazat ću to!', x: 106, y: 12, w: 76, tail: 0.04 }],
  },
  {
    scene: 'gradiliste',
    caption: 'No svake noći netko ruši ono što se danju sagradi.',
    art: [{ name: 'drvenarija', x: 160 }, { name: 'nadzornik', x: 72 }],
    speech: [{ text: 'Ja sam trebao graditi palaču! Nitko je neće dovršiti. Nitko!', x: 92, y: 10, w: 96, tail: 0.04 }],
  },
  {
    scene: 'pustinja',
    caption: 'To je Zavidotep, bivši nadzornik. Pomaže mu cijela rimska legija.',
    art: [{ name: 'obelisk', x: 190 }, { name: 'nacrtis', x: 150, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 84, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 44 }],
    speech: [{ text: 'Mi ćemo čuvati tvoje skele!', x: 58, y: 14, w: 72, tail: 0.3 }, { text: 'Ima li u Egiptu juhe?', x: 4, y: 26, w: 50, tail: 0.75 }],
  },
];

export const EGYPT_OUTRO: Panel[] = [
  {
    scene: 'gradiliste',
    caption: 'Stroj se raspao, a Zavidotep ostao bez izgovora.',
    art: [{ name: 'nadzornik', x: 156, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 86, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 48 }],
    speech: [{ text: 'Dobro, dobro. I vaša palača je... prilično lijepa.', x: 112, y: 16, w: 86, tail: 0.5 }],
  },
  {
    scene: 'palaca',
    caption: 'Palača je gotova dan prije roka.',
    art: [{ name: 'stup', x: 20 }, { name: 'stup', x: 198 }, { name: 'kleopatra', x: 154, flip: true }, { name: 'nacrtis', x: 124 }],
    heroes: [{ hero: 'xiretsa', x: 82 }, { hero: 'xilebo', x: 48, arms: [0.1, -1.9] }],
    speech: [{ text: 'Egipat vam je zahvalan. Tražite što god želite!', x: 112, y: 8, w: 78, tail: 0.55 }, { text: 'Juhu!', x: 34, y: 26, w: 32, tail: 0.4 }],
  },
  {
    scene: 'rim',
    caption: 'Cezar je izgubio okladu. A Cezar ne voli gubiti.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'cezar', x: 78 }],
    speech: [{ text: 'Jači su od ljudi? Neka to dokažu u Rimu, u dvanaest kušnji!', x: 100, y: 8, w: 78, tail: 0.05 }],
  },
  {
    scene: 'more',
    caption: 'Putovanje se nastavlja prema srcu Carstva.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Smjer: Rim!', x: 152, y: 14, w: 58, tail: 0.08 }, { text: 'Bar tamo znaju kuhati.', x: 6, y: 12, w: 60, tail: 0.85 }],
  },
];

export const ROME_INTRO: Panel[] = [
  {
    scene: 'forum',
    caption: 'Vječni grad! Junaci stižu na Forum, a s njima i cijela gomila znatiželjnika.',
    art: [{ name: 'cipres-0', x: 196 }, { name: 'kip', x: 162 }],
    heroes: [{ hero: 'xiretsa', x: 88, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 46 }],
    speech: [{ text: 'Vječni grad. Zašto onda svi žure?', x: 92, y: 10, w: 72, tail: 0.1 }, { text: 'Miriše na kobasice!', x: 6, y: 24, w: 56, tail: 0.6 }],
  },
  {
    scene: 'rim',
    caption: 'Cezar ima plan: kušnje koje nijedan čovjek ne može proći.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'cezar', x: 78 }],
    speech: [{ text: 'Samo bi bogovi prošli svih dvanaest. A ti niste bogovi. Oni su... gladni.', x: 100, y: 6, w: 82, tail: 0.05 }],
  },
  {
    scene: 'forum',
    caption: 'Pravila objašnjava carski pisar Brojilo, koji sve zapisuje. Baš sve.',
    art: [{ name: 'pisar', x: 154, flip: true }, { name: 'stup-lomljen-0', x: 196 }],
    heroes: [{ hero: 'xiretsa', x: 80 }, { hero: 'xilebo', x: 40 }],
    speech: [{ text: 'Svaka kušnja ima svoje pravilo. Čitajte putokaze! I ne dirajte guske. Osim kad treba.', x: 88, y: 4, w: 108, tail: 0.6 }],
  },
  {
    scene: 'forum',
    caption: 'Ako prođu, Cezar mora pred cijelim gradom priznati da su jači od ljudi.',
    art: [{ name: 'cipres-1', x: 22 }],
    heroes: [{ hero: 'xiretsa', x: 92, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 142 }],
    speech: [{ text: 'Dvanaest kušnji? Bit ćemo gotovi do ručka!', x: 34, y: 14, w: 78, tail: 0.6 }, { text: 'Do kojeg ručka? Ima ih više.', x: 134, y: 12, w: 70, tail: 0.15 }],
  },
];

export const ROME_OUTRO: Panel[] = [
  {
    scene: 'arena',
    caption: 'Kolos se rasuo u hrpu zupčanika. Arena je na trenutak zanijemjela, a onda...',
    art: [{ name: 'kolos-saka', x: 138 }, { name: 'stup-lomljen-0', x: 172 }, { name: 'kolos-saka', x: 200, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 78, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 40, arms: [0.1, -1.9] }],
    speech: [{ text: 'ŽIVJELI XIRETSA I XILEBO!', x: 24, y: 8, w: 92, tail: 0.9 }],
  },
  {
    scene: 'rim',
    caption: 'Dogovor je dogovor, čak i za Cezara.',
    art: [{ name: 'stup', x: 24 }, { name: 'cezar', x: 70 }, { name: 'pisar', x: 168, flip: true }],
    speech: [{ text: 'Dobro. Možda ste... malo jači od ljudi. Malo!', x: 84, y: 6, w: 64, tail: 0.02 }, { text: 'Zapisano, Cezare.', x: 146, y: 24, w: 56, tail: 0.4 }],
  },
  {
    scene: 'forum',
    caption: 'Na Forumu ih čeka glasnik s pismom iz magle.',
    art: [{ name: 'pisar', x: 158, flip: true }, { name: 'pismo', x: 122, y: 98 }],
    heroes: [{ hero: 'xiretsa', x: 80 }, { hero: 'xilebo', x: 40 }],
    speech: [{ text: 'Tvoj rođak iz Britanije piše: Rimljani su pred vratima, a napitka nema!', x: 84, y: 5, w: 112, tail: 0.65 }],
  },
  {
    scene: 'more',
    caption: 'Put vodi preko mora, s cijelom bačvom napitka.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Smjer: Britanija!', x: 150, y: 14, w: 60, tail: 0.08 }, { text: 'Čujem da tamo sve kuhaju.', x: 6, y: 12, w: 62, tail: 0.85 }],
  },
];

export const BRITAIN_INTRO: Panel[] = [
  {
    scene: 'selo',
    caption: 'Na putu prema sjeveru junaci svraćaju kući. Čudomiks je skuhao napitak za cijelo jedno selo.',
    art: [{ name: 'druid', x: 158, flip: true }, { name: 'bacva', x: 118 }],
    heroes: [{ hero: 'xiretsa', x: 80 }, { hero: 'xilebo', x: 40, arms: [-1.2, -1] }],
    speech: [{ text: 'Odnesite ovu bačvu mom prijatelju Čajomiru. I ne piti putem!', x: 104, y: 5, w: 96, tail: 0.55 }, { text: 'Ni gutljaj?', x: 12, y: 26, w: 40, tail: 0.6 }],
  },
  {
    scene: 'litice',
    caption: 'Britansko selo opsjedaju Rimljani, a rođak Čajomir ih drži podalje samo uljudnošću.',
    art: [{ name: 'cajomir', x: 72 }, { name: 'ovca', x: 184 }],
    speech: [{ text: 'Oprostite, gospodo, opsada je tek nakon čaja. Izvolite u red.', x: 96, y: 10, w: 92, tail: 0.04 }],
  },
  {
    scene: 'britselo',
    caption: 'No na obali vreba glavni carinik Grabežije, koji zaplijeni sve što se kotrlja.',
    art: [{ name: 'carinik', x: 70 }, { name: 'sanduci', x: 160 }, { name: 'sir', x: 194 }],
    speech: [{ text: 'Bačva? Porez na bačvu! Porez na obruče! Porez na porez!', x: 100, y: 8, w: 88, tail: 0.04 }],
  },
  {
    scene: 'more',
    caption: 'Xilebo nosi bačvu, a Xiretsa krči put.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Čuvaj je kao oko u glavi!', x: 150, y: 12, w: 60, tail: 0.08 }, { text: 'Kao ručak. To je ozbiljnije.', x: 6, y: 12, w: 62, tail: 0.85 }],
  },
];

export const BRITAIN_OUTRO: Panel[] = [
  {
    scene: 'britselo',
    caption: 'Grabežije sjedi u hrpi vlastite zaplijenjene robe.',
    art: [{ name: 'gomila', x: 166 }, { name: 'carinik', x: 160, y: 72, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 80, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 40 }],
    speech: [{ text: 'Porez na... poraz?', x: 66, y: 8, w: 60, tail: 0.9 }],
  },
  {
    scene: 'litice',
    caption: 'Selo je popilo napitak iz čajnih šalica, a Rimljani su odletjeli natrag preko mora.',
    art: [{ name: 'cajomir', x: 158, flip: true }, { name: 'bacva', x: 122 }, { name: 'ovca', x: 194 }],
    heroes: [{ hero: 'xiretsa', x: 82 }, { hero: 'xilebo', x: 42, arms: [0.1, -1.9] }],
    speech: [{ text: 'Izvrsno, dragi moji. Čaj će biti točno u pet.', x: 100, y: 6, w: 84, tail: 0.65 }, { text: 'A ručak?', x: 22, y: 24, w: 36, tail: 0.5 }],
  },
  {
    scene: 'rim',
    caption: 'Kad je Cezar čuo vijesti, promijenio je plan.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'cezar', x: 78 }],
    speech: [{ text: 'Bez druida nema napitka. Dovedite mi druida!', x: 100, y: 10, w: 78, tail: 0.05 }],
  },
  {
    scene: 'selo',
    caption: 'U selu junake čeka hladan kotao. Čudomiks je nestao!',
    art: [{ name: 'koliba-0', x: 176 }, { name: 'kotao', x: 122 }],
    heroes: [{ hero: 'xiretsa', x: 74, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 36 }],
    speech: [{ text: 'Tragovi vode prema moru. Za njima!', x: 84, y: 14, w: 80, tail: 0.05 }],
  },
];

export const AMERICA_INTRO: Panel[] = [
  {
    scene: 'paluba',
    caption: 'Druida su po Cezarovoj narudžbi oteli gusari kapetana Crnozuba.',
    art: [{ name: 'kapetan', x: 72 }, { name: 'druid', x: 168, flip: true }, { name: 'uzad', x: 122 }],
    speech: [{ text: 'Kuhaj napitak, starče! Cezar plaća zlatom.', x: 92, y: 6, w: 70, tail: 0.04 }, { text: 'Bez mrkve? Nikada!', x: 150, y: 24, w: 58, tail: 0.4 }],
  },
  {
    scene: 'more',
    caption: 'Junaci kreću za njima, ravno u najveću oluju stoljeća.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Vidim njihova jedra!', x: 152, y: 12, w: 56, tail: 0.08 }, { text: 'A ja vidim jako mokar oblak.', x: 6, y: 12, w: 62, tail: 0.85 }],
  },
  {
    scene: 'obala',
    caption: 'Oluja ih baca na obalu koju nijedna njihova karta ne poznaje. Ali ondje žive ljudi koji imaju bolje karte.',
    art: [{ name: 'vodicica', x: 152, flip: true }, { name: 'kanu', x: 194 }],
    heroes: [{ hero: 'xiretsa', x: 82 }, { hero: 'xilebo', x: 42 }],
    speech: [{ text: 'Ja sam Mika, vodičica. Vaši gusari kradu i naše kanue. Idemo zajedno.', x: 86, y: 5, w: 104, tail: 0.6 }],
  },
  {
    scene: 'obala',
    caption: 'Mika crta put: kroz šumu, niz brzake, preko prerije i planina, do skrivenog tabora.',
    art: [{ name: 'vodicica', x: 60 }, { name: 'duga-kuca', x: 168 }],
    speech: [{ text: 'Lijane drže, trupci tonu, a bizone se ne gura. Zapamtite?', x: 82, y: 6, w: 96, tail: 0.02 }],
  },
];

export const AMERICA_OUTRO: Panel[] = [
  {
    scene: 'paluba',
    caption: 'Crnozub je otplivao za svojim šeširom, a druid je napokon slobodan.',
    art: [{ name: 'druid', x: 160, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 86, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 44, arms: [0.1, -1.9] }],
    speech: [{ text: 'Napokon! Njihova je juha bila stravična.', x: 108, y: 8, w: 84, tail: 0.6 }],
  },
  {
    scene: 'obala',
    caption: 'Mikin narod priređuje gozbu. Čudomiks prvi put zapisuje tuđi recept.',
    art: [{ name: 'vodicica', x: 150, flip: true }, { name: 'druid', x: 188, flip: true }, { name: 'susena-riba', x: 112 }],
    heroes: [{ hero: 'xiretsa', x: 74 }, { hero: 'xilebo', x: 36, arms: [-1.2, -1] }],
    speech: [{ text: 'Vratite se kad god želite. Put sada znate.', x: 96, y: 5, w: 88, tail: 0.6 }, { text: 'Zbog ribe sigurno!', x: 6, y: 24, w: 54, tail: 0.6 }],
  },
  {
    scene: 'palaca',
    caption: 'Kod kuće ih čeka hitna poruka. Pečat je Kleopatrin.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'kleopatra', x: 84 }],
    speech: [{ text: 'Saboteri su se vratili! I ovaj put dolaze noću.', x: 106, y: 10, w: 78, tail: 0.04 }],
  },
  {
    scene: 'more',
    caption: 'Kurs je poznat, a noć je dugačka.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Opet Egipat!', x: 152, y: 14, w: 52, tail: 0.08 }, { text: 'Opet pijesak u bradi.', x: 6, y: 12, w: 60, tail: 0.85 }],
  },
];

export const NIGHT_INTRO: Panel[] = [
  {
    scene: 'gradiliste',
    caption: 'Egipat noću. Svjetla na gradilištu gase se jedno po jedno.',
    art: [{ name: 'nacrtis', x: 150, flip: true }, { name: 'drvenarija', x: 192 }],
    heroes: [{ hero: 'xiretsa', x: 84 }, { hero: 'xilebo', x: 44 }],
    speech: [{ text: 'Opet oni! Samo sad dolaze po mraku, a ja se bojim mraka!', x: 88, y: 6, w: 100, tail: 0.6 }],
  },
  {
    scene: 'palaca',
    caption: 'Kleopatra i Cezar opet su se okladili: ako palača dočeka zoru, Cezar priznaje poraz.',
    art: [{ name: 'stup', x: 24 }, { name: 'kleopatra', x: 72 }, { name: 'cezar', x: 162, flip: true }],
    speech: [{ text: 'Do zore, Cezare. Ni sat manje.', x: 84, y: 8, w: 62, tail: 0.04 }, { text: 'Noć je duga, draga moja.', x: 142, y: 26, w: 58, tail: 0.4 }],
  },
  {
    scene: 'grobnica',
    caption: 'Saboteri se skrivaju u staroj piramidi. A ona ima svoje stanare.',
    art: [{ name: 'sarkofag', x: 60 }, { name: 'sarkofag', x: 160 }, { name: 'baklja', x: 110 }],
    heroes: [{ hero: 'xiretsa', x: 94 }, { hero: 'xilebo', x: 132 }],
    speech: [{ text: 'Čuješ li ti to šuškanje?', x: 16, y: 10, w: 62, tail: 0.95 }, { text: 'To je moj trbuh. Mislim.', x: 134, y: 12, w: 62, tail: 0.1 }],
  },
  {
    scene: 'grobnica',
    caption: 'Pravilo noći je jednostavno: upali sve što se može upaliti.',
    art: [{ name: 'baklja', x: 40 }, { name: 'zrcalo', x: 172, y: 80 }, { name: 'kristal-da', x: 196 }],
    heroes: [{ hero: 'xiretsa', x: 86, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 128 }],
    speech: [{ text: 'Baklje, zrcala, kristali. Idemo do zore!', x: 76, y: 10, w: 84, tail: 0.15 }],
  },
];

export const NIGHT_OUTRO: Panel[] = [
  {
    scene: 'gradiliste',
    caption: 'Tvrđava se raspala u hrpu dasaka. Nacrtis ih je odmah izmjerio.',
    art: [{ name: 'nacrtis', x: 150, flip: true }, { name: 'gradnja-1', x: 190 }],
    heroes: [{ hero: 'xiretsa', x: 86, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 46 }],
    speech: [{ text: 'Odlično drvo! Od ovoga će biti još jedan kat!', x: 92, y: 8, w: 92, tail: 0.6 }],
  },
  {
    scene: 'palaca',
    caption: 'Sunce je izašlo, a palača stoji. Cezar je po drugi put izgubio istu okladu.',
    art: [{ name: 'stup', x: 24 }, { name: 'kleopatra', x: 72 }, { name: 'cezar', x: 162, flip: true }],
    speech: [{ text: 'Dobro jutro, Cezare!', x: 84, y: 8, w: 56, tail: 0.04 }, { text: 'Dobro? Za koga?', x: 146, y: 24, w: 52, tail: 0.4 }],
  },
  {
    scene: 'selo',
    caption: 'Kod kuće ih dočekuje loša vijest sa sjevera.',
    art: [{ name: 'druid', x: 156, flip: true }, { name: 'pismo', x: 118, y: 98 }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 38 }],
    speech: [{ text: 'Vikinzi su odveli tvog mladog rođaka! Čuli su da pravi najbolje zmajeve od platna na svijetu.', x: 78, y: 3, w: 124, tail: 0.6 }],
  },
  {
    scene: 'more',
    caption: 'Obucite nešto toplo.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Smjer: sjever!', x: 152, y: 14, w: 54, tail: 0.08 }, { text: 'Tamo juha barem ostane hladna.', x: 6, y: 10, w: 64, tail: 0.85 }],
  },
];

export const NORTH_INTRO: Panel[] = [
  {
    scene: 'snijeg',
    caption: 'Mladi Drhtimir pravi najbolje zmajeve od platna na svijetu. I boji se baš svega, a najviše visine.',
    art: [{ name: 'drhtimir', x: 76 }, { name: 'zmaj-stalak', x: 132 }, { name: 'snjezna-jela-0', x: 190 }],
    speech: [{ text: 'Ja ih samo šivam! Lete neka drugi!', x: 92, y: 10, w: 84, tail: 0.04 }],
  },
  {
    scene: 'snijeg',
    caption: 'Poglavica Ledobrad želi flotom zmajeva pokoriti nebo. More mu je postalo dosadno.',
    art: [{ name: 'ledobrad', x: 66 }, { name: 'drakkar', x: 160 }],
    speech: [{ text: 'Šij, mali! Do proljeća hoću tisuću zmajeva!', x: 110, y: 6, w: 84, tail: 0.04 }],
  },
  {
    scene: 'snijeg',
    caption: 'Junake na obali dočekuje Sigrun, kapetanica koju je Ledobrad istjerao iz sela jer se smijala njegovoj bradi.',
    art: [{ name: 'sigrun', x: 154, flip: true }, { name: 'lomaca', x: 194 }],
    heroes: [{ hero: 'xiretsa', x: 82 }, { hero: 'xilebo', x: 42 }],
    speech: [{ text: 'Led je sklizak, sante pucaju, a brada mu je stvarno smiješna. Idemo!', x: 86, y: 4, w: 106, tail: 0.6 }],
  },
  {
    scene: 'snijeg',
    caption: 'Do tvrđave na litici vodi samo jedan put: kroz sve što Sjever ima.',
    art: [{ name: 'runski-kamen', x: 30 }, { name: 'snjesko', x: 186 }],
    heroes: [{ hero: 'xiretsa', x: 92, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 136 }],
    speech: [{ text: 'Za Drhtimira!', x: 52, y: 14, w: 56, tail: 0.65 }, { text: 'I za nešto toplo.', x: 134, y: 12, w: 60, tail: 0.1 }],
  },
];

export const NORTH_OUTRO: Panel[] = [
  {
    scene: 'snijeg',
    caption: 'Ledobrad je iz ledene vode izašao puno mirniji. I bez brade.',
    art: [{ name: 'sigrun', x: 156, flip: true }, { name: 'ploca-rupa', x: 104, y: 102 }],
    heroes: [{ hero: 'xiretsa', x: 66, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 28 }],
    speech: [{ text: 'Od danas selo vodim ja. Prvo pravilo: smijeh je dopušten!', x: 92, y: 6, w: 98, tail: 0.6 }],
  },
  {
    scene: 'snijeg',
    caption: 'A Drhtimir je napokon poletio. Doduše, slučajno.',
    art: [{ name: 'drhtimir', x: 112, y: 74 }, { name: 'zmaj-let', x: 112, y: 34 }],
    heroes: [{ hero: 'xiretsa', x: 58, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 164, flip: true }],
    speech: [{ text: 'Letim! Ne sviđa mi se! Ili... možda malo!', x: 134, y: 6, w: 76, tail: 0.05 }],
  },
  {
    scene: 'selo',
    caption: 'Kod kuće čeka poruka iz Olimpije, ukrašena lovorovim listom.',
    art: [{ name: 'druid', x: 156, flip: true }, { name: 'pismo', x: 118, y: 98 }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 38 }],
    speech: [{ text: 'Prijatelj vas zove na igre! Ali ondje je napitak zabranjen.', x: 86, y: 5, w: 104, tail: 0.6 }],
  },
  {
    scene: 'more',
    caption: 'Bez napitka? Bit će zanimljivo.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Smjer: Grčka!', x: 152, y: 14, w: 54, tail: 0.08 }, { text: 'Napokon toplo. I masline.', x: 6, y: 12, w: 62, tail: 0.85 }],
  },
];

export const GREECE_INTRO: Panel[] = [
  {
    scene: 'olimpija',
    caption: 'Kasnokles je najbrži trkač u Grčkoj. Nažalost, na svaku utrku stigne kad je već gotova.',
    art: [{ name: 'kasnokles', x: 156, flip: true }, { name: 'maslina-0', x: 196 }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 36 }],
    speech: [{ text: 'Stigli ste! Ili sam ja opet zakasnio?', x: 88, y: 8, w: 84, tail: 0.7 }],
  },
  {
    scene: 'olimpija',
    caption: 'Kralj je obećao da će pobjednik igara smjeti zaprositi princezu Taliju. Taliju nitko nije pitao.',
    art: [{ name: 'talija', x: 74 }, { name: 'postolje_pobjede', x: 158 }],
    speech: [{ text: 'Neka prosi. Odgovor je moj. I volim samo poštene.', x: 92, y: 6, w: 100, tail: 0.04 }],
  },
  {
    scene: 'olimpija',
    caption: 'Protiv njih je Varalikos, prvak kojeg još nitko nije uhvatio u varanju. Zato što potplaćuje suce.',
    art: [{ name: 'varalikos', x: 72 }, { name: 'vaza', x: 178 }],
    speech: [{ text: 'Malo ulja na stazu i zlato je moje!', x: 122, y: 8, w: 80, tail: 0.04 }],
  },
  {
    scene: 'olimpija',
    caption: 'Pravila su jasna: tko na natjecanju popije čarobni napitak, ispada.',
    art: [{ name: 'kasnokles', x: 176, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 92, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 40 }],
    speech: [{ text: 'Ništa zato. Imamo vježbu, ritam i brkove!', x: 78, y: 6, w: 84, tail: 0.2 }, { text: 'I ručak.', x: 8, y: 20, w: 44, tail: 0.6 }],
  },
];

export const GREECE_OUTRO: Panel[] = [
  {
    scene: 'olimpija',
    caption: 'Varalikosu su otpali kotači, štit i osmijeh. Suci su odjednom sve vidjeli.',
    art: [{ name: 'varalikos-stoji', x: 154, flip: true }, { name: 'lokva-ulja', x: 158, y: 101 }],
    heroes: [{ hero: 'xiretsa', x: 74, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 34 }],
    speech: [{ text: 'Tko je prolio ulje?! Aha. Ja.', x: 104, y: 8, w: 78, tail: 0.65 }],
  },
  {
    scene: 'olimpija',
    caption: 'Kasnokles je stigao na vlastito proglašenje. Samo malo prekasno.',
    art: [{ name: 'kasnokles', x: 66 }, { name: 'postolje_pobjede', x: 108 }, { name: 'talija', x: 156, flip: true }],
    speech: [{ text: 'Talija, bi li možda...', x: 6, y: 6, w: 58, tail: 0.9 }, { text: 'Bih. Ali prvo utrka do mora! Ja već trčim.', x: 118, y: 5, w: 90, tail: 0.4 }],
  },
  {
    scene: 'selo',
    caption: 'Kod kuće ih čeka Čajomirova poruka, mokra od kiše.',
    art: [{ name: 'druid', x: 156, flip: true }, { name: 'pismo', x: 118, y: 98 }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 38 }],
    speech: [{ text: 'Rimljani se opet iskrcavaju u Britaniji! A piše i da nema mlijeka za čaj.', x: 82, y: 4, w: 116, tail: 0.6 }],
  },
  {
    scene: 'more',
    caption: 'Prijatelje se ne ostavlja na kiši.',
    heroes: [{ hero: 'xiretsa', x: 139, y: 82, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 76, y: 82 }],
    art: [{ name: 'brod', x: 108, y: 110 }],
    speech: [{ text: 'Smjer: Britanija!', x: 150, y: 14, w: 60, tail: 0.08 }, { text: 'Opet kuhana mrkva...', x: 6, y: 12, w: 62, tail: 0.85 }],
  },
];

export const DEFENSE_INTRO: Panel[] = [
  {
    scene: 'litice',
    caption: 'Rimska flota opet stoji pred bijelim liticama. Ovaj put s generalom koji naređuje i kiši da pada.',
    art: [{ name: 'general', x: 66 }, { name: 'sator-rim', x: 168 }],
    speech: [{ text: 'Naređujem invaziju! I da mi netko donese suhe čarape!', x: 94, y: 6, w: 96, tail: 0.04 }],
  },
  {
    scene: 'britselo',
    caption: 'Čajomir drži crtu. Zasad uljudnošću, a kad to ne pomogne, kupusom.',
    art: [{ name: 'cajomir', x: 72 }, { name: 'naprava-kupus-1', x: 128 }, { name: 'plast', x: 186 }],
    speech: [{ text: 'Dobro došli natrag! Šalicu čaja ili katapult?', x: 92, y: 8, w: 88, tail: 0.04 }],
  },
  {
    scene: 'britselo',
    caption: 'Usput su sjevernjaci oteli njegova nećaka Keksimira, jer peče najbolje kekse na otoku.',
    art: [{ name: 'keksimir', x: 150, flip: true }, { name: 'stol-gostionica', x: 104 }],
    speech: [{ text: 'Mogli su samo zamoliti za recept!', x: 56, y: 10, w: 78, tail: 0.85 }],
  },
  {
    scene: 'litice',
    caption: 'Na plaži leži stara kožna lopta. Xilebo dobiva ideju.',
    art: [{ name: 'lopta', x: 118 }, { name: 'ovca', x: 188 }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 38, arms: [0.1, -1.9] }],
    speech: [{ text: 'Oni su legija. Mi smo momčad!', x: 12, y: 8, w: 78, tail: 0.35 }, { text: 'Tko je na golu?', x: 104, y: 22, w: 56, tail: 0.06 }],
  },
];

export const DEFENSE_OUTRO: Panel[] = [
  {
    scene: 'litice',
    caption: 'General je napustio brod, i to prvi. Zadnja naredba bila je: „Plivajte!“',
    art: [{ name: 'general', x: 158, flip: true }, { name: 'lopta', x: 116 }],
    heroes: [{ hero: 'xiretsa', x: 76, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 36 }],
    speech: [{ text: 'Naređujem da se ovo nije dogodilo!', x: 100, y: 6, w: 84, tail: 0.65 }],
  },
  {
    scene: 'britselo',
    caption: 'Keksimir je kod kuće, a pećnica ne staje. Kiša je napokon stala. Na pet minuta.',
    art: [{ name: 'cajomir', x: 160, flip: true }, { name: 'keksimir', x: 122, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 38, arms: [0.1, -1.9] }],
    speech: [{ text: 'Pobjedu slavimo točno u pet.', x: 124, y: 6, w: 76, tail: 0.5 }, { text: 'Keksi! Bitka se isplatila.', x: 6, y: 14, w: 74, tail: 0.4 }],
  },
  {
    scene: 'selo',
    caption: 'Kod kuće ih čeka putnica s druge strane svijeta, umorna i ozbiljna.',
    art: [{ name: 'druid', x: 156, flip: true }, { name: 'pismo', x: 118, y: 98 }],
    heroes: [{ hero: 'xiretsa', x: 78 }, { hero: 'xilebo', x: 38 }],
    speech: [{ text: 'Princeza s Dalekog istoka traži pomoć. Njezina majka carica je zatočena!', x: 82, y: 4, w: 116, tail: 0.6 }],
  },
  {
    scene: 'karta',
    caption: 'Najduži put dosad, i posljednji.',
    heroes: [{ hero: 'xiretsa', x: 92, arms: [0.2, -1.6] }, { hero: 'xilebo', x: 136 }],
    speech: [{ text: 'Smjer: Daleki istok!', x: 40, y: 12, w: 62, tail: 0.75 }, { text: 'Koliko je to ručkova daleko?', x: 130, y: 10, w: 76, tail: 0.1 }],
  },
];

export const EAST_INTRO: Panel[] = [
  {
    scene: 'istok',
    caption: 'Princeza Lian prešla je pola svijeta da nađe junake o kojima se priča od Nila do Temze.',
    art: [{ name: 'lian', x: 152, flip: true }, { name: 'deva', x: 192 }],
    heroes: [{ hero: 'xiretsa', x: 80 }, { hero: 'xilebo', x: 38 }],
    speech: [{ text: 'Vojskovođa Sivi Zmaj zatvorio je moju majku i uzeo prijestolje.', x: 84, y: 5, w: 100, tail: 0.65 }],
  },
  {
    scene: 'dvorana',
    caption: 'Sivi Zmaj nije sam. Netko mu je iz daleka poslao pismo, zlato i najjačeg borca kojeg ima.',
    art: [{ name: 'vojskovodja', x: 58 }, { name: 'brutalius', x: 158, flip: true }],
    speech: [{ text: 'Pozdrav od Cezara! Koga trebam zgnječiti?', x: 86, y: 5, w: 84, tail: 0.8 }],
  },
  {
    scene: 'rim',
    caption: 'Cezar je, naime, zaključio da je lakše osvojiti drugi kraj svijeta nego jedno malo selo.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'cezar', x: 84 }],
    speech: [{ text: 'Tako daleko me ona dvojica sigurno neće naći.', x: 106, y: 10, w: 80, tail: 0.05 }],
  },
  {
    scene: 'istok',
    caption: 'Put vodi kroz pustinju, bambus, grad lampiona i preko najdužeg zida na svijetu.',
    art: [{ name: 'lian', x: 172, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 96, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 46 }],
    speech: [{ text: 'Našli smo ga i dalje od ovoga!', x: 92, y: 8, w: 70, tail: 0.1 }, { text: 'Čime se ondje jede? Štapićima? Oboma?', x: 6, y: 10, w: 76, tail: 0.5 }],
  },
];

export const EAST_OUTRO: Panel[] = [
  {
    scene: 'dvorana',
    caption: 'Sivi Zmaj i Brutalius ostali su bez daha, bez vojske i, na trenutak, bez sluha.',
    art: [{ name: 'vojskovodja', x: 170, flip: true }, { name: 'gong-0', x: 112 }],
    heroes: [{ hero: 'xiretsa', x: 74, arms: [0.2, -1.9] }, { hero: 'xilebo', x: 34 }],
    speech: [{ text: 'Što kažeš?! Ne čujem te od pobjede!', x: 64, y: 6, w: 84, tail: 0.15 }],
  },
  {
    scene: 'dvorana',
    caption: 'Carica je opet na prijestolju, a Lian uz nju. Prvi ukaz: vatromet, i to namjerno.',
    art: [{ name: 'prijestolje', x: 172 }, { name: 'carica', x: 142, flip: true }, { name: 'lian', x: 100, flip: true }],
    heroes: [{ hero: 'xiretsa', x: 62 }, { hero: 'xilebo', x: 26 }],
    speech: [{ text: 'Carstvo vam duguje slobodu. I ručak od devet slijedova.', x: 80, y: 4, w: 106, tail: 0.55 }],
  },
  {
    scene: 'rim',
    caption: 'Vijest je stigla i do Rima. Cezar je dugo gledao u kartu svijeta, a onda je smotao.',
    art: [{ name: 'stup', x: 24 }, { name: 'stup', x: 194 }, { name: 'cezar', x: 84 }, { name: 'pisar', x: 158, flip: true }],
    speech: [{ text: 'Piši: ostavite ono malo selo na miru. Molim.', x: 98, y: 8, w: 92, tail: 0.05 }],
  },
  {
    scene: 'selo',
    caption: 'A u malom selu, oko jednog dugog stola, sjeli su prijatelji sa svih strana svijeta.',
    art: [{ name: 'cajomir', x: 18 }, { name: 'sigrun', x: 46 }, { name: 'vodicica', x: 173, flip: true }, { name: 'lian', x: 200, flip: true }, { name: 'stol-gostionica', x: 109, y: 100 }],
    heroes: [{ hero: 'xiretsa', x: 72 }, { hero: 'xilebo', x: 146, flip: true, arms: [0.1, -1.9] }],
    speech: [{ text: 'Napokon. Ručak.', x: 112, y: 8, w: 58, tail: 0.5 }],
  },
  {
    scene: 'selo',
    caption: 'Kraj. Hvala na trčanju, skakanju i svim ručkovima!',
    art: [{ name: 'druid', x: 170, flip: true }, { name: 'kotao', x: 134 }, { name: 'koliba-0', x: 28 }],
    heroes: [{ hero: 'xiretsa', x: 102, arms: [-2.4, -2.4] }, { hero: 'xilebo', x: 64, arms: [-2.2, -2.2] }],
    speech: [{ text: 'A sada, na red su svi amuleti!', x: 66, y: 8, w: 84, tail: 0.35 }],
  },
];
