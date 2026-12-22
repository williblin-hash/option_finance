/* Moteur : tirage des questions, répétition espacée, progression. Sans accès à la page. */
'use strict';
function hasard(graine) {
  let s = (graine >>> 0) || 1;
  const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return {
    f,
    i: (a, b, p) => +(a + p * Math.floor(f() * (Math.round((b - a) / p) + 1))).toFixed(6),
    c: l => l[Math.floor(f() * l.length)],
    m: l => { const t = l.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }
  };
}
/* Index de toutes les questions : id -> {t: thème, l: niveau, k: type} */
const INDEX = {};
Object.entries(BANQUE).forEach(([t, L]) => L.forEach(x => { INDEX[x[0]] = { t, l: x[1], k: 'qcm', x }; }));
Object.entries(CALCULS).forEach(([id, [t, l]]) => { INDEX[id] = { t, l, k: 'calcul' }; });
Object.entries(GRAPHES).forEach(([id, [t, l]]) => { INDEX[id] = { t, l, k: 'graphe' }; });
Object.entries(CURSEURS).forEach(([id, [t, l]]) => { INDEX[id] = { t, l, k: 'curseur' }; });
Object.entries(DONNEES).forEach(([id, [t, l]]) => { INDEX[id] = { t, l, k: 'donnee' }; });
const GENRES = { donnee: 'Donnée', qcm: 'Compréhension', calcul: 'Calcul', graphe: 'Graphique', curseur: 'Curseur', cas: 'Cas de desk' };

/* Réponses proposées pour un calcul : la bonne + trois erreurs, toutes distinctes une fois affichées */
function propositions(g, r) {
  const f = g.f, vus = new Set([f(g.a)]), ok = [], ecart = g.min !== undefined ? g.min : .02;
  const essai = x => {
    if (ok.length >= 3 || !isFinite(x)) return;
    const s = f(x);
    if (vus.has(s) || Math.abs(x - g.a) < Math.abs(g.a) * (g.tol || ecart)) return;
    if (ok.some(y => Math.abs(x - y) < Math.abs(y) * .004)) return;
    vus.add(s); ok.push(x);
  };
  g.w.forEach(essai);
  const base = g.a || Math.max(...g.w.map(Math.abs), 1);
  r.m([1.25, .8, 1.5, .6, 1.12, .88, 2, .5]).forEach(k => essai(base * k));
  return [g.a, ...ok].sort((a, b) => a - b).map(x => ({ h: f(x), ok: x === g.a }));
}
function instancier(id, graine) {
  const m = INDEX[id], r = hasard(graine), o = { id, t: m.t, l: m.l, k: m.k };
  if (m.k === 'qcm') {
    const [, , q, c, e, piege, s] = m.x;
    return Object.assign(o, { q, choix: r.m(c.map((h, i) => ({ h, ok: i === 0 }))), e, piege, s });
  }
  const [, , s, gen] = (m.k === 'calcul' ? CALCULS : m.k === 'graphe' ? GRAPHES : m.k === 'donnee' ? DONNEES : CURSEURS)[id], g = gen(r);
  Object.assign(o, { q: g.q, e: g.e, s: g.s || s, p: g.p, a: g.a });
  if (m.k === 'calcul') o.choix = propositions(g, r);
  if (m.k === 'graphe' || m.k === 'donnee') { o.svg = g.svg; o.choix = r.m(g.choix.map((h, i) => ({ h, ok: i === 0 }))); }
  if (m.k === 'curseur') o.curseur = g;
  return o;
}

/* ---------- Progression ---------- */
const INTERVALLES = [0, 1, 3, 7, 16, 35, 90];
const jour = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
const neuf = () => ({ v: 2, xp: 0, serie: { d: 0, n: 0, max: 0 }, q: {}, th: {}, sel: Object.keys(THEMES), opt: { chrono: false, long: 10, niv: 0 }, h: {} });
const forceTheme = (E, t) => E.th[t] === undefined ? 1.6 : E.th[t];
/* Maîtrise d’un thème : part des boîtes gagnées, plafonnée à la boîte 4 */
function maitrise(E, t) {
  const ids = Object.keys(INDEX).filter(i => INDEX[i].t === t);
  return ids.reduce((s, i) => s + Math.min(E.q[i] ? E.q[i].b : 0, 4) / 4, 0) / ids.length;
}
const dues = (E, th) => Object.keys(E.q).filter(i => INDEX[i] && (!th || th.includes(INDEX[i].t)) && E.q[i].d <= jour());
/* Ratées aujourd’hui : disponibles dans « À revoir », mais pas resservies dans la partie suivante */
const fraiches = E => new Set(E.vu || []);
function noter(E, q, ok, combo) {
  const id = q.id, x = E.q[id] || { b: 0, d: 0, n: 0, r: 0 }, j = jour();
  x.n++;
  if (ok) {
    x.r++;
    /* une même question ne monte que d’une boîte par jour */
    if (x.m !== j) { x.b = Math.min(x.b + 1, 6); x.m = j; }
    x.d = j + INTERVALLES[x.b];
  } else { x.b = Math.max(0, Math.min(x.b, 2) - 1); x.d = j; delete x.m; }
  E.q[id] = x;
  if (q.t) { const s = forceTheme(E, q.t), dif = q.l - s; E.th[q.t] = Math.max(1, Math.min(4, s + (ok ? .16 * Math.min(1.6, Math.max(.3, 1 + dif * .5)) : -.18 * Math.min(1.6, Math.max(.3, 1 - dif * .5))))); }
  const gain = ok ? Math.round(10 * q.l * (1 + Math.min(combo, 10) * .1)) : 0;
  E.xp += gain;
  const h = E.h[j] || [0, 0]; h[0]++; if (ok) h[1]++; E.h[j] = h;
  if (E.serie.d !== j) { E.serie.n = E.serie.d === j - 1 ? E.serie.n + 1 : 1; E.serie.d = j; E.serie.max = Math.max(E.serie.max, E.serie.n); }
  return gain;
}
const serieActive = E => E.serie.d >= jour() - 1 ? E.serie.n : 0;
/* Rang : 100 XP puis +60 par palier */
function rang(xp) {
  let n = 1, s = 100, r = xp;
  while (r >= s) { r -= s; n++; s += 60; }
  const T = ['Stagiaire', 'Analyste', 'Junior trader', 'Trader', 'Senior trader', 'Structureur', 'Head of desk', 'Market wizard'];
  return { n, reste: r, cible: s, titre: T[Math.min(T.length - 1, Math.floor((n - 1) / 3))] };
}
/* Tirage : révisions dues d’abord (40 % au plus), puis thème au hasard, puis niveau proche du tien */
function tirer(E, nb, r, o = {}) {
  const th = o.themes || E.sel, pris = new Set(), out = [];
  const recent = fraiches(E), D = r.m(dues(E, th).filter(i => o.revision || !recent.has(i))), max = o.revision ? nb : Math.ceil(nb * .4);
  D.slice(0, max).forEach(i => { pris.add(i); out.push(i); });
  if (!o.revision) {
    let garde = 0;
    while (out.length < nb && garde++ < 2000) {
      const t = r.c(th), ids = Object.keys(INDEX).filter(i => INDEX[i].t === t && !pris.has(i) && (!E.opt.niv || INDEX[i].l === E.opt.niv));
      if (!ids.length) continue;
      const f = forceTheme(E, t), w = ids.map(i => Math.exp(-Math.abs(INDEX[i].l - f - .2) * 1.3) * (E.q[i] ? (INDEX[i].k === 'qcm' ? .15 : .5) : 1) * (recent.has(i) ? 1e-6 : 1));
      let x = r.f() * w.reduce((a, b) => a + b, 0), k = 0;
      while ((x -= w[k]) > 0 && k < ids.length - 1) k++;
      pris.add(ids[k]); out.push(ids[k]);
    }
  }
  /* mémoire des 60 dernières questions, pour varier d’une partie à l’autre */
  E.vu = [...(E.vu || []).filter(i => !pris.has(i)), ...out].slice(-60);
  return r.m(out);
}
