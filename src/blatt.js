// Das Blatt über dem Tab: füllen, ziehen, schliessen.
import { $ } from './kern.js';
import { I } from './teile.js';
import { Ort, auf, erwartet, nameVon, nur, oben, zuAlles } from './navi.js';

/* ---------- Blatt von unten ---------- */
export const ruhigB = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function zeig(v, h, bild) {
  const b = $('#blatt'),
    da = auf(v),
    neu = !b.open,
    y = da && !neu ? b.scrollTop : oben().y || 0;
  erwartet.delete('blatt');
  nur('blatt');
  b.className = bild ? 'bild' : '';
  b.style.transform = '';
  b.innerHTML = `<div class="griff" aria-hidden="true"></div><button class="zuk" data-zu aria-label="Schliessen"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/></svg></button>${Ort.st.length > 1 ? `<button class="zurz" data-zurueck>${I('links')}<span>${nameVon(Ort.st.at(-2))}</span></button>` : ''}<div class="in">${h}</div>`;
  if (neu) {
    b.showModal();
    b.focus({ preventScroll: true });
    if (!ruhigB()) {
      b.classList.add('unten');
      b.getBoundingClientRect();
      requestAnimationFrame(() => b.classList.remove('unten'));
    }
  }
  b.scrollTop = y;
}
export function zuBlatt() {
  const b = $('#blatt');
  if (!b.open) return;
  if (ruhigB()) return b.close();
  b.style.transform = '';
  b.classList.add('unten');
  setTimeout(() => {
    if (b.classList.contains('unten')) {
      b.classList.remove('unten');
      b.close();
    }
  }, 240);
}
{
  const b = $('#blatt');
  let y0 = null,
    x0,
    t0,
    dy = 0,
    zieh = false; // Blatt mit dem Finger nach unten ziehen
  b.addEventListener(
    'touchstart',
    e => {
      const t = e.target;
      if (e.touches.length > 1 || t.closest('input,textarea,.reihe,.filter')) {
        y0 = null;
        return;
      }
      y0 = b.scrollTop <= 0 || t.closest('.griff') ? e.touches[0].clientY : null;
      x0 = e.touches[0].clientX;
      t0 = Date.now();
      dy = 0;
      zieh = false;
    },
    { passive: true },
  );
  b.addEventListener(
    'touchmove',
    e => {
      if (y0 == null) return;
      dy = e.touches[0].clientY - y0;
      if (!zieh) {
        if (dy < -4 || Math.abs(e.touches[0].clientX - x0) > Math.abs(dy)) {
          y0 = null;
          return;
        }
        if (dy < 8) return;
        zieh = true;
        b.classList.add('zieht');
      }
      e.preventDefault();
      b.style.transform = `translateY(${Math.max(0, dy - 8)}px)`;
    },
    { passive: false },
  );
  const ende = () => {
    if (!zieh) return;
    zieh = false;
    y0 = null;
    b.classList.remove('zieht');
    dy > 140 || (dy / (Date.now() - t0) > 0.6 && dy > 30) ? zuAlles() : (b.style.transform = '');
  };
  b.addEventListener('touchend', ende);
  b.addEventListener('touchcancel', () => {
    dy = 0;
    ende();
  });
}
