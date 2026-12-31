# Xiretsa i Xilebo: Put oko starog svijeta

2D platformer u pregledniku (Phaser 4, TypeScript, Vite). Cijeli opis igre je u `Xiretsa_i_Xilebo_prompt.md`.

**Stanje: svih devet svjetova je napravljeno.** Prolog, Egipat, Rim, Britanija, Amerika, Egipat noću, Sjever, Grčka, druga obrana Britanije i Daleki istok sa završetkom priče.

## Pokretanje

Potreban je [Node.js](https://nodejs.org) 22 ili noviji.

```
npm install
npm run dev
```

Otvori http://localhost:5173. Za igru na mobitelu spoji ga na isti Wi-Fi i otvori adresu koju Vite ispiše uz „Network“.

| Naredba | Što radi |
|---|---|
| `npm test` | testovi kretanja, borbe, trgovine, novčića, spremanja i prolaza cijelog levela |
| `npm run build` | provjera tipova i gotova igra u mapi `dist` |
| `npm run objavi` | gradi igru i objavljuje je na web stranici (grana `gh-pages`) |
| `npm run levels` | ponovno gradi levele svih svjetova iz `tools/levels` (ručno uređene preskače) |

## Kontrole

Zadane tipke; sve se mogu promijeniti u igri, pod „Kontrole“.

| Radnja | Tipkovnica i miš | Mobitel | Gamepad |
|---|---|---|---|
| Kretanje | A/D ili ← → | strelice lijevo | lijeva gljivica |
| Skok | razmak, W ili ↑ | strelica gore, između lijeve i desne | A |
| Udarac (Xiretsa mač, Xilebo šake) | lijevi klik, F ili J | mač ili šaka | X |
| Posebna moć | E, S ili ↓ | „Moć“ | B |
| Promjena junaka | Q ili Tab | lice junaka | Y |
| Pauza | Esc ili P | ikona gore | Start |

Posebna moć: **Xiretsa** kliže. **Xilebo** na tlu zaleti šake u zid, a u zraku njima udari o tlo. Kamen gura običnim hodom.

## Gdje je što

- `src/config/balance.ts`: brzine, skokovi i ostale vrijednosti
- `src/config/story.ts`: sličice i tekst priče
- `src/systems/trials.ts` i `src/entities/TrialView.ts`: pravila rimskih kušnji i njihov prikaz
- `src/systems/frost.ts` i `src/entities/FrostView.ts`: led, zmajevi i sige (Svijet 6)
- `src/systems/games.ts` i `src/entities/GamesView.ts`: skok udalj, disk, plivanje i utrka (Svijet 7); `src/entities/Chariot.ts` i `src/art/horse.ts`: živa dvokolica s konjima
- `src/systems/defense.ts` i `src/entities/DefenseView.ts`: lopta, naprave, blato i pokretni mostovi (Svijet 8)
- `src/systems/east.ts` i `src/entities/EastView.ts`: bambus, bubnjevi, krovovi i gong (Svijet 9)
- `src/systems/traps.ts` i `src/entities/NightView.ts`: baklje, zrcala, zamke, obrana gradilišta i mrak (Svijet 5)
- `src/systems/lianas.ts`: lijane i brodska užad (Svijet 4)
- `src/systems/barrel.ts`: bačva iz Svijeta 3 (nošenje, bacanje, oštećenja)
- `tools/levels/egipat.mjs`, `rim.mjs`, `britanija.mjs`, `amerika.mjs`, `noc.mjs`, `sjever.mjs`, `grcka.mjs`, `obrana.mjs`, `istok.mjs`: opisi levela od kojih `npm run levels` slaže Tiled JSON
- `src/config/balance.ts`: `POT` (napitak iz vrča), `hardness` (težina od početka do kraja svijeta), `toughness` (izdržljivost neprijatelja po svjetovima), `TRIALS`, `KOLOS`, `BARREL`, `CARINIK`
- `src/config/music.ts`: skladbe zapisane notama; `src/systems/music.ts` ih svira
- `src/config/controls.ts`: zadane tipke
- `src/systems/fullscreen.ts` i `public/igra.webmanifest`: cijeli zaslon i instalacija na početni zaslon mobitela
- `src/systems/quality.ts`: spušta razlučivost ako uređaj ne stiže 60 sličica
- `src/config/theme.ts`: boje svijeta
- `src/art`: svi crteži, piksel po piksel (`props.ts` predmeti i biljke, `palette.ts` boje). Crtež se izradi tek kad prvi put zatreba
- `src/config/economy.ts`: cijene i učinci iz trgovine
- `src/systems/save.ts`: spremanje u pregledniku, s provjerom i kopijom
- `src/systems/enemies.ts`: ponašanje neprijatelja (vrijednosti su u `balance.ts`)
- `src/config/worlds.ts`: popis svjetova i levela, redoslijed i trgovine
- `src/systems/platforms.ts`, `src/systems/boss.ts`: skele, dizala, krokodili i boss
- `tools/levels/egipat.mjs`: od kojih se dijelova sastoji koji level
- `tests/solver.ts`: računalni igrač koji traži put kroz level
- `src/systems/world.ts`: pravila igre, bez Phasera (zato ih testovi mogu izvoditi)
- `src/systems/pixel.ts`: slaže junaka od dijelova i drži mrežu piksela pravilnom
- `src/systems/terrain.ts`: crtanje terena i pozadine iz podataka levela
- `src/entities/HeroView.ts`: animacija junaka
- `src/scenes`, `src/ui`: Phaser scene, izbornici i dodirni gumbi
- `public/levels`: leveli; `public/assets/plocice.png` služi samo za prikaz u Tiledu

## Izgled

Svijet je pixel-art koji nastaje u kodu pri pokretanju; veličinu piksela određuje `PIXEL` u `balance.ts`. Likovi su crtani SVG dijelovi iz `public/assets/likovi`, koji se u igri slažu, okreću i pretvaraju u dvostruko sitnije piksele (`HERO_PIXEL`). Sa svijetom ih spajaju obojena kontura, isto svjetlo, sjena i trava preko čizama. Svjetlo uvijek dolazi odozgo slijeva.

## Uređivanje levela

Otvori `public/levels/probni-level.json` u programu [Tiled](https://www.mapeditor.org). Pločica je 64 × 64 px.

- Sloj `teren`: 1 i 2 tlo, 3 jednosmjerna polica. Sloj `pozadina`: 4 unutrašnjost prolaza.
- Sloj `objekti`, polje *Class/Type*: `spawn`, `goal`, `checkpoint`, `sign` (svojstvo `tekst`), `wall` (napukli zid), `floor` (napukli pod), `vine` (trnje), `pot`, `block` (kamen), `lever` i `gate` (povezuje ih isto svojstvo `key`), `hut`, `talk` (svojstva `tko` i `tekst`), `enemy` (svojstvo `vrsta`: `legionar`, `stitonosa` ili `bacac`, i `domet` u pločicama), `coin` (najviše 100), `amulet` (najviše 3), `potion`, `rock` (puca samo s napitkom), `platform` (svojstvo `vrsta`: `skela`, `splav`, `dizalo`, `trosna`, `tenda` ili `krokodil`; `dx` i `dy` su put u pločicama, `brzina`, `nacin`: `stalno`, `teret` ili `poluga`), `plate` (postolje za kamen) i `arena` (otvaraju `gate` s istim `key`). Svojstva mape: `tema` (`selo`, `nil`, `dan`, `trznica`, `oluja`, `sumrak`, `noc`, `zora`) i `vjetar`. Svojstvo mape `nagrada` je jednokratna nagrada. Broj (ID) novčića pamti se u spremljenom napretku, pa postojeće novčiće radije pomiči nego briši i crtaj iznova.
- U tekst putokaza možeš staviti `{kretanje}`, `{skok}`, `{napad}`, `{moc}`, `{zamjena}`; igra upisuje tipke uređaja na kojem se igra.

## Pravila

- Kontrolna točka vraća sva srca. Udarac i pad u vodu skidaju po jedno. Pad vraća na zadnju kontrolnu točku, a tko ostane bez srca kreće cijeli level ispočetka. Skupljeno ostaje.
- Skok na glavu ne djeluje na neprijatelje sa šljemom; za njih treba mač, šaka ili posebna moć.
- Cilj vrijedi tek kad su pobijeđeni svi neprijatelji u zadnjem dijelu levela. Broj preostalih piše na vrhu zaslona.
- Leveli se otključavaju redom. Svijet ima 9 levela i bossa, kako su navedeni u dokumentu igre.
- Trgovina se otvara nakon prologa, nakon 6. levela i nakon bossa; otad je dostupna s karte.
- Ako promijeniš level u Tiledu, pokreni `npm test`: računalni igrač provjerit će može li se još proći. Prati putne točke iz `tests/routes`, pa ih kod veće promjene treba prilagoditi.

## Provjera na mobitelu

1. Računalo i mobitel spoji na isti Wi-Fi i pokreni `npm run dev`.
2. Na mobitelu otvori adresu koju Vite ispiše uz „Network“.
3. U „Postavke“ uključi „Brojač sličica u sekundi“. Cilj je oko 60; ako igra dulje ne stiže, sama spusti razlučivost.

## Sljedeće: proba i dodaci

Odigrati svjetove 4–9, popraviti što zapne, zatim dodati nagrade za amulete i ostale dodatke. Popis svega što još treba je u [biljeske.md](biljeske.md).
