// Datum, Uhrzeit und Wochentag in Zürcher Zeit.
import { TAGE } from './inhalt.js';
import { Q } from './kern.js';

export const jetzt = () => {
  if (Q.get('date')) return { tag: Q.get('date'), min: zuMin(Q.get('time') || '08:00') };
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Zurich',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map(x => [x.type, x.value]),
  );
  return { tag: `${p.year}-${p.month}-${p.day}`, min: p.hour * 60 + +p.minute };
};
export const zuMin = s => +s.slice(0, 2) * 60 + +s.slice(3, 5),
  uhr = m => `${String((m / 60) | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const wtag = d => new Date(d + 'T12:00Z').getUTCDay(),
  WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  WTL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const lang = d => `${WTL[wtag(d)]}, ${+d.slice(8)}. ${d.slice(5, 7) == '12' ? 'Dezember' : 'Januar'}`;
export const typ = d => (['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'].includes(d) ? 'wk' : 'so');
export const kommt = () => jetzt().tag < TAGE[0],
  vorbei = () => jetzt().tag > TAGE[6];
