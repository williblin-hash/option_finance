/* Questions générées à partir des données pays. Chiffres FMI : chiffres.js. Notations et taux : relevés au 22/12/2026. */
'use strict';
const RELEVE = '22 décembre 2026';
/* S&P, Moody’s, Fitch ; null si les sources divergent */
const NOTES = {
  FRA: ['A+', 'Aa3', 'A+'], DEU: ['AAA', 'Aaa', 'AAA'], ITA: ['BBB+', 'Baa2', 'BBB+'], ESP: ['A+', 'A3', 'A'], NLD: ['AAA', 'Aaa', 'AAA'], GRC: ['BBB', 'Baa3', 'BBB'], POL: ['A−', 'A2', 'A−'],
  GBR: ['AA', 'Aa3', 'AA−'], CHE: ['AAA', 'Aaa', 'AAA'], USA: ['AA+', 'Aa1', 'AA+'], CAN: ['AAA', 'Aaa', 'AA+'], MEX: ['BBB', 'Baa2', 'BBB−'], BRA: ['BB', 'Ba1', 'BB'], ARG: ['B−', 'B3', 'B−'],
  TUR: ['BB−', null, 'BB−'], CHN: ['A+', 'A1', 'A'], JPN: ['A+', 'A1', 'A'], KOR: ['AA', 'Aa2', 'AA−'], IND: ['BBB', 'Baa3', 'BBB−'], AUS: ['AAA', 'Aaa', 'AAA'], SAU: ['A+', 'Aa3', 'A+'], ZAF: ['BB', 'Ba2', 'BB']
};
const TAUX_DIR = [['la zone euro (dépôt)', 2.75, 'bce'], ['le Royaume-Uni', 4, 'boe'], ['le Japon', 1.5, 'boj'], ['la Suisse', 0, 'bri'], ['la Norvège', 4.5, 'nb'], ['la Russie', 14, 'rte'], ['le Brésil', 13.75, 'bri'], ['le Canada', 2.75, 'bri'], ['l’Australie', 4.85, 'bri'], ['l’Afrique du Sud', 7.25, 'bri']];
const SP = 'AAA AA+ AA AA− A+ A A− BBB+ BBB BBB− BB+ BB BB− B+ B B− CCC+ CCC'.split(' ');
const MO = 'Aaa Aa1 Aa2 Aa3 A1 A2 A3 Baa1 Baa2 Baa3 Ba1 Ba2 Ba3 B1 B2 B3 Caa1 Caa2'.split(' ');
const maj1 = s => s[0].toUpperCase() + s.slice(1);
const du = s => s.startsWith('les ') ? 'des ' + s.slice(4) : s.startsWith('le ') ? 'du ' + s.slice(3) : 'de ' + s;
/* n : nom, u : affichage, ec : écart minimal entre deux réponses, x : note de lecture */
const MESURES = {
  pib: { n: 'PIB nominal', u: v => nf(v, 0) + ' Md$', ec: (a, b) => Math.abs(Math.log(a / b)) > .28, l: 2, x: 'PIB en dollars courants : le taux de change compte autant que la croissance.' },
  croi: { n: 'croissance du PIB réel', u: v => nf(v, 1) + ' %', ec: (a, b) => Math.abs(a - b) >= 1.3, l: 3, x: 'Croissance en volume, donc corrigée de l’inflation.' },
  infl: { n: 'inflation moyenne', u: v => nf(v, 1) + ' %', ec: (a, b) => Math.abs(a - b) >= Math.max(1.4, .22 * Math.max(Math.abs(a), Math.abs(b))), l: 2, x: 'Moyenne annuelle des prix à la consommation, différente du glissement sur 12 mois. Pour les pays européens, c’est l’indice harmonisé (IPCH) : l’indice national, celui de l’Insee par exemple, peut s’en écarter.' },
  chom: { n: 'taux de chômage', u: v => nf(v, 1) + ' %', ec: (a, b) => Math.abs(a - b) >= Math.max(1.4, .2 * Math.max(a, b)), l: 2, x: 'Les définitions nationales diffèrent un peu : compare surtout les ordres de grandeur.' },
  dette: { n: 'dette publique brute', u: v => nf(v, 0) + ' % du PIB', ec: (a, b) => Math.abs(a - b) >= Math.max(9, .16 * Math.max(a, b)), l: 2, x: 'Dette brute de toutes les administrations. Le chiffre de Maastricht, publié par Eurostat, peut différer légèrement.' },
  solde: { n: 'solde public', u: v => (v > 0 ? '+' : '') + nf(v, 1) + ' % du PIB', ec: (a, b) => Math.abs(a - b) >= 1.6, l: 3, x: 'Un signe moins indique un déficit.' },
  hab: { n: 'PIB par habitant', u: v => nf(Math.round(v / 100) * 100, 0) + ' $', ec: (a, b) => Math.abs(Math.log(a / b)) > .25, l: 3, x: 'En dollars courants, sans corriger du coût de la vie local.' },
  courant: { n: 'solde courant', u: v => (v > 0 ? '+' : '') + nf(v, 1) + ' % du PIB', ec: (a, b) => Math.abs(a - b) >= 1.8, l: 4, x: 'Un excédent signifie que le pays épargne plus qu’il n’investit.' }
};
const LIRE = { pib: 'PIB', croi: 'Croissance', infl: 'Inflation', chom: 'Chômage', dette: 'Dette', solde: 'Solde public', hab: 'PIB par habitant', courant: 'Solde courant' };
const AN = [2022, 2023, 2024, 2025], val = (m, c, a) => CHIFFRES[m][c] ? CHIFFRES[m][c][a - 2020] : null;
const suite = (m, c) => AN.map(a => `${a} : ${MESURES[m].u(val(m, c, a))}`).join(' · ');
/* FMI et Banque mondiale divergent trop (définition de l’indice, exercice fiscal) : jamais demandées */
const DIVERGE = new Set(['croi AUS 2023', 'infl DEU 2022', 'infl FRA 2023', 'infl GBR 2022', 'infl GBR 2024', 'infl GRC 2023', 'infl NLD 2022']);
const DONNEES = {};
Object.entries(MESURES).forEach(([m, M]) => {
  /* valeur d’un pays : les mauvaises réponses sont de vraies valeurs d’autres pays ou années */
  DONNEES['n_' + m] = ['pays', M.l, ['fmi'], r => {
    const c = r.c(Object.keys(CHIFFRES[m])), a = r.c(AN.filter(b => !DIVERGE.has(`${m} ${c} ${b}`))), v = val(m, c, a), faux = [];
    const essai = x => { if (x !== null && faux.length < 3 && [v, ...faux].every(y => M.ec(x, y))) faux.push(x); };
    const V = Object.keys(CHIFFRES[m]).flatMap(k => AN.map(b => val(m, k, b)));
    /* d’abord des valeurs du même ordre de grandeur, pour que la question reste difficile */
    const loin = x => ['croi', 'solde', 'courant'].includes(m) ? Math.abs(x - v) > 6 : !(x > 0 && v > 0 && Math.abs(Math.log(x / v)) < 1.1);
    r.m(V.filter(x => x !== null)).sort((x, y) => loin(x) - loin(y)).forEach(essai);
    return { p: { m, c, a }, a: v, q: `${maj1(M.n)} ${du(PAYS[c])} en ${a} ?`, choix: [v, ...faux].map(M.u), e: `<b>${M.u(v)}</b> en ${a}.<br>${suite(m, c)}.<br>${M.x}` };
  }];
  /* classement entre quatre pays */
  DONNEES['m_' + m] = ['pays', Math.max(1, M.l - 1), ['fmi'], r => {
    const a = r.c(AN), haut = m === 'solde' ? false : r.f() < .7, out = [];
    while (out.length < 4) { out.length = 0; r.m(Object.keys(CHIFFRES[m]).filter(c => !DIVERGE.has(`${m} ${c} ${a}`))).forEach(c => { if (out.length < 4 && out.every(k => M.ec(val(m, c, a), val(m, k, a)))) out.push(c); }); }
    out.sort((x, y) => (val(m, y, a) - val(m, x, a)) * (haut ? 1 : -1));
    const quoi = { pib: haut ? 'le PIB nominal le plus élevé' : 'le PIB nominal le plus faible', croi: haut ? 'la croissance la plus forte' : 'la croissance la plus faible', infl: haut ? 'l’inflation la plus forte' : 'l’inflation la plus faible', chom: haut ? 'le chômage le plus élevé' : 'le chômage le plus bas', dette: haut ? 'la dette publique la plus lourde, en % du PIB' : 'la dette publique la plus légère, en % du PIB', solde: 'le plus gros déficit public, en % du PIB', hab: haut ? 'le PIB par habitant le plus élevé' : 'le PIB par habitant le plus faible', courant: haut ? 'le meilleur solde courant, en % du PIB' : 'le plus mauvais solde courant, en % du PIB' }[m];
    return { p: { m, a, haut, out }, a: out[0], q: `En ${a}, lequel de ces pays a ${quoi} ?`, choix: out.map(c => maj1(PAYS[c])), e: out.map((c, i) => `${i ? '' : '<b>'}${maj1(PAYS[c])} : ${M.u(val(m, c, a))}${i ? '' : '</b>'}`).join('<br>') + `<br>${M.x}` };
  }];
});
/* année du pic d’inflation */
DONNEES.n_pic = ['pays', 2, ['fmi'], r => {
  const Y = [2021, 2022, 2023, 2024, 2025], C = Object.keys(CHIFFRES.infl).filter(c => { const v = Y.map(a => val('infl', c, a)), s = v.slice().sort((a, b) => b - a); return s[0] - s[1] > .8; });
  const c = r.c(C), v = Y.map(a => val('infl', c, a)), k = v.indexOf(Math.max(...v)), faux = r.m(Y.filter((_, i) => i !== k)).slice(0, 3);
  return { p: { c }, a: Y[k], q: `Entre 2021 et 2025, en quelle année l’inflation moyenne ${du(PAYS[c])} a-t-elle été la plus forte ?`, choix: [Y[k], ...faux].map(String), e: `<b>${Y[k]}</b>, avec ${nf(v[k], 1)} %.<br>${Y.map((a, i) => `${a} : ${nf(v[i], 1)} %`).join(' · ')}.` };
}];
/* rang mondial */
DONNEES.n_rang = ['pays', 2, ['fmi'], r => {
  const i = r.i(0, 6, 1), c = RANG_PIB[i], faux = r.m(RANG_PIB.filter((x, j) => j !== i)).slice(0, 3), rg = i ? (i + 1) + 'e' : 'première';
  return { p: { i }, a: c, q: `Quelle est la ${rg} économie mondiale en 2025, en PIB nominal ?`, choix: [c, ...faux].map(k => maj1(PAYS[k])), e: `<b>${maj1(PAYS[c])}</b>. Classement : ${RANG_PIB.map((k, j) => `${j + 1}. ${maj1(PAYS[k])} (${nf(val('pib', k, 2025), 0)} Md$)`).join(', ')}.<br>En parité de pouvoir d’achat, la Chine passe devant les États-Unis.` };
}];
/* notations */
const NS = ['w:List_of_countries_by_credit_rating', 'atlas'];
['S&P', 'Moody’s', 'Fitch'].forEach((ag, k) => {
  const E = k === 1 ? MO : SP;
  DONNEES['n_note' + k] = ['pays', 2, NS, r => {
    const c = r.c(Object.keys(NOTES).filter(x => NOTES[x][k])), v = NOTES[c][k], i = E.indexOf(v), pr = r.m([-5, -4, -3, -2, 2, 3, 4, 5].map(d => i + d).filter(j => j >= 0 && j < 16)), out = [];
    pr.forEach(j => { if (out.length < 3 && out.every(x => Math.abs(x - j) > 1)) out.push(j); });
    for (let j = 0; out.length < 3; j++) if (j !== i && !out.includes(j)) out.push(j);
    const N = NOTES[c];
    return { p: { c, k }, a: v, q: `Quelle note ${ag} attribue-t-elle ${PAYS[c].startsWith('les ') ? 'aux ' + PAYS[c].slice(4) : PAYS[c].startsWith('le ') ? 'au ' + PAYS[c].slice(3) : 'à ' + PAYS[c]} ?`, choix: [v, ...out.map(j => E[j])], e: `<b>${v}</b> au ${RELEVE}, soit ${i < 10 ? 'investment grade' : 'high yield'}.<br>S&P : ${N[0]} · Moody’s : ${N[1] || 'non retenue ici, sources divergentes'} · Fitch : ${N[2]}.` };
  }];
});
DONNEES.n_ig = ['pays', 1, NS, r => {
  const hy = Object.keys(NOTES).filter(c => SP.indexOf(NOTES[c][0]) > 9), ig = Object.keys(NOTES).filter(c => SP.indexOf(NOTES[c][0]) <= 9), c = r.c(hy), f = r.m(ig).slice(0, 3);
  return { p: { c, f }, a: c, q: 'Lequel de ces pays est noté high yield par S&P ?', choix: [c, ...f].map(k => maj1(PAYS[k])), e: `<b>${maj1(PAYS[c])}</b>, noté ${NOTES[c][0]} au ${RELEVE}. La limite est BBB−.<br>${f.map(k => `${maj1(PAYS[k])} : ${NOTES[k][0]}`).join(' · ')}.` };
}];
DONNEES.n_aaa = ['pays', 2, NS, r => {
  const A = Object.keys(NOTES).filter(c => NOTES[c].join() === 'AAA,Aaa,AAA'), c = r.c(A), f = r.m(Object.keys(NOTES).filter(k => !A.includes(k) && SP.indexOf(NOTES[k][0]) < 8)).slice(0, 3);
  return { p: { c, f }, a: c, q: 'Lequel de ces pays garde le triple A chez les trois agences ?', choix: [c, ...f].map(k => maj1(PAYS[k])), e: `<b>${maj1(PAYS[c])}</b>. Situation au ${RELEVE} :<br>${f.map(k => `${maj1(PAYS[k])} : ${NOTES[k].map(x => x || '–').join(' / ')}`).join('<br>')}<br>(S&P / Moody’s / Fitch)` };
}];
/* taux directeurs */
DONNEES.n_taux = ["pays", 2, ["bri"], r => {
  const x = r.c(TAUX_DIR), faux = []; r.m([0, .5, 1.5, 2.75, 3.5, 4.5, 6, 7.25, 9.5, 11.5, 14, 17, 21, 30]).sort((a, b) => (Math.abs(a - x[1]) > 6) - (Math.abs(b - x[1]) > 6)).forEach(v => { if (faux.length < 3 && [x[1], ...faux].every(y => Math.abs(v - y) >= .9)) faux.push(v); });
  return { p: { n: x[0] }, a: x[1], s: [x[2]], q: `Taux directeur pour ${x[0]}, fin décembre 2026 ?`, choix: [x[1], ...faux].map(v => nf(v) + ' %'), e: `<b>${nf(x[1])} %</b>. Relevé de décembre 2026 :<br>${TAUX_DIR.map(t => `${maj1(t[0])} : ${nf(t[1])} %`).join('<br>')}` };
}];
DONNEES.n_tauxmax = ['pays', 1, ['bri', 'bce', 'boe', 'boj'], r => {
  const L = []; r.m(TAUX_DIR).forEach(x => { if (L.length < 4 && L.every(y => Math.abs(x[1] - y[1]) >= .5)) L.push(x); }); L.sort((a, b) => b[1] - a[1]);
  return { p: { L: L.map(x => x[0]) }, a: L[0][0], q: 'Fin décembre 2026, où le taux directeur est-il le plus élevé ?', choix: L.map(x => maj1(x[0])), e: L.map((x, i) => `${i ? '' : '<b>'}${maj1(x[0])} : ${nf(x[1])} %${i ? '' : '</b>'}`).join('<br>') };
}];
