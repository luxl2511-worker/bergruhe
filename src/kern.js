// Kleinste Helfer: Element suchen, Text entschärfen, Speicher br.*, Adresse der Seite.

export const $ = (s, e = document) => e.querySelector(s),
  esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const LS = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('br.' + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('br.' + k, JSON.stringify(v));
    } catch {}
  },
};
export const Q = new URLSearchParams(location.search);
