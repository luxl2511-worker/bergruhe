// Höhenprofil mit Sonne, GPX-Datei und Mitlesen unterwegs.
import { HALTE, ORTE } from './orte.js';
import { $, esc } from './kern.js';
import { uhr } from './zeit.js';
import { weg } from './zustand.js';
import { R } from './wetter.js';

/* Höhenprofil mit Sonne zur gewählten Uhrzeit */
export const inSonne = (q, t) => {
  for (let i = 2; i < q.length; i += 2) if (t >= q[i] && t <= q[i + 1]) return 1;
  return 0;
};
export function profilW(id) {
  const p = TOUR[id].p,
    h = p.map(q => q[1]),
    lo = Math.min(...h),
    hi = Math.max(...h);
  return `<h2>Wo scheint die Sonne?</h2><svg class="prof" id="prof" data-id="${id}" viewBox="0 0 350 118" role="img" aria-label="Höhenprofil von ${lo} bis ${hi} Metern"></svg><label class="schieb"><span id="proft"></span><input type="range" id="profz" min="480" max="970" step="10" value="630" aria-label="Uhrzeit"></label><p class="klein leise">Gelb liegt um diese Zeit in der Sonne, falls keine Wolken da sind. Berechnet für Ende Dezember.</p>`;
}
export function profilMal() {
  const s = $('#prof');
  if (!s) return;
  const p = TOUR[s.dataset.id].p,
    t = +$('#profz').value,
    h = p.map(q => q[1]),
    lo = Math.min(...h),
    hi = Math.max(...h),
    km = p.at(-1)[0],
    sp = Math.max(hi - lo, 150),
    X = q => 4 + (q[0] / km) * 342,
    Y = q => 92 - ((q[1] - lo) / sp) * 66;
  let sn = '',
    n = 0;
  p.slice(1).forEach((q, i) => {
    const v = p[i],
      on = inSonne(v, t) && inSonne(q, t);
    if (on) n += q[0] - v[0];
    sn += `<path d="M${X(v).toFixed(1)} ${Y(v).toFixed(1)}L${X(q).toFixed(1)} ${Y(q).toFixed(1)}" stroke="${on ? '#f2b632' : 'var(--leise)'}" stroke-width="${on ? 6 : 3}" stroke-linecap="round"/>`;
  });
  s.innerHTML = `<path d="M4 96 ${p.map(q => `L${X(q).toFixed(1)} ${Y(q).toFixed(1)}`).join(' ')} L346 96Z" fill="var(--stein)" opacity=".55"/>${sn}<text x="4" y="13">${hi} m</text><text x="4" y="112">0 km, tiefster Punkt ${lo} m</text><text x="346" y="112" text-anchor="end">${km.toFixed(1).replace('.', ',')} km</text>`;
  $('#proft').textContent = `Um ${uhr(t)} Uhr: ${R((n / km) * 100)} % des Wegs in der Sonne`;
}
export function gpx(id) {
  const a = weg(id),
    x = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Bergruhe" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(a.name)}</name><trkseg>${TOUR[id].w.map(q => `<trkpt lat="${q[0]}" lon="${q[1]}"/>`).join('')}</trkseg></trk></gpx>`,
    f = new File([x], id + '.gpx', { type: 'application/gpx+xml' });
  const lad = () => {
    const l = document.createElement('a');
    l.href = URL.createObjectURL(f);
    l.download = f.name;
    l.click();
    setTimeout(() => URL.revokeObjectURL(l.href), 5e3);
  };
  if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches)
    navigator.share({ files: [f], title: a.name }).catch(e => e.name != 'AbortError' && lad());
  else lad();
}
export function unterwegs(id) {
  const h = (HALTE[id] || []).map(k => ORTE[k]).filter(o => o.f || o.b);
  return h.length
    ? `<h2>Was du unterwegs siehst</h2><div class="reihe" tabindex="0" aria-label="Orte am Weg">${h.map(o => `<figure><img src="${o.f ? `karte/fotos/${o.f}.jpg` : esc(o.b)}" alt="${esc(o.f ? FOTO[o.f].t : o.n)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption><b>${o.n}</b><br>${o.f ? `${esc(FOTO[o.f].t)}. ${esc(FOTO[o.f].a)}, ${esc(FOTO[o.f].l)}` : esc(o.q)}</figcaption></figure>`).join('')}</div>`
    : '';
}
