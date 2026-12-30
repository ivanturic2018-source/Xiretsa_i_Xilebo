import { app } from '../app';
import { effectText, maxLevel, priceOf, type UpgradeId } from '../config/economy';
import { setIcon } from '../systems/pixel';

const GOODS: { id: UpgradeId; name: string; icon: string; zoom: number; note: string }[] = [
  { id: 'mac', name: 'Mač i šake', icon: 'mac', zoom: 1.5, note: 'Jači udarci oba junaka' },
  { id: 'oklop', name: 'Oklop', icon: 'ikona-oklop', zoom: 3, note: 'Neki udarci ne skidaju srce' },
  { id: 'zdravlje', name: 'Zdravlje', icon: 'srce', zoom: 5, note: 'Jedno srce više' },
];

/** Trgovina: trenutni i sljedeći stupanj, učinak, cijena i jasna poruka kad nema novca. */
export class Shop {
  constructor(private root: HTMLElement) {
    root.innerHTML = `
      <div class="zaglavlje"><h2>Trgovina</h2><p class="novcanik"><img alt="" /><b></b><span class="samo-citac"> sestercija</span></p></div>
      <div class="roba">${GOODS.map((g) => `
        <article class="artikl" data-id="${g.id}">
          <div class="slika"><img alt="" /></div>
          <h3>${g.name}</h3>
          <p class="opis">${g.note}</p>
          <p class="stupanj"><span class="crtice" aria-hidden="true">${'<i></i>'.repeat(maxLevel(g.id))}</span><span class="brojka"></span></p>
          <p class="ucinak"></p>
          <button class="daska" data-buy="${g.id}"></button>
        </article>`).join('')}</div>
      <p class="poruka" role="status"></p>
      <nav><button class="daska glavna" data-act="leave">Natrag</button></nav>`;
    root.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]')?.dataset.buy as UpgradeId | undefined;
      if (id) this.buy(id);
    });
  }

  open() {
    setIcon(this.root.querySelector<HTMLImageElement>('.novcanik img')!, 'sestercij-0', 3);
    for (const g of GOODS) setIcon(this.card(g.id).querySelector<HTMLImageElement>('.slika img')!, g.icon, g.zoom);
    this.say(app.progress.canSave ? '' : 'Preglednik ne dopušta spremanje, pa će kupnja vrijediti samo dok ne zatvoriš igru.');
    this.render();
  }

  private card(id: UpgradeId) { return this.root.querySelector<HTMLElement>(`[data-id="${id}"]`)!; }
  private say(text: string, bad = false) {
    const el = this.root.querySelector<HTMLElement>('.poruka')!;
    el.textContent = text;
    el.classList.toggle('lose', bad);
  }

  private buy(id: UpgradeId) {
    const good = GOODS.find((g) => g.id === id)!, result = app.progress.buy(id);
    if (result.ok) {
      app.audio.play('buy');
      this.say(`Kupljeno: ${good.name}, stupanj ${app.progress.data.upgrades[id]}.`);
      const card = this.card(id);
      card.classList.remove('kupljeno');
      void card.offsetWidth; // ponovno pokreni animaciju
      card.classList.add('kupljeno');
    } else if (result.reason === 'money') {
      app.audio.play('noRoom');
      this.say(`Nemaš dovoljno. Nedostaje ti još ${result.missing} sestercija.`, true);
    }
    this.render();
  }

  private render() {
    const { data, wallet } = app.progress;
    this.root.querySelector('.novcanik b')!.textContent = String(wallet);
    for (const g of GOODS) {
      const level = data.upgrades[g.id], price = priceOf(g.id, level), card = this.card(g.id);
      card.querySelectorAll('.crtice i').forEach((el, i) => el.classList.toggle('pun', i < level));
      card.querySelector('.brojka')!.textContent = `${level} od ${maxLevel(g.id)}`;
      card.querySelector('.ucinak')!.innerHTML = price === null
        ? `<b>${effectText(g.id, level)}</b>`
        : `<span>Sada: ${effectText(g.id, level)}</span><b>Zatim: ${effectText(g.id, level + 1)}</b>`;
      const button = card.querySelector<HTMLButtonElement>('button')!;
      const poor = price !== null && price > wallet;
      button.disabled = price === null;
      button.classList.toggle('skupo', poor);
      button.textContent = price === null ? 'Sve kupljeno' : `Kupi za ${price}`;
    }
  }
}
