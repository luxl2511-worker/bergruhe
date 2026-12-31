// Atemübung in voller Grösse.
import { RUECK } from './inhalt.js';
import { Szene } from './szene.js';
import { $ } from './kern.js';
import { rlink } from './teile.js';
import { ctx, glocke } from './klang.js';
import { auf, nur } from './navi.js';
import { ruhigB } from './blatt.js';
import { buehneNach } from './seite.js';

let A = null; // die laufende Übung

export const rueck = () =>
  `<h2>Rückreise</h2><table class="werte"><tr><th scope="col">Innerferrera</th><th scope="col">Chur</th><th scope="col">Zürich</th></tr>${RUECK.map(r => `<tr>${r.map(z => `<td>${z || '–'}</td>`).join('')}</tr>`).join('')}</table><p class="klein leise">Abfahrt in Innerferrera, Ankunft in Chur und Zürich.</p><div class="liste">${rlink('https://www.sbb.ch/de', 'SBB-Fahrplan')}</div>`;

/* ---------- Atmen ---------- */
export function atmen(min, u) {
  auf({ art: 'atem' });
  nur('atem');
  const c = ctx();
  c.resume();
  const D = $('#atem');
  D.innerHTML = `<div class="buehne ganz"></div><div id="nebel"></div><div class="t" aria-live="off"><b id="aw">${u ? u[0] : 'Komm an'}</b><p id="at">${u ? u[2] : 'Schultern sinken lassen. Der Nebel gibt den Takt vor.'}</p></div><div class="u"><button class="knopf" data-ende>Beenden</button></div>`;
  D.showModal();
  D.focus();
  const gl = Szene.zeig(D.querySelector('.buehne'), 'platta', { tag: '2026-12-29', min: 996, wolke: 0.05, schnee: 0, nebel: 0.12 });
  D.classList.toggle('ohne', !gl);
  glocke();
  const start = Date.now() + (u ? 14000 : 5000),
    ende = start + min * 6e4;
  navigator.wakeLock
    ?.request('screen')
    .then(w => (A ? (A.w = w) : w.release()))
    .catch(() => {});
  let r = 0;
  const st = ruhigB(),
    fluss = () => {
      if (!A) return;
      const n = Date.now();
      if (gl && n >= start && n < ende) {
        const t = (n - start) % 1e4,
          x = t < 4000 ? t / 4000 : 1 - (t - 4000) / 6000;
        Szene.setz({ nebel: 0.12 + 0.8 * (x * x * (3 - 2 * x)) });
      }
      r = setTimeout(() => requestAnimationFrame(fluss), st ? 120 : 33);
    };
  A = {
    i: setInterval(() => {
      const n = Date.now();
      if (n < start) return;
      if (n >= ende) {
        glocke();
        $('#aw').textContent = 'Fertig';
        $('#at').textContent = 'Bleib noch einen Moment, bevor du aufstehst.';
        $('[data-ende]').textContent = 'Schliessen';
        clearInterval(A.i);
        return;
      }
      const ein = (n - start) % 1e4 < 4000;
      if (A.p !== ein) {
        A.p = ein;
        $('#aw').textContent = ein ? 'Ein' : 'Aus';
        if (!u) $('#at').textContent = '';
        const g = $('#nebel');
        g.style.transitionDuration = ein ? '4s' : '6s';
        g.style.transform = `translateY(${ein ? 20 : 78}%)`;
      }
    }, 100),
  };
  fluss();
}
export function atemEnde() {
  if (!A) return;
  clearInterval(A.i);
  A.w?.release?.();
  A = null;
  buehneNach();
}
