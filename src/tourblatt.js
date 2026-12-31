// Inhalt des Blatts einer Tour.
import { ORT, PLAN, TAGE, UEBUNG } from './inhalt.js';
import { WTL, jetzt, uhr, wtag } from './zeit.js';
import { S, weg } from './zustand.js';
import { lAlt } from './laden.js';
import { fenster, tagw } from './wetter.js';
import { ampel, lstufe, offi } from './lage.js';
import { eigen, warum } from './regeln.js';
import { ablauf, achtung, plan, termin, vorschlag, wissen } from './plan.js';
import { I, rega, reihe, rlink, rtel } from './teile.js';
import { leihTel, leihText, mitSchuh } from './ausruestung.js';
import { hat3d, kann3d } from './karte3d.js';
import { poster } from './bilder.js';
import { karte, lagenAn } from './flach.js';
import { profilMal, profilW, unterwegs } from './profil.js';
import { wechselTour } from './navi.js';
import { problem } from './bulletin.js';
import { naturTeil } from './tiere.js';
import { passTeil } from './pass.js';
import { fakten, marken } from './tourkarte.js';
import { anf, fruehRuf, schlaf } from './heute.js';
import { vergleich } from './sortieren.js';
import { zeig } from './blatt.js';

export function wegblatt(id) {
  const a = weg(id),
    d = S.tag,
    f = a.sonne && fenster(a.sonne),
    w = tagw(a.wx, d),
    planb = (a.haupt || PLAN[id]) && TAGE.indexOf(d) % 6,
    drin = vorschlag(d) == id,
    kehr = PLAN[id] && plan(id, d).grund,
    bi = kann3d() && hat3d(id);
  zeig(
    { art: 'tour', id },
    `${bi ? poster(a, 1) : ''}${wechselTour(id)}<h1>${a.name}</h1><p class="leise">${[...fakten(a), a.nr && 'Weg ' + a.nr, a.wt && a.frei && 'SAC ' + a.wt].filter(Boolean).join(', ')}</p>${anf(a)}${marken(a)}${ampel(a, d)}${a.stelle ? `<div class="hinweis gelb" data-stelle><b>Gemessen und ungeklärt</b><ul class="punkte">${a.stelle.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}${a.vergl ? vergleich(a) : ''}${problem(a, d)}${a.art == 'drin' ? '' : `<div class="liste">${rega()}</div>`}${fruehRuf(id, d)}${(x => (x ? `<p class="acht" data-acht>${x}</p>` : ''))(achtung(a, d))}${a.strasse ? `<p><b>Strasse:</b> ${a.strasse[0]} <a href="${a.strasse[1]}" target="_blank" rel="noopener">Quelle</a>. <a href="https://www.strassen.gr.ch/" target="_blank" rel="noopener">Strassenzustand jetzt</a></p>` : ''}${a.status ? `<p data-status><b>Stand:</b> ${a.status[0]} <a href="${a.status[1]}" target="_blank" rel="noopener">Bericht jetzt</a></p>` : ''}${a.bahn ? `<p data-bahn><b>Bahn:</b> ${a.bahn[0]} <a href="${a.bahn[1]}" target="_blank" rel="noopener">Zeiten</a>, <a href="${a.bahn[2]}" target="_blank" rel="noopener">Preise</a></p>` : ''}<p>${a.text}</p>${!bi && a.gpx ? karte(TOUR[a.gpx]?.w || GPX[a.gpx]) : ''}
  ${planb ? `<div class="fuss">${drin ? `<p>${I('tag')}Eingeplant für ${WTL[wtag(d)]}</p>` : `<button class="knopf${offi(a) && !(lstufe(a) >= 4 && !lAlt() && a.art != 'drin') ? ' voll' : ''} breit" data-pin="${id}">Für ${WTL[wtag(d)]} einplanen</button>`}</div>` : ''}
  <h2>Am ${WTL[wtag(d)]}</h2><p>${w ? warum(a, d) : 'Noch keine Wetterdaten für diesen Tag.'}</p>${f ? `<p>Über dem Grat steht die Sonne in ${ORT[a.sonne]} etwa von ${uhr(f[0])} bis ${uhr(f[1])} Uhr.</p>` : ''}${PLAN[id] ? `<div data-abl>${ablauf(id, d)}</div>${kehr ? `<label class="eing"><span>${d == jetzt().tag ? 'Heute' : 'An diesem Tag'} noch etwas vor? Zurück in Innerferrera bis</span><input type="time" id="termin" value="${termin(d)}"></label>` : ''}` + schlaf(id, d) : ''}${passTeil(a, d)}${TOUR[id] ? profilW(id) : ''}${unterwegs(id)}${naturTeil(id)}${mitSchuh(a) ? `<h2>${eigen() ? 'Schneeschuhe' : 'Schneeschuhe holen'}</h2><p>${leihText(a)}</p>${eigen() ? '' : leihTel(a)}<button class="knopf" data-geraet>Mieten oder kaufen?</button>` : ''}${a.mit ? `<h2>Mitnehmen</h2><ul class="punkte">${a.mit.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
  <h2>Gut zu wissen</h2><ul class="punkte" data-wissen>${wissen(a, d)
    .map(x => `<li>${x}</li>`)
    .join('')}</ul>
  <div class="liste">${reihe(`data-ueb="${a.ruhe}"`, 'atem', 'Übung: ' + UEBUNG[a.ruhe][0], UEBUNG[a.ruhe][1] + ' Minuten')}${a.tel ? rtel(a.tel[1], a.tel[0] + ' anrufen') : ''}${a.link ? rlink(a.link[1], a.link[0], '', 'info') : ''}${TOUR[id] ? reihe(`data-gpx="${id}"`, 'weg', 'Spur als GPX', 'Für Garmin Connect und andere Karten') : ''}</div>`,
    bi,
  );
  lagenAn(a);
  profilMal();
}
