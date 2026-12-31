// Was gerade gewählt ist: Tab, Tag, Filter, Auto. Dazu der Zugriff auf eine Tour.
import { TAGE, WEGE } from './inhalt.js';
import { LS } from './kern.js';
import { jetzt, kommt } from './zeit.js';

export let S = {
  tab: location.hash.slice(1) || 'heute',
  tag: TAGE.includes(jetzt().tag) ? jetzt().tag : kommt() ? TAGE[0] : TAGE[6],
  filter: 'alle',
  halt: 'inn',
  zeitWahl: null,
};
export const auto = () => LS.get('auto', false);
export const nah = (d, n) => TAGE[TAGE.indexOf(d) + n],
  weg = id => WEGE.find(w => w.id == id);
