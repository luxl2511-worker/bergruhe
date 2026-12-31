// Die Karten am unteren Rand mit Tour, Halt oder Gasthaus.
import { ESSEN } from '../inhalt.js';
import { esc } from '../kern.js';
import { WTL, wtag } from '../zeit.js';
import { S } from '../zustand.js';
import { DREI, gastTipp, offi } from '../lage.js';
import { offen } from '../essen.js';
import { D, Z, dez, hoehe, q } from './stand.js';
import { ruhig } from './kamera.js';

export const bildVon = o =>
  o.f && FOTO[o.f]
    ? `<figure><img src="karte/fotos/${o.f}.jpg" alt="${esc(FOTO[o.f].t)}" loading="lazy" onerror="this.parentNode.remove()"><figcaption>${esc(FOTO[o.f].t)}. Foto: <a href="${esc(FOTO[o.f].q)}" target="_blank" rel="noopener">${esc(FOTO[o.f].a)}, ${esc(FOTO[o.f].l)}</a></figcaption></figure>`
    : o.b
      ? `<figure><img src="${esc(o.b)}" alt="${esc(o.n || o.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption>Bild: ${esc(o.q)}</figcaption></figure>`
      : '';
export function halteKarte(h, i) {
  const z = h.x != null && TOUR[Z.tour] ? hoehe(Z.tour, h.x) : null,
    e = h.e && ESSEN.find(x => x.id == h.e);
  return `<article data-i="${i}">${bildVon(h)}<div class="tx"><h3>${h.n}</h3><p class="leise">${[h.x != null && `Kilometer ${dez(h.x)}`, z && z + ' m'].filter(Boolean).join(', ')}</p><p>${h.t}</p>${h.c != null ? `<button class="knopf" data-cam="${h.c}">So sieht es gerade aus</button>` : ''}${e ? `<button class="knopf" data-ess="${e.id}">${e.name}</button>` : ''}${h.u ? `<a class="knopf" href="${h.u[1]}" target="_blank" rel="noopener">${h.u[0]}</a>` : ''}</div></article>`;
}
export function essKarte(e) {
  const [c, t] = offen(e, S.tag);
  return `<article>${bildVon({ ...e, n: e.name, b: e.bild })}<div class="tx"><h3>${e.name}</h3><p class="leise">${e.ort}. ${WTL[wtag(S.tag)]}: <span class="${c}">${t}</span></p><button class="knopf" data-ess="${e.id}">Speisen und Zeiten</button></div></article>`;
}
const NOETIG = {
  schuhe: 'Schneeschuhe',
  spikes: 'Spikes',
  lvs: 'Lawinenset',
  schlitten: 'Schlitten',
  eis: 'Steigeisen und Pickel',
  frag: 'Spikes, nach Neuschnee vorher fragen',
  nichts: 'nichts',
};
const braucht = a => (a.ger ? `<p><b>Du brauchst: ${a.ger.map(k => NOETIG[k] || k).join(', ')}</b></p>` : '');
export function tourKarte(a) {
  return `<article><figure><img src="karte/vorschau/${a.id}.jpg" alt="" loading="lazy" onerror="this.parentNode.remove()"></figure><div class="tx"><h3>${a.name}</h3><p class="leise">${[a.zeit, a.km && dez(a.km) + ' km', a.hm && a.hm + ' m hinauf', a.frei && offi(a) && 'ohne Tafeln am Weg'].filter(Boolean).join(', ')}</p>${offi(a) ? '' : `<p><b class="wd">${DREI}Nicht bestätigt</b></p>`}${a.gast ? `<p>${gastTipp(a)}</p>` : ''}${braucht(a)}<p>${a.kurz}</p><button class="knopf" data-weg="${a.id}">Tour ansehen</button></div></article>`;
}

// Desktop: die Karten stehen links untereinander. Dort wählt ein Klick oder Enter, nicht das Scrollen
export const desktop = () => matchMedia('(min-width:1024px)').matches,
  links = () => (desktop() ? 408 : 0);
export function setzLeiste(h, wahl) {
  const l = q('.leiste');
  l.innerHTML = h;
  l.scrollLeft = l.scrollTop = 0;
  l._w = wahl;
  if (desktop())
    [...l.children].forEach((e, i) => {
      e.tabIndex = 0;
      e.classList.toggle('an', !i);
    });
  let t;
  l.onscroll = () => {
    clearTimeout(t);
    if (desktop()) return;
    t = setTimeout(() => {
      if (Z.leise || Z.flug) return;
      const i = mitte(l);
      if (i != l._i) {
        l._i = i;
        wahl(i);
      }
    }, 140);
  };
  l._i = 0;
}
const mitte = l => {
  const c = l.scrollLeft + l.clientWidth / 2;
  let b = 0,
    d = 1e9;
  [...l.children].forEach((e, i) => {
    const x = Math.abs(e.offsetLeft + e.offsetWidth / 2 - c);
    if (x < d) {
      d = x;
      b = i;
    }
  });
  return b;
};
export function zuKarte(i) {
  const l = q('.leiste'),
    e = l.children[i];
  if (!e) return;
  l._i = i;
  D.querySelectorAll('.mk.an').forEach(x => x.classList.remove('an'));
  if (desktop()) {
    [...l.children].forEach(x => x.classList.toggle('an', x == e));
    const o = e.offsetTop - l.offsetTop;
    if (o < l.scrollTop || o + e.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTo({ top: o - 12, behavior: ruhig ? 'instant' : 'smooth' });
    return;
  }
  Z.leise++;
  l.scrollTo({ left: e.offsetLeft - (l.clientWidth - e.offsetWidth) / 2, behavior: ruhig ? 'instant' : 'smooth' });
  setTimeout(() => {
    const z = e.offsetLeft - (l.clientWidth - e.offsetWidth) / 2;
    if (l._i == i && Math.abs(l.scrollLeft - Math.max(0, Math.min(z, l.scrollWidth - l.clientWidth))) > 40) l.scrollLeft = z;
    setTimeout(() => Z.leise--, 300);
  }, 800);
  D.querySelectorAll('.mk.an').forEach(x => x.classList.remove('an'));
}
