/* Interface */
'use strict';
const CLE = 'option-finance', $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const vue = $('#vue');
let E = neuf(), S = null, minuteur = 0;
function valide(x) {
  const n = neuf();
  if (!x || typeof x !== 'object' || typeof x.xp !== 'number') return null;
  const o = Object.assign(n, x); o.opt = Object.assign(neuf().opt, x.opt); o.serie = Object.assign(neuf().serie, x.serie);
  if (!Array.isArray(o.vu)) o.vu = [];
  /* mise à jour : les nouveaux thèmes sont cochés d’office, une seule fois */
  if (x.v !== 2) { o.sel = [...(Array.isArray(x.sel) ? x.sel : []), 'macro', 'pays', 'histoire', 'culture', 'actions', 'change', 'regul']; o.v = 2; }
  ['q', 'th', 'h'].forEach(k => { if (typeof o[k] !== 'object' || !o[k]) o[k] = {}; });
  o.sel = (Array.isArray(o.sel) ? o.sel : []).filter(t => THEMES[t]); if (!o.sel.length) o.sel = Object.keys(THEMES);
  return o;
}
try { E = valide(JSON.parse(localStorage.getItem(CLE))) || E; } catch (e) { /* stockage indisponible */ }
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch (e) { /* idem */ } };
const graine = () => (Math.random() * 4294967296) >>> 0;
const pct = x => Math.round(x * 100);
const total = Object.keys(INDEX).length;

function aller(v) {
  clearInterval(minuteur); S = null;
  document.body.classList.remove('jeu');
  $$('#nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ({ accueil, labo, progres, sources: pageSources })[v](); scrollTo(0, 0);
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) aller(b.dataset.v); });

/* ---------- Accueil ---------- */
function accueil() {
  const R = rang(E.xp), nd = dues(E).length, tout = E.sel.length === Object.keys(THEMES).length;
  vue.innerHTML = `
  <div class="tete"><div><h1>${R.titre}</h1><span class="doux petit num">Niveau ${R.n} · ${R.reste}/${R.cible} XP</span></div>
    <div class="serie"><b>${serieActive(E)}</b>jour${serieActive(E) > 1 ? 's' : ''} de suite</div></div>
  <div class="barre"><i style="width:${R.reste / R.cible * 100}%"></i></div>
  <div class="ligne" style="margin-top:18px"><h2 style="margin:0">Thèmes</h2><button class="lien" id="tout">${tout ? 'Tout décocher' : 'Tout cocher'}</button></div>
  <div class="puces">${Object.entries(THEMES).map(([k, t]) => `<button class="puce" data-t="${k}" aria-pressed="${E.sel.includes(k)}">${t.c}</button>`).join('')}</div>
  <h2>Niveau</h2>
  <div class="puces" id="niv">${['Adapté à moi', ...NIVEAUX.slice(1)].map((n, i) => `<button class="puce" data-n="${i}" aria-pressed="${E.opt.niv === i}">${n}</button>`).join('')}</div>
  <div style="margin-top:26px"><button class="gros" id="jouer">Partie rapide · 10 questions</button>
  <div class="duo"><button class="gros sec" id="long">Approfondi · 25</button><button class="gros sec" id="rev" ${nd ? '' : 'disabled'}>À revoir · ${nd}</button></div></div>
  <label class="ligne" style="padding:16px 2px"><span>Chrono<br><span class="doux petit">45 s par question, 90 s pour un calcul</span></span><input type="checkbox" class="tick" id="chrono" ${E.opt.chrono ? 'checked' : ''}></label>
  <h2>Cas de desk</h2>
  <div class="liste">${CAS.map((c, i) => `<button data-c="${i}"><span>${c.n}<br><span class="doux petit">${THEMES[c.t].c} · ${NIVEAUX[c.l]} · ${c.e.length} étapes</span></span><span class="doux">${E.q[c.id] && E.q[c.id].b ? '✓' : '›'}</span></button>`).join('')}</div>`;
  const maj = () => { sauver(); const y = scrollY; accueil(); scrollTo(0, y); };
  $$('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; E.sel = E.sel.includes(t) ? E.sel.filter(x => x !== t) : [...E.sel, t]; maj(); $(`[data-t=${t}]`).focus({ preventScroll: true }); });
  $$('[data-n]').forEach(b => b.onclick = () => { E.opt.niv = +b.dataset.n; maj(); });
  $('#tout').onclick = () => { E.sel = tout ? [] : Object.keys(THEMES); maj(); };
  $('#jouer').disabled = $('#long').disabled = !E.sel.length;
  $('#jouer').onclick = () => lancer(10); $('#long').onclick = () => lancer(25);
  $('#rev').onclick = () => lancer(Math.min(nd, 20), { revision: true, themes: Object.keys(THEMES) });
  $('#chrono').onchange = e => { E.opt.chrono = e.target.checked; sauver(); };
  $$('[data-c]').forEach(b => b.onclick = () => lancerCas(+b.dataset.c));
}

/* ---------- Partie ---------- */
function lancer(n, o = {}) {
  const ids = tirer(E, n, hasard(graine()), o);
  if (!ids.length) return;
  S = { file: ids.map(id => instancier(id, graine())), i: 0, ok: 0, n: 0, combo: 0, xp: 0, best: 0, rate: [], rejeu: () => lancer(n, o) };
  document.body.classList.add('jeu'); poser();
}
function lancerCas(k) {
  const c = CAS[k], r = hasard(graine());
  S = { cas: c, file: c.e.map(([q, ch, e], i) => ({ id: c.id + '_' + i, t: c.t, l: c.l, k: 'cas', q, choix: r.m(ch.map((h, j) => ({ h, ok: j === 0 }))), e, s: c.s })), i: 0, ok: 0, n: 0, combo: 0, xp: 0, best: 0, rate: [], rejeu: () => lancerCas(k) };
  document.body.classList.add('jeu'); poser();
}
function poser() {
  clearInterval(minuteur);
  const q = S.file[S.i], ch = q.k === 'calcul' || (q.choix && q.choix.every(c => /\d/.test(c.h) && c.h.length < 17));
  S.fini = false;
  vue.innerHTML = `
  <div class="haut"><button class="ferme" aria-label="Quitter la partie">×</button><div class="barre"><i style="width:${S.i / S.file.length * 100}%"></i></div><span class="combo">${S.combo > 1 ? '×' + S.combo : ''}</span></div>
  ${S.cas ? `<h1>${S.cas.n}</h1><div class="contexte">${S.cas.ctx}</div>` : ''}
  <div class="meta">${S.cas ? `Étape ${S.i + 1} sur ${S.file.length}` : `${THEMES[q.t].c} · ${NIVEAUX[q.l]} · ${GENRES[q.k]}`}<span id="temps" class="num" style="float:right"></span></div>
  <h2 class="question" tabindex="-1">${q.q}</h2>
  ${q.svg || ''}
  ${q.curseur ? `<div id="zone"></div><div class="valeur" id="val"></div><input type="range" id="cur" aria-label="Ta réponse" min="${q.curseur.min}" max="${q.curseur.max}" step="${q.curseur.pas}" value="${(q.curseur.min + q.curseur.max) / 2}"><button class="gros" id="valider" style="margin-top:12px">Valider</button>`
    : `<div class="choix ${ch ? 'chiffres' : ''}">${q.choix.map((c, i) => `<button data-i="${i}" data-l="${'ABCD'[i]}"><span>${c.h}</span></button>`).join('')}</div>`}
  <button class="passer">Je ne sais pas</button><div id="retour" aria-live="polite"></div>`;
  scrollTo(0, 0); $('.question').focus({ preventScroll: true });
  $('.ferme').onclick = () => { if (S.n) bilan(); else aller('accueil'); };
  $('.passer').onclick = () => repondre(-1);
  $$('.choix button').forEach(b => b.onclick = () => repondre(+b.dataset.i));
  if (q.curseur) {
    const c = $('#cur'), d = () => { $('#val').textContent = q.curseur.f(+c.value); c.setAttribute('aria-valuetext', q.curseur.f(+c.value)); if (q.curseur.graphe) $('#zone').innerHTML = q.curseur.graphe(+c.value); };
    c.oninput = d; d(); $('#valider').onclick = () => repondre(+c.value, true);
  }
  if (E.opt.chrono && !S.cas) {
    const fin = Date.now() + (q.k === 'calcul' ? 90 : 45) * 1000, t = () => { const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)), z = $('#temps'); if (z) z.textContent = s + ' s'; if (!s) repondre(-1, false, true); };
    t(); minuteur = setInterval(t, 250);
  }
}
function repondre(v, cur, temps) {
  if (!S || S.fini) return;
  S.fini = true; clearInterval(minuteur);
  const q = S.file[S.i], ok = cur ? Math.abs(v - q.a) <= q.curseur.tol + 1e-9 : v >= 0 && q.choix[v].ok;
  $('.passer').remove();
  if (q.curseur) { $('#cur').disabled = true; $('#valider').remove(); }
  $$('.choix button').forEach((b, i) => { b.disabled = true; if (q.choix[i].ok) b.classList.add('bon'); else if (i === v) b.classList.add('faux'); });
  let gain = 0;
  {
    S.n++;
    if (ok) { S.ok++; S.combo++; S.best = Math.max(S.best, S.combo); } else { S.combo = 0; S.rate.push(q); }
    if (S.cas) { /* un cas compte comme une seule question, notée à la fin */ gain = ok ? 10 * q.l : 0; E.xp += gain; }
    else {
      /* une question ratée ne revient jamais dans la même partie : elle va dans « À revoir » */
      gain = noter(E, q, ok, S.combo - 1);
    }
    S.xp += gain; sauver();
  }
  const refs = q.s.map(source), num = q.k === 'calcul' || q.k === 'curseur' || q.k === 'cas' || (q.k === 'donnee' && !/_(dette|solde)$/.test(q.id)) || VERIFIES.has(q.id);
  const sujet = encodeURIComponent('Erreur possible : question ' + q.id), dernier = S.i === S.file.length - 1;
  $('#retour').innerHTML = `<div class="retour ${ok ? 'ok' : 'ko'}"><h3>${ok ? 'Exact' + (gain ? ` · +${gain} XP` : '') : temps ? 'Temps écoulé' : v === -1 ? 'À retenir' : cur ? 'Raté : ' + q.curseur.f(q.a) : 'Pas tout à fait'}</h3>
  <p>${q.e}</p>${q.piege ? `<div class="piege"><b>Attention.</b> ${q.piege}</div>` : ''}
  <div class="refs">Sources<ul>${refs.map(r => `<li>${r.url ? `<a href="${r.url}" target="_blank" rel="noopener">${r.txt}</a>` : r.txt}</li>`).join('')}</ul>${num ? '' + (q.k === 'donnee' ? 'Donnée contrôlée auprès d’une deuxième source. ' : 'Résultat recalculé par un programme indépendant. ') + '' : ''}<a href="https://github.com/williblin-hash/option_finance/issues/new?title=${sujet}" target="_blank" rel="noopener">Signaler une erreur</a></div></div>
  <button class="gros suite">${dernier ? 'Voir le bilan' : 'Continuer'}</button>`;
  $('.suite').onclick = () => { S.i++; if (S.i < S.file.length) poser(); else bilan(); };
  $('.suite').focus({ preventScroll: true });
  $('#retour').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
}
function bilan() {
  clearInterval(minuteur);
  const T = S, p = T.ok / T.n;
  if (T.cas && T.n === T.file.length) { T.xp += noter(E, { id: T.cas.id, t: null, l: T.cas.l }, p >= .75, 0); sauver(); }
  document.body.classList.remove('jeu'); S = null;
  const pt = {}; T.file.slice(0, T.i + 1).slice(0, T.n).forEach(q => { const x = pt[q.t] = pt[q.t] || [0, 0]; x[0]++; if (!T.rate.includes(q)) x[1]++; });
  vue.innerHTML = `<div class="score"><strong>${T.ok}/${T.n}</strong><p class="doux" style="margin-top:10px">+${T.xp} XP${T.best > 2 ? ` · ${T.best} bonnes réponses d’affilée` : ''}</p>
  <h1>${p === 1 ? 'Sans faute.' : p >= .8 ? 'Très solide.' : p >= .5 ? 'Bonne base, encore des pièges à déminer.' : 'C’est là qu’on apprend le plus.'}</h1></div>
  ${T.cas ? '' : `<h2>Par thème</h2><div class="liste">${Object.entries(pt).map(([t, [n, k]]) => `<div><span>${THEMES[t].n}</span><span class="num">${k}/${n}</span></div>`).join('')}</div>`}
  ${T.rate.length ? `<h2>À revoir</h2>${T.rate.map(q => `<details><summary>${q.q}</summary><p><b>${q.choix ? q.choix.find(c => c.ok).h : q.curseur.f(q.a)}</b></p><p>${q.e}</p></details>`).join('')}${T.cas ? '' : '<p class="doux petit">Ces questions reviendront dans tes prochaines parties.</p>'}` : ''}
  <div style="margin-top:22px"><button class="gros" id="re">Rejouer</button><div style="height:10px"></div><button class="gros sec" id="fin">Accueil</button></div>`;
  scrollTo(0, 0);
  $('#re').onclick = () => { if (!T.cas && !E.sel.length) return aller('accueil'); T.rejeu(); if (!S) aller('accueil'); };
  $('#fin').onclick = () => aller('accueil');
}
addEventListener('keydown', e => {
  if (!S || S.fini || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = 'abcd'.indexOf(e.key.toLowerCase()), k = i >= 0 ? i : '1234'.indexOf(e.key), q = S.file[S.i];
  if (k >= 0 && q.choix && q.choix[k]) repondre(k);
});

/* ---------- Labo ---------- */
const L = { mode: 'option', st: 'Call acheté', g: 'pnl', S: 100, v: 25, T: 6, r: 2, c: 3, n: 10, y: 3 };
function labo() {
  const o = L.mode === 'option';
  const regle = (k, n, a, b, p, f) => `<div class="regle"><label class="ligne" for="r_${k}"><span>${n}</span><b data-a="${k}">${f(L[k])}</b></label><input type="range" id="r_${k}" data-k="${k}" min="${a}" max="${b}" step="${p}" value="${L[k]}"></div>`;
  const F = { S: nb(0), v: pc(0), T: x => nf(x, 1) + ' mois', r: pc(1), c: pc(2), n: x => x + ' ans', y: pc(2) };
  vue.innerHTML = `<h1>Labo</h1><p class="doux">Bouge les curseurs et regarde ce qui change.</p>
  <div class="puces" style="margin-bottom:14px"><button class="puce" data-m="option" aria-pressed="${o}">Options</button><button class="puce" data-m="bond" aria-pressed="${!o}">Obligation</button></div>
  ${o ? `<select id="st" aria-label="Stratégie">${Object.keys(STRATS).map(k => `<option ${k === L.st ? 'selected' : ''}>${k}</option>`).join('')}</select>
  <div class="puces" style="margin-bottom:12px">${[['pnl', 'P&L'], ...Object.entries(GREC)].map(([k, n]) => `<button class="puce" data-g="${k}" aria-pressed="${L.g === k}">${n}</button>`).join('')}</div>` : ''}
  <div id="courbe"></div><div class="chiffres2" id="res"></div>
  ${o ? regle('S', 'Sous-jacent', 60, 140, 1, F.S) + regle('v', 'Volatilité', 5, 80, 1, F.v) + regle('T', 'Temps restant', 0, 24, .5, F.T) + regle('r', 'Taux sans risque', -1, 8, .5, F.r)
    : regle('y', 'Rendement', .25, 10, .25, F.y) + regle('c', 'Coupon annuel', 0, 10, .25, F.c) + regle('n', 'Maturité', 1, 50, 1, F.n)}
  <p class="doux petit" id="note"></p>`;
  const maj = () => {
    if (o) {
      const J = STRATS[L.st], T = L.T / 12, som = (S, T) => J.reduce((a, [t, K, n]) => { const b = M.bs(t, S, K, T, L.r / 100, 0, L.v / 100); ['prix', 'delta', 'gamma', 'vega', 'theta'].forEach(k => { a[k] += n * b[k]; }); return a; }, { prix: 0, delta: 0, gamma: 0, vega: 0, theta: 0 });
      const p0 = strat.prime(J, .25, .5, .02), x = som(L.S, T), g = L.g;
      $('#courbe').innerHTML = g === 'pnl' ? graphe([{ f: s => som(s, T).prix - p0 }, { f: s => strat.fin(J, s) - p0, c: 'second' }], 60, 140, { x: L.S, y0: 0, titre: 'P&L' }) : graphe([{ f: s => som(s, T)[g] }], 60, 140, { x: L.S, y0: 0, titre: GREC[g] });
      $('#res').innerHTML = [['P&L', nf(x.prix - p0)], ['Valeur', nf(x.prix)], ['Delta', nf(x.delta)], ['Gamma', nf(x.gamma, 3)], ['Vega / pt', nf(x.vega, 3)], ['Theta / jour', nf(x.theta, 3)]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
      $('#note').textContent = `Position ouverte à ${nf(p0)}, avec un sous-jacent à 100, 6 mois, 25 % de vol et 2 % de taux. Strikes : ${J.map(j => j[1]).join(' / ')}. Trait plein : aujourd’hui ; pointillé : à l’échéance. Modèle de Black-Scholes, sans dividende.`;
    } else {
      const b = M.oblig(L.c, L.y, L.n), f = y => M.oblig(L.c, y, L.n).prix;
      $('#courbe').innerHTML = graphe([{ f }, { f: y => b.prix * (1 - b.mod * (y - L.y) / 100), c: 'second' }], .25, 10, { x: L.y, titre: 'Prix selon le rendement' });
      $('#res').innerHTML = [['Prix', nf(b.prix)], ['Dur. modifiée', nf(b.mod)], ['Convexité', nf(b.conv, 1)], ['Dur. Macaulay', nf(b.mac)], ['DV01, 1 M€', nf(b.dv01 * 1e4, 0) + ' €'], ['+100 pb', nf((f(L.y + 1) / b.prix - 1) * 100, 1) + ' %']].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
      $('#note').textContent = 'Prix en fonction du rendement. En pointillé : l’estimation par la duration seule. L’écart entre les deux courbes, c’est la convexité.';
    }
  };
  $$('[data-k]').forEach(i => i.oninput = () => { L[i.dataset.k] = +i.value; const t = F[i.dataset.k](+i.value); $(`[data-a=${i.dataset.k}]`).textContent = t; i.setAttribute('aria-valuetext', t); maj(); });
  $$('[data-m]').forEach(b => b.onclick = () => { L.mode = b.dataset.m; labo(); });
  $$('[data-g]').forEach(b => b.onclick = () => { L.g = b.dataset.g; $$('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b)); maj(); });
  if (o) $('#st').onchange = e => { L.st = e.target.value; maj(); };
  maj();
}

/* ---------- Progrès ---------- */
function progres() {
  const j = jour(), H = Object.values(E.h), n = H.reduce((s, x) => s + x[0], 0), k = H.reduce((s, x) => s + x[1], 0), vues = Object.keys(E.q).filter(i => INDEX[i]).length;
  const sem = Array.from({ length: 7 }, (_, i) => [j - 6 + i, (E.h[j - 6 + i] || [0, 0])[0]]), mx = Math.max(10, ...sem.map(x => x[1]));
  vue.innerHTML = `<h1>Progrès</h1><div class="chiffres2" style="margin-top:14px"><div><b>${n}</b>réponses</div><div><b>${n ? pct(k / n) + ' %' : '–'}</b>réussite</div><div><b>${E.serie.max}</b>meilleure série</div></div>
  <h2>7 derniers jours</h2><svg class="graphe" viewBox="0 0 340 110" role="img" aria-label="Réponses par jour">${sem.map(([d, v], i) => `<rect x="${14 + i * 46}" y="${88 - v / mx * 66}" width="34" height="${Math.max(2, v / mx * 66)}" rx="3" fill="${v ? 'var(--ambre)' : 'var(--trait)'}"/><text x="${31 + i * 46}" y="103" text-anchor="middle">${'dlmmjvs'[new Date(d * 864e5).getUTCDay()]}</text>${v ? `<text x="${31 + i * 46}" y="${82 - v / mx * 66}" text-anchor="middle">${v}</text>` : ''}`).join('')}</svg>
  <h2>Maîtrise par thème</h2>${Object.entries(THEMES).map(([t, x]) => { const m = maitrise(E, t); return `<div class="theme"><div class="ligne"><span>${x.n}</span><span class="doux num">${pct(m)} %</span></div><div class="barre"><i style="width:${m * 100}%"></i></div></div>`; }).join('')}
  <p class="doux petit">Une question compte comme maîtrisée après 4 réussites, chacune un jour différent. ${vues} questions vues sur ${total}.</p>
  <h2>Sauvegarde</h2><p class="doux petit">Ta progression reste sur cet appareil. Copie ce code pour la transférer ailleurs.</p>
  <textarea id="code" rows="3" aria-label="Code de sauvegarde" placeholder="Colle ici un code à restaurer"></textarea>
  <div class="duo" style="margin-top:0"><button class="gros sec" id="exp">Copier mon code</button><button class="gros sec" id="imp">Restaurer</button></div><p class="petit" id="msg" role="status" style="margin-top:12px"></p>
  <button class="lien" id="raz" style="color:var(--rouge)">Effacer ma progression</button>`;
  const dire = t => { $('#msg').textContent = t; };
  $('#exp').onclick = async () => { const c = btoa(JSON.stringify(E)); $('#code').value = c; try { await navigator.clipboard.writeText(c); dire('Code copié.'); } catch (e) { $('#code').select(); dire('Le code est affiché : copie-le à la main.'); } };
  $('#imp').onclick = () => { try { const x = valide(JSON.parse(atob($('#code').value.trim()))); if (!x) throw 0; if (!confirm('Remplacer la progression de cet appareil ?')) return; E = x; sauver(); progres(); } catch (e) { dire('Ce code n’est pas valide. Vérifie qu’il est complet.'); } };
  $('#raz').onclick = () => { if (confirm('Effacer définitivement toute ta progression ?')) { E = neuf(); sauver(); progres(); } };
}

/* ---------- Sources ---------- */
function pageSources() {
  const u = {}; const add = (s, id) => s.forEach(x => { const k = x.split(':')[0]; (u[k] = u[k] || new Set()).add(id); });
  Object.values(BANQUE).flat().forEach(x => add(x[6], x[0]));
  [CALCULS, GRAPHES, CURSEURS, DONNEES].forEach(o => Object.entries(o).forEach(([i, x]) => add(x[2], i))); CAS.forEach(c => add(c.s, c.id));
  vue.innerHTML = `<h1>Sources</h1><p>Chaque réponse cite ses références, avec la page ou la section quand elle existe. Les calculs, et les affirmations qui peuvent être testées par le calcul, sont vérifiés par un programme séparé.</p>
  <h2>Ouvrages et documents</h2><div class="liste">${Object.entries(SOURCES).filter(([k]) => u[k]).sort((a, b) => u[b[0]].size - u[a[0]].size).map(([k, s]) => `<div><span>${s.u ? `<a href="${s.u}" target="_blank" rel="noopener">${s.n}</a>` : s.n}</span><span class="doux num">${u[k].size}</span></div>`).join('')}</div>
  <p class="doux petit" style="margin-top:10px">Le nombre indique combien de questions s’appuient sur la source.</p>
  <h2>Contenu</h2><div class="liste">${Object.entries(THEMES).map(([t, x]) => { const n = Object.values(INDEX).filter(i => i.t === t); return `<div><span>${x.n}</span><span class="doux num">${n.length}</span></div>`; }).join('')}<div><span>Cas de desk</span><span class="doux num">${CAS.length}</span></div></div>
  <h2>Données pays</h2><p>Chiffres du FMI, édition d’octobre 2026, pour les années 2022 à 2025 : les plus récents peuvent être révisés. Notations et taux directeurs relevés au ${RELEVE}.</p>
  <h2>Limites</h2><p>Les formules sont des modèles : Black-Scholes, Bachelier ou une intensité de défaut constante simplifient la réalité. Les niveaux de marché des exercices sont inventés. Rien ici n’est un conseil d’investissement.</p>`;
}

aller('accueil');
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
