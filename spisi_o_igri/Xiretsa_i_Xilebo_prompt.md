# Xiretsa i Xilebo: Put oko starog svijeta

> **Kako koristiti:** otvori prazan folder u VS Codeu, pokreni AI asistenta za kodiranje i zalijepi sve ispod crte. Radite fazu po fazu i svaku isprobaj prije sljedeće.

---

## 1. Tvoja uloga i cilj

Ti si iskusan dizajner i programer 2D igara. Napravi **originalni 2D platformer** u klasičnom stilu skakanja i skupljanja: trčanje s lijeva na desno, skakanje po platformama i neprijateljima, skrivene tajne i boss na kraju svakog svijeta.

Cijeli kod piše se i uređuje u **VS Codeu**. Sav tekst u igri je na hrvatskom.

**Originalnost:** grafika, leveli, dijalozi, glazba i zvukovi moraju biti vlastiti.

## 2. Junaci

Igrač u svakom trenutku **mijenja junaka** jednom tipkom. Zdravlje, novčići i upgradeovi su zajednički.

| | **Xiretsa (muski lik)** | **Xilebo (muski lik)** |
|---|---|---|
| Građa | malen i hitar | veliki snažan junak s golemim trbuhom |
| Izgled | krilatim šljem, žuti čuperak i brkovi, crna tunika i crvene hlače, torbica s napitcima | obrijana glava, riđa kovrčava brada, prsluk sa plavim i bijelim šarama, široki zeleni pojas |
| Narav | dosjetljiv, nestrpljiv | dobroćudan, stalno gladan |
| Posebne moći | dvostruki skok, klizanje kroz uske prolaze | razbijanje zidova, udarac o tlo, guranje teških predmeta |

Leveli moraju tražiti obojicu: visoke police i uske tunele za Xiretsu, pukotine u zidu i teške poluge za Xilebu.

## 3. Mehanike

### Osnovno
- Kretanje s ubrzanjem, skok čija visina ovisi o trajanju pritiska.
- Kratko dopušteno zakašnjenje skoka nakon ruba ("coyote time") i pamćenje skoka pritisnutog malo prerano.
- Napad mačem i skok na neprijatelja.
- Početno zdravlje: **3 srca**. Kontrolna točka na sredini svakog levela.
- Novčići (**sesterciji**): najviše 100 po levelu. Tri skrivena amuleta po levelu otključavaju bonus sadržaj.

### Čarobni napitak
- Skuplja se iz glinenih bočica, može ga koristiti samo Xiretsa. **Junak ne postaje veći.**
- 12 sekundi: dvostruka snaga, 25 % veća brzina, razbijanje kamenih blokova, neprijatelji odlijeću na dodir.
- Vizualno: zlatni sjaj, trag čestica, posebna melodija, mjerač koji se prazni.
- Ne spašava od pada u provaliju.

### Upgradeovi
Trgovina se otvara **nakon svakih 6 levela**. Svijet ima 12 levela, pa to pada na sredinu svijeta i odmah nakon bossa. Igrač tako dobiva nagradu dvaput po svijetu.

| Upgrade | Učinak po stupnju | Cijene stupnjeva 1–5 |
|---|---|---|
| **Mač** | +1 šteta (s 1 na 6) | 150, 300, 500, 750, 1100 |
| **Oklop** | 1.–5. stupanj: svaki 6., 5., 4., 3., odnosno 2. udarac ne skida srce | 150, 300, 500, 750, 1100 |
| **Zdravlje** | +1 srce (s 3 na 8) | 100, 200, 350, 500, 700 |

- Sve zajedno stoji 7450 sestercija. Boss donosi još 200.
- Igrač koji skupi oko 70 % novčića (oko 8100 ukupno) može do kraja kupiti sve.
- Ponovno igranje levela ne daje već skupljene novčiće.
- Zdravlje i oštrinu neprijatelja uravnoteži tako da se igra može završiti i bez savršene kupnje.

## 4. Struktura igre

- **9 svjetova po 12 levela = 108 levela.** Leveli 1–11 su obični, 12. je **boss**.
- Raspored u svijetu: 1–3 uvode novu mehaniku, 4–7 je razvijaju, 8–11 je kombiniraju, 12 je ispit.
- Trajanje običnog levela: 3–5 minute.
- Prije svakog svijeta i nakon bossa ide kratka originalna priča u 4–7 sličica, koja se može preskočiti.
- Karta svijeta prikazuje put junaka od sela do Dalekog istoka.
- Svaki boss ima 3 faze, jasne najave napada i kontrolnu točku prije borbe.

## 5. Svjetovi

Junaci kreću iz svog malog sela, a druid Čudomiks im kuha napitak. Cezar je stalni protivnik.

### Svijet 1: Egipat, palača na rok
**Misija:** pomoći očajnom arhitektu da na vrijeme sagradi palaču za Kleopatru.
**Nova mehanika:** pokretne skele, dizala i blokovi koje treba dovesti na mjesto.
**Leveli:** 1 Luka na Nilu · 2 Kamenolom · 3 Splavi među krokodilima · 4 Skele · 5 Pješčana oluja · 6 Sabotirano gradilište · 7 Tržnica tkanina · 8 Legija na vratima · 9 Zadnja noć gradnje
**Boss:** *Zavidni nadzornik* na drvenom stroju za dizanje kamena.

### Svijet 2: Rim, dvanaest kušnji
**Misija:** Cezar traži dokaz da su junaci jači od ljudi, poput bogova. Moraju proći 12 kušnji.
**Nova mehanika:** svaka kušnja ima vlastito pravilo.
**Leveli (kušnje):** 1 Utrka po akvaduktu · 2 Zagonetka mozaika · 3 Odbjegle guske na Forumu · 4 Parne kupelji · 5 Svjetiljka koju vjetar ne smije ugasiti · 6 Labirint skladišta · 7 Penjanje na slavoluk · 8 Zvona u ritmu + noćna straža · 9 Kola kroz katakombe + rušenje opsadne kule
**Boss (12. kušnja):** *Mehanički kolos* u areni.

### Svijet 3: Britanija, bačva preko mora
**Misija:** odnijeti bačvu napitka rođaku preko mora i pomoći Britancima protiv Rimljana.
**Nova mehanika:** bačva koju treba nositi i štititi.
**Leveli:** 1 Prijelaz kanala · 2 Bijele litice · 3 Magleni putovi · 4 Krovovi Londiniuma · 5 Rimsko skladište · 6 Potjera kolima · 7 Podzemne tamnice · 8 Splavarenje Temzom · 9 Opsjednuto selo
**Boss:** *Carinik Grabežije* koji baca zaplijenjene predmete.

### Svijet 4: Amerika, s onu stranu oceana
**Misija:** spasiti otetog druida. Oluja junake baca preko oceana među domorodačke narode.
**Nova mehanika:** vjetar, liane i riječne struje.
**Leveli:** 1 Potjera morem · 2 Oluja · 3 Nepoznata obala · 4 Velika šuma · 5 Brzaci · 6 Prerija u trku · 7 Kanjon · 8 Planinski prijelaz · 9 Skriveni tabor otmičara
**Boss:** *Kapetan otmičara* na brodu koji se ljulja.
**Napomena:** domorodačke likove prikaži s poštovanjem, kao saveznike, bez karikatura.

### Svijet 5: Egipat, noć sabotera
**Misija:** ponovno obraniti gradnju palače i pomoći kraljici da dobije okladu s Cezarom.
**Nova mehanika:** mrak, baklje, zamke i obrana gradilišta. Neka se jasno razlikuje od Svijeta 1.
**Leveli:** 1 Noćna pustinja · 2 Ulaz u piramidu · 3 Dvorana zamki · 4 Zrcala i svjetlo · 5 Bijeg iz zatočeništva · 6 Podzemna rijeka · 7 Kiša kamenja · 8 Lov na katapulte · 9 Obrana palače
**Boss:** *Rimska opsadna tvrđava* na kotačima.

### Svijet 6: Sjever, među ledom
**Misija:** spasiti uplašenog mladog rođaka kojeg su odveli Vikinzi.
**Nova mehanika:** skliski led, lomljive sante i zmajevi od platna za lebdenje.
**Leveli:** 1 Hladno more · 2 Ledena obala · 3 Borova šuma · 4 Vikinško selo · 5 Snježna lavina · 6 Špilja siga · 7 Saonice niz padinu · 8 Pucajući fjord · 9 Uspon na liticu
**Boss:** *Poglavica Ledobrad* s golemim čekićem.

### Svijet 7: Grčka, igre u Olimpiji
**Misija:** pomoći prijatelju pobijediti na igrama i osvojiti ruku grčke princeze.
**Nova mehanika:** na natjecateljskim levelima **napitak je zabranjen**, pa odlučuju vještina i ritam.
**Leveli:** 1 Put do Olimpije · 2 Maslinici · 3 Trening · 4 Skok udalj · 5 Bacanje diska · 6 Plivačka utrka · 7 Mramorni hram · 8 Noć varalica · 9 Utrka dvokolica
**Boss:** *Varalica u zlatnim kolima*, suparnik koji postavlja zamke.

### Svijet 8: Britanija, druga obrana otoka
**Misija:** obraniti Britance od nove rimske invazije i vratiti mladića kojeg su oteli sjevernjaci.
**Nova mehanika:** valovi napadača, obrambene naprave i loptanje predmetima u neprijatelje.
**Leveli:** 1 Iskrcavanje · 2 Živice i polja · 3 Kameni krug · 4 Blatni teren · 5 Gradska straža · 6 Rimski tabor · 7 Sjevernjački brod · 8 Mostovi preko Temze · 9 Zadnja crta obrane
**Boss:** *General invazije* na zapovjednoj galiji.

### Svijet 9: Daleki istok, carstvo u opasnosti
**Misija:** pomoći princezi osloboditi majku caricu nakon državnog udara. Cezar se udružuje s pobunjenicima.
**Nova mehanika:** bambus koji se savija, odskočni bubnjevi i krovovi.
**Leveli:** 1 Put svile · 2 Pustinjski karavan · 3 Bambusova šuma · 4 Rižina polja · 5 Grad lampiona · 6 Veliki zid · 7 Radionica vatrometa · 8 Dvorski vrtovi · 9 Tamnica carice
**Završni boss:** *Odmetnuti vojskovođa i rimski prvak*, dvostruka borba u prijestolnoj dvorani.

## 6. Grafika i zvuk

- Moderan crtani 2D stil: čiste konture, meke sjene, žive boje, najveci izraz na to da bude cartoone.
- Parallax pozadina u najmanje 3 sloja. Svaki svijet ima svoju paletu.
- Animacije: mirovanje, trčanje, skok, pad, napad, ozljeda, pobjeda.
- Čestice za prašinu, udarce i napitak. Lagano tresenje kamere koje se može isključiti.
- Originalna glazba po svijetu i zasebna za bossove. Dok nema konačne grafike i zvuka, koristi jasne privremene oblike i zvukove.

## 7. Sučelje (UI/UX)

- **HUD:** srca, novčići, amuleti, aktivni junak, mjerač napitka, broj levela.
- **Zasloni:** glavni izbornik, karta svijeta, trgovina, pauza, kraj levela, poraz, postavke.
- **Trgovina:** trenutni i sljedeći stupanj, cijena, učinak i jasna poruka kad nema dovoljno novca.
- **Postavke:** glasnoća glazbe i efekata, promjena tipki, veličina i prozirnost dodirnih gumba.
- **Pristupačnost:** čitljiv font, veliki gumbi, informacije ne ovise samo o boji.

## 8. Kontrole (PC i mobitel)

| Radnja | PC | Mobitel |
|---|---|---|
| Kretanje i skok | A/D ili strelice i space(za skok) | gumbi lijevo dolje (strelice lijevo, desno i gore) |
| Napad | Lijevi klik miša | gumb desno |
| Posebna moć | E | gumb desno |
| Promjena junaka | Q | gumb s licem junaka |
| Pauza | Esc | ikona gore |

Obavezno: podrška za više istodobnih dodira, vodoravni položaj, poruka za okretanje uređaja, prilagodba svim omjerima zaslona i sigurnim rubovima, automatska pauza kad igra ode u pozadinu. Dodaj i podršku za gamepad.

## 9. Tehnički zahtjevi

- **Phaser** (najnovija stabilna verzija), **TypeScript** i **Vite**. Igra radi u pregledniku na PC-u i mobitelu.
- Mobilnu aplikaciju kasnije omogući pomoću Capacitora.
- Cilj je 60 FPS na mobitelu srednje klase.
- Leveli su **podaci** (Tiled JSON), a ne posebno programiran kod za svaki level.
- Vrijednosti (brzina, šteta, cijene) drži u jednoj konfiguracijskoj datoteci.
- Napredak se automatski sprema lokalno, uz provjeru neispravnog spremanja.
- Struktura: `src/scenes`, `src/entities`, `src/systems`, `src/ui`, `src/config`, `public/levels`, `public/assets`.
- Dodaj `README.md` s uputama za pokretanje i testove za upgradeove, novčiće i spremanje.

## 10. Plan izrade

| Faza | Sadržaj | Gotovo je kad |
|---|---|---|
| 1 | Projekt, kretanje, oba junaka, probni level | level se može proći tipkovnicom i dodirom |
| 2 | Neprijatelji, zdravlje, novčići, napitak, trgovina, spremanje | kupljeni upgrade ostaje nakon ponovnog pokretanja |
| 3 | Cijeli Svijet 1 i boss | 10 levela prolazi od početka do kraja |
| 4 | Izbornici, karta, grafika, zvuk, optimizacija | radi glatko na PC-u i mobitelu |
| 5 | Svjetovi 2–9, jedan po jedan | svaki je odigran i uravnotežen prije sljedećeg |

## 11. Pravila rada

1. Prije koda ukratko predloži plan i strukturu datoteka.
2. Radi **samo jednu fazu** i stani dok je ne isprobam.
3. Nakon svake faze pokreni projekt i testove, popravi greške i reci mi kako isprobati.
4. Ne ostavljaj nedovršene funkcije bez da ih izričito navedeš.
5. Ako je nešto nejasno i bitno, pitaj.

**Započni planom za Fazu 1.**
