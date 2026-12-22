/* Génère de nombreux tirages de chaque exercice pour verif.py. Usage : node verif/extraire.js > verif/tirages.json */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['maths', 'sources', 'verifies', 'questions', 'culture', 'calculs', 'chiffres', 'donnees', 'cas', 'moteur'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const fin = `
;(() => {
  const err = [], out = { calculs: {}, curseurs: {}, donnees: {}, bs: [], oblig: [] };
  for (const id of Object.keys(INDEX)) {
    const N = INDEX[id].k === 'qcm' ? 3 : 400;
    for (let g = 1; g <= N; g++) {
      const q = instancier(id, g * 7919);
      const txt = q.q + q.e + (q.piege || '') + (q.choix || []).map(c => c.h).join('|');
      if (/NaN|undefined|Infinity/.test(txt)) err.push(id + ' texte : ' + txt.slice(0, 200));
      if (q.choix) {
        if (q.choix.filter(c => c.ok).length !== 1) err.push(id + ' : nombre de bonnes réponses');
        if (new Set(q.choix.map(c => c.h)).size !== q.choix.length) err.push(id + ' : doublon');
        if (id !== 'g_temps' && q.choix.length !== 4) err.push(id + ' : ' + q.choix.length + ' choix, graine ' + g);
      }
      if (!q.s.length) err.push(id + ' : sans source');
      q.s.forEach(s => { if (!SOURCES[s.split(':')[0]]) err.push(id + ' source inconnue ' + s); });
      if (q.k === 'calcul') { const b = q.choix.find(c => c.ok).h; if (!q.e.includes(b.replace(/^[+]|^(Acheter|Vendre) | contrats$| M€$| €$| %$| pb$/g, '').replace(/ (€|%|M€|pb)$/, ''))) err.push(id + ' : réponse absente de l’explication ' + b + ' / ' + q.e); }
      if (q.k === 'calcul') (out.calculs[id] = out.calculs[id] || []).push([q.p, q.a]);
      if (q.k === 'donnee') (out.donnees[id] = out.donnees[id] || []).push([q.p, q.a, q.choix.map(c => [c.h, c.ok])]);
      if (q.k === 'curseur') { (out.curseurs[id] = out.curseurs[id] || []).push([q.p, q.a]); if (q.a < q.curseur.min || q.a > q.curseur.max) err.push(id + ' hors curseur ' + q.a); }
    }
  }
  for (const c of CAS) c.e.forEach(([q, ch], i) => { if (new Set(ch).size !== 4) err.push(c.id + i); });
  const r = hasard(5);
  for (let i = 0; i < 300; i++) { const a = [r.c(['c', 'p']), r.i(50, 150, 1), r.i(60, 140, 1), r.i(.05, 3, .05), r.i(-.01, .08, .005), r.i(0, .05, .005), r.i(.08, .8, .01)]; out.bs.push([a, M.bs(...a)]); }
  for (let i = 0; i < 100; i++) { const a = [r.i(0, 9, .5), r.i(.25, 10, .25), r.i(1, 40, 1), r.c([1, 2])]; out.oblig.push([a, M.oblig(...a)]); }
  /* biais de position et de longueur */
  const L = Object.values(BANQUE).flat(); out.plusLongue = L.filter(x => x[3][0].length > Math.max(...x[3].slice(1).map(c => c.length))).length / L.length;
  out.ids = L.map(x => x[0]); out.nb = Object.keys(INDEX).length; out.err = err;
  /* tirage : révisions, niveaux, répétition espacée */
  const E = neuf(); E.sel = ['vol']; const t = tirer(E, 10, r); out.tirage = t.length === 10 && t.every(i => INDEX[i].t === 'vol');
  E.opt.niv = 4; out.tirage4 = tirer(E, 5, r).every(i => INDEX[i].l === 4);
  /* aucune répétition dans une partie, ni avec la partie précédente */
  const P = neuf(); out.sansRepetition = true;
  for (let n = 0; n < 400; n++) { P.sel = n % 4 ? Object.keys(THEMES) : r.m(Object.keys(THEMES)).slice(0, 3); const av = new Set((P.vu || []).slice(-10)), L = tirer(P, n % 5 ? 10 : 25, r); if (new Set(L).size !== L.length || L.some(i => av.has(i))) out.sansRepetition = false; L.forEach(i => noter(P, instancier(i, n + 1), r.f() < .5, 0)); }
  const q = instancier('v1', 1); noter(E, q, true, 0); noter(E, q, true, 0); out.srs = E.q.v1.b === 1 && E.q.v1.d === jour() + 1; noter(E, q, false, 0); out.srs = out.srs && dues(E).includes('v1');
  return JSON.stringify(out);
})()`;
console.log(vm.runInNewContext(src + fin, { console, Math, Date }));
