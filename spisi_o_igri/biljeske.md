# Bilješke: Xiretsa i Xilebo

Stanje na dan 29. prosinca 2026. Plan igre je u [Xiretsa_i_Xilebo_prompt.md](Xiretsa_i_Xilebo_prompt.md), a upute za pokretanje i uređivanje u [README.md](README.md).

## Ukratko

| Faza | Sadržaj | Stanje |
|---|---|---|
| 1 | Kretanje, oba junaka, probni level | gotovo |
| 2 | Neprijatelji, zdravlje, novčići, napitak, trgovina, spremanje | gotovo |
| 3 | Cijeli Svijet 1 i boss | gotovo |
| 4 | Izbornici, karta, grafika, zvuk, optimizacija | napravljeno, **čeka provjeru na pravom mobitelu** |
| 5 | Svjetovi 2–9 | **Svjetovi 2 i 3 gotovi i odigrani, Svjetovi 4–9 napravljeni i čekaju tvoju probu** |

Igra se od prologa do kraja Dalekog istoka: 91 level. To je svih 9 svjetova. Svih 383 automatskih testova prolazi.

---

## Što je napravljeno

### Junaci
- [x] Xiretsa: dvostruki skok, klizanje kroz uske prolaze, mač
- [x] Xilebo: rušenje zidova, udarac o tlo, guranje kamena; bori se samo šakama
- [x] Promjena junaka jednom tipkom, zajednički novac, srca i nadogradnje
- [x] Skok ovisan o trajanju pritiska, kratko dopušteno kašnjenje i pamćenje ranog skoka

### Borba i zdravlje
- [x] Legionar, štitonoša, bacač koplja i skarabej; tri rimska neprijatelja prije napada pokažu uskličnik
- [x] 3 srca na početku, do 8 s nadogradnjama; kontrolna točka vraća sva
- [x] Čarobni napitak: 12 sekundi, samo za Xiretsu, sa sjajem, mjeračem i melodijom

### Novac, trgovina i spremanje
- [x] 100 sestercija i 3 amuleta po levelu, 200 sestercija za bossa
- [x] Mač i oklop po 10 stupnjeva, zdravlje 5; sve zajedno stoji 7450, kao u dokumentu
- [x] Automatsko spremanje s provjerom i sigurnosnom kopijom

### Leveli
- [x] Prolog „Seoski poligon“
- [x] Egipat: Luka na Nilu, Kamenolom, Splavi među krokodilima, Skele, Pješčana oluja, Sabotirano gradilište, Tržnica tkanina, Legija na vratima, Zadnja noć gradnje
- [x] Boss Zavidni nadzornik (Zavidotep) u 3 faze
- [x] Skele, dizala, splavi, krokodili, trošne daske, tende, postolja za kamen, vjetar, zatvorene borbe
- [x] Računalni igrač koji provjerava može li se svaki level proći i svaki amulet uzeti

### Popravci Egipta po tvojim primjedbama
- [x] Krokodili, trošne daske i tende iznad provalije: najviše 1 ili 2 po kanalu, a kanali su širi, pa se stvarno skače
- [x] Vrčevi u svim levelima; iz njih ponekad ispadne napitak, puno češće kad slijedi veća borba
- [x] Težina raste iz levela u level: više neprijatelja, kraće najave, brže platforme
- [x] Novčići premješteni na tlo, platforme i vrhove skokova; test provjerava da je svaki dohvatljiv

### Svijet 2: Rim
- [x] Devet kušnji, svaka s vlastitim pravilom: val vode, mozaik, guske, para, svjetiljka na vjetru, ključevi, penjanje, zvona i straža, katakombe i opsadna kula
- [x] Boss Mehanički kolos u 3 faze
- [x] Vlastiti krajolici i predmeti, pisar Brojilo, priča prije i poslije, skladba za Rim
- [x] Karta ima stranice, po jednu za svaki dio puta

### Svijet 3: Britanija
- [x] Bačva: Xilebo je podigne dodirom, udarcem baci, posebnom moći spusti; bačena obara neprijatelje i ruši napukle zidove
- [x] Neprijatelji napadaju bačvu na tlu; izdrži tri udarca, a bez nje nema kontrolne točke ni cilja
- [x] Zadaci za Xiretsu dok bačva čeka, magla, bijeg pred rojem pčela, dugo splavarenje i napadači u valovima
- [x] Boss Carinik Grabežije: obara ga njegova vlastita bačva
- [x] Rođak Čajomir, jazavci umjesto skarabeja, novi krajolici, priča, skladba i karta

### Svijet 4: Amerika
- [x] Lijane i brodska užad za njihanje, trupci u riječnoj struji, vjetar niz i uz dlaku
- [x] Nova vrsta neprijatelja: gusar s bombama; bomba se udarcem može vratiti
- [x] Bijeg pred stadom bizona u levelu bez ijedne provalije
- [x] Boss Kapetan Crnozub na brodu koji se ljulja: bombe, topovske kugle i juriš sabljom
- [x] Vodičica Mika i njezin narod prikazani su kao ravnopravni saveznici, bez karikature

### Svijet 5: Egipat, noć sabotera
- [x] Mrak s krugovima svjetla; baklje se pale dodirom i otvaraju vrata
- [x] Zagonetke sa zrcalima: udarac okrene zrcalo, a zraka mora doći do kristala
- [x] Zamke: šiljci, strelice, kamena kugla i kiša kamenja; napitak štiti od svih
- [x] Obrana gradilišta od napadača u valovima, i lov na katapulte
- [x] Nova vrsta neprijatelja: mumija koja jednom ustane iz hrpe zavoja
- [x] Boss Opsadna tvrđava: zaustavljaju je samo njezine vlastite, vraćene bombe

### Svijet 6: Sjever
- [x] Sklizak led, sante koje pucaju, sige koje padaju
- [x] Zmajevi od platna: uz držanje skoka junak lebdi preko široke provalije
- [x] Bijeg pred lavinom
- [x] Polarna svjetlost umjesto saonica: mostovi od svjetla koji trepere u ritmu i odlutali sobovi
- [x] Nova vrsta neprijatelja: Viking čija se bačena sjekira vraća
- [x] Boss Poglavica Ledobrad: treba ga namamiti da propadne kroz napuklu ploču leda
- [x] Sigrun, Drhtimir, polarna svjetlost, priča, skladba i karta
- [x] Brže učitavanje: crteži nastaju tek kad zatrebaju, a kod visokih levela ne crta se podzemlje koje se nikad ne vidi

### Svijet 7: Grčka
- [x] Skok udalj: na znak bubnja daska baca preko pijeska; promašaj ne odnosi srce
- [x] Bacanje diska u mete koje stoje ili se njišu; disk pogađa i neprijatelje
- [x] Bazeni za plivanje, s pregradama i meduzama
- [x] Utrka dvokolica sa suparnikom za petama: kočenje i galop, bez ijedne rupe na stazi
- [x] Konji galopiraju, preskaču prepone, kotači se vrte, publika maše; isto vrijedi za bossa Varalikosa
- [x] Napitak je zabranjen na natjecanjima (leveli 4, 5, 6, 9 i boss)
- [x] Nova vrsta neprijatelja: hrvač koji se skupi u loptu i kotrlja
- [x] Boss Varalikos u zlatnim kolima: disk mu u jurišu izbije kotač
- [x] Kasnokles, princeza Talija, priča, skladba i karta

### Svijet 8: Britanija, druga obrana otoka
- [x] Lopta: udarac je pošalje u neprijatelje i mete, od zida se odbije, a zagubljena se sama vrati
- [x] Obrambene naprave: balvani koji se kotrljaju i katapult s kupusom
- [x] Obrana barikade od dva ili tri vala napadača
- [x] Blato koje usporava; Xiretsa ga preklizi, a Xilebo projuri zaletom
- [x] Pokretni mostovi preko Temze: spuštaju se loptom u metu
- [x] Nova vrsta neprijatelja: trubač čiji rog razbjesni ostale
- [x] Boss General Naredbius na galiji: loptom mu se skidaju štitovi
- [x] Keksimir, jesen i kiša, priča, skladba i karta

### Svijet 9: Daleki istok
- [x] Bambus koji se savija: drži smjer, pa ga skok pusti kao praćku
- [x] Bubnjevi: uz držanje skoka svaki je odskok viši
- [x] Kosi krovovi, lampioni koji tonu i rakete koje voze uvis
- [x] Radionica vatrometa: bijeg pred zapaljenim fitiljem
- [x] Nova vrsta neprijatelja: sjenka koja nestane u dimu i pojavi se iza leđa
- [x] Završni dvojac, Brutalius i Sivi Zmaj: ošamuti ih gong
- [x] Princeza Lian, carica, završetak priče sa svim prijateljima, skladba i karta

### Popravci nakon probe Rima i Britanije (30. prosinca 2026.)
- [x] Xiretsa je 10 % niži, Xilebov skok oko 6,5 % niži, strip-natpisi 10 % manji
- [x] Nova vrsta neprijatelja po svijetu: gladijator (Rim, skače u luku) i grmalj s toljagom (Britanija, udarni val)
- [x] Neprijatelji iz svijeta u svijet izdrže više, brži su i češće napadaju
- [x] Umjesto kola koja lete voze pokretne skele, a na vodi splavi; carinska kola u potjeri zamijenio je roj pčela
- [x] Napitak štiti Xiretsu od svih zamki; srce mu mogu skinuti samo protivnici i pad u provaliju
- [x] U Britaniji drveni stupovi umjesto rasvjete, s velikim razmakom

### Izgled, priča i zvuk
- [x] Svijet u pixel-artu, crtani likovi sa sitnijim pikselima, spojeni bojama, svjetlom, sjenom i travom
- [x] Strip-natpisi („BUM!“, „TRAS!“, „ŠKLJOC!“)
- [x] Uvodna priča, priča na početku i kraju Egipta, šale u nekim levelima
- [x] Pet skladbi (naslov, selo, Egipat, noć, boss) i zvučni efekti

### Sučelje i kontrole
- [x] Naslov, karta, trgovina, pauza, kraj levela, poraz, postavke, kontrole
- [x] Tipkovnica i miš, dodir i gamepad; promjena tipki u igri
- [x] Na mobitelu je skok desno dolje, uz udarac, a lijevo je samo kretanje; veličina i vidljivost gumba se podešavaju
- [x] Teren se crta postupno; igra sama spušta razlučivost ako uređaj ne stiže

---

## Što još treba napraviti

### Izmjene nakon svih devet svjetova
- [x] Strip-natpisi manji za još 15 %, Xiretsa manji za još 10 %
- [x] Neprijatelji iz levela u level brži, češće napadaju i izdrže više, i na prijelazu u novi svijet
- [x] Bez srca cijeli level kreće ispočetka
- [x] Nova vrsta neprijatelja u prvom levelu svakog svijeta barem dvaput, i u svakom sljedećem
- [x] Neprijatelji za četvrtinu izdržljiviji, bossovi za polovicu; svi primijete junaka izdaleka i krenu za njim (`AGGRO`)
- [x] Baklje uvijek stoje na tlu ili polici, a stabla, jarboli, bambusi, zvona i tende imaju stup do dna provalije
- [x] „Glavni izbornik“ na dnu pauze umjesto „Od kontrolne točke“
- [x] Nakon pobjede na zadnjem levelu (9-10) napredak se vraća na nulu, pa se igra može igrati ispočetka; postavke ostaju
- [x] Na mobitelu je „Nova igra“ dolje lijevo
- [x] Ubrzanje za mobitel: crta se samo ono blizu kamere, bez pomoćnih platna, a kvaliteta se sama spušta u tri stupnja (`quality.ts`)
- [x] Cijeli zaslon na mobitelu: uključi se s „Igraj“, a postoji i gumb; na iPhoneu preko ikone na početnom zaslonu
- [x] Šljem štiti od skoka na glavu: legionar, štitonoša, bacač, gladijator, grmalj i viking
- [x] Cilj vrijedi tek kad je zadnji dio levela počišćen; brojač i strelica pokazuju koga još nema, a potjera tada stane
- [x] Žute oči u mraku prate prave oči svake vrste, u svakoj pozi
- [x] Splav ili skela koja ode bez junaka odmah se vrati po njega

### Isprobati prije dodataka
- [ ] Odigrati Daleki istok: je li savijanje bambusa jasno, jesu li bubnjevi zabavni i je li završna borba dovoljno svečana
- [ ] Odigrati drugu obranu Britanije: leti li lopta kako očekuješ, je li obrana barikade preteška i smeta li blato
- [ ] Odigrati Grčku: je li ritam bubnja jasan, je li plivanje ugodno i je li utrka dvokolica prebrza
- [ ] Odigrati Sjever: je li led zabavan ili živcira, je li let zmajem jasan i jesu li mostovi od svjetla prebrzi
- [ ] Odigrati noćni Egipat: je li mrak ugodan ili prenaporan, jesu li zrcala razumljiva i je li obrana palače preteška
- [ ] Odigrati Ameriku: hvata li se lijana dovoljno lako, jesu li bombe poštene i je li ljuljanje broda ugodno za gledanje
- [ ] Isprobati na pravom mobitelu: broj sličica u sekundi (cilj oko 60), položaj gumba, čitljivost teksta
- [ ] Isprobati pravi gamepad
- [ ] Poslušati glazbu i zvukove; dosad su provjereni samo mjerenjem
- [ ] Isprobati nove neprijatelje: gladijatora u Rimu i grmalja u Britaniji
- [ ] Trajanje levela. Cilj iz dokumenta je 3–5 minuta, a Egipat si prije popravaka prolazio/la za 70 do 100 sekundi po levelu

### Propušteno iz dokumenta
- [ ] **Bonus sadržaj za amulete.** Amuleti se skupljaju i pamte, ali još ništa ne otključavaju. Treba odlučiti što će otključavati

### Faza 5: svjetovi 2–9
Svaki svijet traži 9 levela, bossa u 3 faze, novu mehaniku, vlastiti izgled, glazbu i priču. Radi se jedan po jedan, a svaki se odigra i uravnoteži prije sljedećeg.

- [x] **Svijet 2, Rim:** svaka kušnja ima vlastito pravilo; boss Mehanički kolos
- [x] **Svijet 3, Britanija:** bačva koju treba nositi i štititi; boss Carinik Grabežije
- [x] **Svijet 4, Amerika:** vjetar, liane i riječne struje; boss Kapetan otmičara. Domorodačke likove prikazati s poštovanjem, kao saveznike
- [x] **Svijet 5, Egipat noću:** mrak, baklje, zamke i obrana gradilišta; boss Rimska opsadna tvrđava. Mora se jasno razlikovati od Svijeta 1
- [x] **Svijet 6, Sjever:** skliski led, lomljive sante, zmajevi za lebdenje; boss Poglavica Ledobrad
- [x] **Svijet 7, Grčka:** napitak je zabranjen na natjecateljskim levelima; boss Varalica u zlatnim kolima
- [x] **Svijet 8, Britanija drugi put:** valovi napadača, obrambene naprave, loptanje predmetima; boss General invazije
- [x] **Svijet 9, Daleki istok:** savitljivi bambus, odskočni bubnjevi, krovovi; završni dvostruki boss

Uz to treba:
- [x] Karta za više svjetova
- [x] Različiti bossevi
- [x] Izdržljiviji neprijatelji u kasnijim svjetovima

### Kasnije
- [ ] Mobilna aplikacija pomoću Capacitora
- [ ] Prije javne objave promijeniti imena i izgled junaka: jako podsjećaju na Asterixa i Obelixa
- [x] Povijest verzija (git) i objava na GitHubu: https://github.com/ivanturic2018-source/Xiretsa_i_Xilebo
- [ ] Riješiti stvari koje postoje, a ništa ne rade: popis je u [Sta_sa_ovim.md](Sta_sa_ovim.md)

---

## Odluke koje treba pamtiti

- **10 levela po svijetu, ne 12.** Dokument spominje 12, ali za svaki svijet navodi 9 levela i bossa. To se slaže i s njegovim računom od oko 8100 novčića: 9 svjetova × 9 levela × 100.
- **Trgovina** se otvara nakon prologa, nakon 6. levela i nakon bossa. Otad je dostupna s karte.
- **Pad u vodu** skida jedno srce, a skupljeni novčići ostaju i nakon poraza.
- **Bez srca se cijeli level kreće ispočetka**, i kod bossa: sve tri faze treba proći zaredom.
- **Zadnji dio levela** je povezano tlo ispred cilja, najviše 40 pločica i najdalje do zadnje kontrolne točke (`FINALE` u `balance.ts`). Provalija ga prekida, da se igrač uvijek može vratiti.
- **Snaga neprijatelja je jedna krivulja** kroz cijelu igru (`strength` i `toughness` u `src/config/balance.ts`): prvi level svakog svijeta teži je od zadnjeg u prethodnom. To mjeri `tests/snaga.test.ts`.
- **Izgled:** svijet pikseliziran, likovi crtani, strip-natpisi ostaju. Do toga smo došli kroz nekoliko pokušaja, pa novi svjetovi trebaju zadržati isti stil.
- **Napredak se sprema u pregledniku** na uređaju na kojem se igra. Ne prenosi se između računala i mobitela, a briše se ako se obrišu podaci preglednika.
- **Dodaci (nagrade za amulete i slično) dolaze nakon što su gotovi svi svjetovi.** Tako si odlučio/la 29. prosinca 2026.
- **Najviše 2 oslonca zaredom iznad provalije**, s pravim skokom između. To vrijedi i za sve buduće svjetove, a graditelj levela više od toga ne dopušta.
- **Testovi računaju na skromnu kupnju:** u Rimu mač 2 i zdravlje 1, u Britaniji mač 4, oklop 2 i zdravlje 2, u Americi mač 6, oklop 4 i zdravlje 3, u noćnom Egiptu mač 6, oklop 6 i zdravlje 4, na Sjeveru mač 8, oklop 6 i zdravlje 4, u Grčkoj mač 10, oklop 8 i zdravlje 4, u drugoj obrani Britanije mač 10, oklop 8 i zdravlje 5, a jednako tako i na Dalekom istoku. Prvi Egipat te bossovi svjetova 1, 3, 4, 5 i 7 mogu se proći i bez kupnje, a ostali bossovi s navedenom kupnjom (Rim: mač 2 i zdravlje 1).
- **Svaki novi svijet donosi novu vrstu neprijatelja.** Svih devet svjetova sada ima svoju.
- **Ništa na kotačima ne prelazi preko provalije.** Preko zraka voze skele, preko vode splavi.
- **Svijet je davna prošlost:** bez predmeta koji izgledaju kao iz novijeg doba.
