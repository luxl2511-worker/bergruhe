// Abfahrtstafel der Postautos.
import { TAGE } from './inhalt.js';
import { $, esc } from './kern.js';
import { jetzt, lang, typ, uhr } from './zeit.js';
import { S } from './zustand.js';
import { hol } from './laden.js';

export let taf = {};
export async function tafel() {
  const k = S.halt,
    N = { inn: 'Ferrera, Innerferrera', jup: 'Avers, Juppa', juf: 'Avers, Juf', and: 'Andeer, posta' };
  let o;
  try {
    const r = await hol(`https://transport.opendata.ch/v1/stationboard?station=${encodeURIComponent(N[k])}&limit=7`);
    o = r.stationboard
      .map(
        s =>
          `<li><time>${esc(s.stop.departure.slice(11, 16))}</time><div>${esc(s.to)}${/^RUB/.test(s.category) ? ' <span class="leise">(Rufbus, anmelden)</span>' : ''}${s.stop.delay > 0 ? ` <span class="zu">+${+s.stop.delay} min</span>` : ''}</div></li>`,
      )
      .join('');
    if (!o) throw 0;
    o = `<ol class="ablauf" style="margin:0">${o}</ol>`;
  } catch {
    const n = jetzt(),
      d = TAGE.includes(n.tag) ? n.tag : TAGE[0],
      l = [...BUS[typ(d)].up.map(t => [t, 'Juf']), ...BUS[typ(d)].down.map(t => [t, 'Andeer'])]
        .filter(([t, z]) => t[k] && t[k] >= uhr(d == n.tag ? n.min : 0) && !(k == 'juf' && z == 'Juf') && !(k == 'and' && z == 'Andeer'))
        .sort((a, b) => (a[0][k] < b[0][k] ? -1 : 1))
        .slice(0, 7);
    o = `<p class="leise">Ohne Netz: gespeicherter Fahrplan für ${lang(d)}.</p><ol class="ablauf" style="margin:0">${l.map(([t, z]) => `<li><time>${t[k]}</time><div>${t.r ? 'Rufbus, anmelden' : 'Richtung ' + z}</div></li>`).join('') || '<li><time></time><div>Heute fährt nichts mehr.</div></li>'}</ol>`;
  }
  taf[k] = o;
  if (S.tab == 'live' && S.halt == k && $('#tafel')) $('#tafel').innerHTML = o;
}
