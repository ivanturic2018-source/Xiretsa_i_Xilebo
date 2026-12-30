# Šta sa ovim?

Ovdje je sve što u igri postoji, a trenutačno ne radi ništa ili gotovo ništa. Popis je nastao pretragom igre i koda 29. prosinca 2026.

Uz svaku stavku je prijedlog. Na mjesto „Odluka“ upiši što želiš: **napraviti**, **ostaviti kao ukras** ili **izbaciti**.

---

## 1. Skuplja se ili bilježi, a ne služi ničemu

### Amuleti
- **Sada:** po 3 u prologu i u svakom običnom levelu Egipta, Rima, Britanije, Amerike, noćnog Egipta, Sjevera, Grčke, druge obrane Britanije i Dalekog istoka, ukupno 246. Broje se, spremaju i vide na karti. Ništa ne otključavaju, iako dokument igre kaže da otključavaju bonus sadržaj.
- **Prijedlog:** u Egiptu 6 amuleta daje odijelo za Xiretsu, 12 odijelo za Xilebu, 20 tajni level, a svih 27 zlatnu inačicu odijela.
- **Odluka:**

### Najbolje vrijeme
- **Sada:** igra pamti najbolje vrijeme svakog levela i prikazuje ga na karti. Nema cilja ni nagrade.
- **Prijedlog:** brončana, srebrna i zlatna medalja po levelu.
- **Odluka:**

---

## 2. Likovi i mjesta koji samo stoje

### Čudomiks, Nacrtis i Kleopatra
- **Sada:** čekaju na kraju levela, ali ne govore. Govore samo u sličicama priče.
- **Prijedlog:** kratka rečenica kad im se junak približi, u svakom levelu druga.
- **Odluka:**

### Kotao s napitkom na kraju prologa
- **Sada:** služi samo kao oznaka cilja. Iz njega se ne može piti.
- **Prijedlog:** ostaviti kao ukras.
- **Odluka:**

### Stol s nacrtima na kraju levela u Egiptu
- **Sada:** također samo oznaka cilja.
- **Prijedlog:** nacrt palače koji se sa svakim levelom popunjava, pa se vidi da gradnja napreduje.
- **Odluka:**

### Kolibe i kuće
- **Sada:** imaju vrata i osvijetljene prozore, ali se u njih ne može ući.
- **Prijedlog:** ostaviti kao ukras, a u ponekoj sakriti nagradu.
- **Odluka:**

### Štandovi na tržnici
- **Sada:** ukras. Prava trgovina otvara se samo iz izbornika.
- **Prijedlog:** jedan štand u levelu „Tržnica tkanina“ može otvoriti trgovinu.
- **Odluka:**

### Drvene skele u pozadini
- **Sada:** izgledaju kao da se na njih može popeti, a ne može. To može zbuniti igrača, jer postoje i prave skele.
- **Prijedlog:** potamniti ih da se jasno vidi da su pozadina.
- **Odluka:**

### Kipovi mačaka i obelisci
- **Sada:** ukras.
- **Prijedlog:** ostaviti kao ukras.
- **Odluka:**

### Bočica na Xiretsinu pojasu
- **Sada:** crtež. Ne pokazuje ima li Xiretsa napitak.
- **Prijedlog:** neka zasvijetli dok napitak djeluje.
- **Odluka:**

---

## 3. Radi, ali se jedva koristi

Ovo nije pokvareno. Navedeno je jer je već napravljeno, a igrač to rijetko vidi.

| Što | Gdje se pojavljuje | Prijedlog |
|---|---|---|
| Trnje koje se siječe | samo prolog (1 komad) | koristiti u svjetovima sa šumom |
| Pješčana oluja | samo 5. level | ponoviti kratko u 9. levelu |
| Krokodili | 3. i 9. level | dovoljno |
| Razgovori junaka | po jedan u svakom levelu Egipta, 6 u prologu | dodati još po dva-tri |

- **Odluka:**

---

## 4. Ostaci u kodu

Igrač ih ne vidi i ne smetaju igri. Mogu se izbaciti bez ikakve promjene u igranju.

| Što | Gdje | Zašto je ostalo |
|---|---|---|
| Praćenje obrisa terena | `src/systems/contour.ts` | koristio ga je stari, crtani teren |
| Slova za likove crtane znak po znak | `KEYS` u `src/art/palette.ts` | iz inačice s pikseliziranim likovima |
| Mjere dijelova tijela (`legSize`, `torsoSize`, `armSize`, `headSize`) | `src/config/rigs.ts` | trebale su staroj priči u sličicama |
| Radnja `refresh` | `src/main.ts` i `src/ui/Ui.ts` | više je nijedan gumb ne poziva |
| Događaj `poundStart` | `src/systems/world.ts` | Xilebo krene u udarac o tlo, a nema ni zvuka ni efekta. Može se izbaciti ili mu dodati zvuk zamaha |

- **Prijedlog:** izbaciti sve, a za `poundStart` dodati zvuk.
- **Odluka:**

---

## Čime bih počeo

1. **Amuleti.** Jedino od ovoga što dokument igre izričito traži.
2. **Skele u pozadini.** Mala promjena, a uklanja moguću zabunu.
3. **Rečenice likova na kraju levela.** Malo posla, a igra djeluje življe.
