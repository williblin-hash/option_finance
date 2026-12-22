/* Exercices chiffrés : les nombres changent à chaque partie.
   Chaque générateur renvoie { p: paramètres, a: réponse, w: [erreurs typiques], q, e, f: format }.
   verif/verif.py recalcule chaque réponse avec une méthode indépendante. */
'use strict';
const pc = d => x => nf(x, d) + ' %', pb = d => x => nf(x, d) + ' pb', eu = d => x => nf(x, d) + ' €', nb = d => x => nf(x, d);
const sgn = f => x => (x > 0 ? '+' : '') + f(x);
const CALCULS = {
/* ---------- Obligations ---------- */
k_zero: ['oblig', 1, ['cfa:80', 'd1:10'], r => {
  const y = r.i(1.5, 5.5, .25), n = r.i(3, 15, 1), a = 100 / Math.pow(1 + y / 100, n);
  return { p: { y, n }, a, w: [100 - y * n, 100 / (1 + y * n / 100), 100 / Math.pow(1 + y / 100, n - 1)], f: nb(2),
    q: `Prix d’un zéro-coupon de nominal 100, maturité ${n} ans, taux ${nf(y)} % (annuel composé) ?`,
    e: `P = 100 / (1 + y)<sup>T</sup> = 100 / ${nf(1 + y / 100, 4)}<sup>${n}</sup> = <b>${nf(a)}</b>.` };
}],
k_couru: ['oblig', 1, ['cfa:57', 'd1:8'], r => {
  const c = r.i(1, 5, .25), j = r.i(40, 320, 1), P = r.i(92, 106, .1), a = P + c * j / 365;
  return { p: { c, j, P }, a, w: [P, P - c * j / 365, P + c, P + c * (365 - j) / 365], f: nb(3),
    q: `OAT à coupon annuel ${nf(c)} %, cotée ${nf(P)} (clean). ${j} jours se sont écoulés depuis le dernier coupon, sur une période de 365. Prix payé pour 100 de nominal ?`,
    e: `Couru = ${nf(c)} × ${j}/365 = ${nf(c * j / 365, 3)}. Dirty = clean + couru = <b>${nf(a, 3)}</b>.` };
}],
k_prix: ['oblig', 2, ['cfa:57', 'd1:8'], r => {
  const c = r.i(1, 6, .5), n = r.i(3, 8, 1); let y = r.i(1.5, 6, .5); if (y === c) y += .5;
  const a = M.oblig(c, y, n).prix;
  return { p: { c, y, n }, a, w: [100 + (c - y) * n, M.oblig(y, c, n).prix, M.oblig(c, y, n - 1).prix], f: nb(2),
    q: `Obligation ${n} ans, coupon annuel ${nf(c)} %, rendement ${nf(y)} %. Quel est son prix ?`,
    e: `P = Σ ${nf(c)}/(1+y)<sup>t</sup> + 100/(1+y)<sup>${n}</sup> = <b>${nf(a)}</b>. Repère : coupon ${c < y ? '&lt;' : '&gt;'} rendement, donc prix ${c < y ? 'sous' : 'au-dessus du'} ${c < y ? 'le ' : ''}pair. L’approximation 100 + (c − y) × n oublie l’actualisation.` };
}],
k_fwd: ['oblig', 2, ['cfa:80', 'd1:10'], r => {
  const z1 = r.i(1.5, 4, .1), z2 = z1 + r.c([-.6, -.4, .3, .5, .7, .9]), a = (Math.pow(1 + z2 / 100, 2) / (1 + z1 / 100) - 1) * 100;
  return { p: { z1, z2 }, a, w: [z2, (z1 + z2) / 2, z2 - z1, z1], f: pc(2),
    q: `Taux zéro-coupon : 1 an à ${nf(z1)} %, 2 ans à ${nf(z2)} %. Taux forward 1 an dans 1 an (1y1y) ?`,
    e: `f = (1 + z₂)² / (1 + z₁) − 1 = <b>${nf(a)} %</b>. De tête : 2 × z₂ − z₁ = ${nf(2 * z2 - z1)} %.` };
}],
k_be: ['oblig', 3, ['d4:16'], r => {
  const n = r.i(2.5, 4.5, .1), y = r.i(.2, 1.8, .1), a = ((1 + n / 100) / (1 + y / 100) - 1) * 100;
  return { p: { n, y }, a, w: [n + y, n, (n + y) / 2, y], f: pc(2),
    q: `OAT nominale 10 ans à ${nf(n)} %, OAT€i de même maturité à ${nf(y)} % réel. Breakeven d’inflation (Fisher exact) ?`,
    e: `BE = (1 + ${nf(n)} %)/(1 + ${nf(y)} %) − 1 = <b>${nf(a)} %</b>. La différence simple (${nf(n - y)} %) est une bonne approximation.` };
}],
k_5y5y: ['oblig', 3, ['d4:21'], r => {
  const s5 = r.i(1.6, 2.4, .05), s10 = s5 + r.c([.1, .15, .2, .25, -.1]), a = (Math.pow(Math.pow(1 + s10 / 100, 10) / Math.pow(1 + s5 / 100, 5), .2) - 1) * 100;
  return { p: { s5, s10 }, a, w: [(s5 + s10) / 2, s10, s5, s10 + 2 * (s10 - s5)], f: pc(2),
    q: `Swap d’inflation zéro-coupon : 5 ans à ${nf(s5)} %, 10 ans à ${nf(s10)} %. Taux 5y5y implicite ?`,
    e: `(1+s₁₀)¹⁰ = (1+s₅)⁵ (1+f)⁵, donc f = <b>${nf(a)} %</b>. De tête : 2 × s₁₀ − s₅ = ${nf(2 * s10 - s5)} %.` };
}],
k_linker: ['oblig', 3, ['aft', 'd4:14', 'd4:17'], r => {
  const P = r.i(94, 104, .5), c = r.i(.1, .9, .05), ir = r.i(1.08, 1.32, .01), a = (P + c) * ir * 10;
  return { p: { P, c, ir }, a, w: [P * ir * 10, (P + c) * 10, (P * ir + c) * 10, P * 10], f: x => nf(x, 2) + ' M€',
    q: `Tu achètes 1 000 M€ de nominal d’OAT€i : prix réel clean ${nf(P)}, couru réel ${nf(c)}, index ratio ${nf(ir)}. Montant réglé ?`,
    e: `(prix réel + couru réel) × index ratio = ${nf(P + c)} × ${nf(ir)} = ${nf((P + c) * ir, 3)} %, soit <b>${nf(a)} M€</b>. Le couru aussi est indexé.` };
}],
k_conv: ['oblig', 3, ['cfa:25'], r => {
  const pc0 = r.c([20, 25, 40, 50]), S = Math.round(pc0 * r.i(.7, 1.05, .05) * 100) / 100, P = Math.round(1000 * Math.max(S / pc0, .85) * r.i(1.05, 1.25, .05)), n = 1000 / pc0, a = P / (n * S) * 100 - 100;
  return { p: { pc0, S, P }, a, w: [P / 10 - 100, 100 - n * S / P * 100, pc0 / S * 100 - 100], f: pc(1),
    q: `Convertible de nominal 1 000 €, prix de conversion ${nf(pc0)} €, cotée ${nf(P, 0)} €. L’action vaut ${nf(S)} €. De combien le prix de la convertible dépasse-t-il sa valeur de conversion ?`,
    e: `Ratio = 1 000 / ${nf(pc0)} = ${nf(n, 0)} actions. Valeur de conversion = ${nf(n * S)} €. Prime = ${nf(P, 0)} / ${nf(n * S)} − 1 = <b>${nf(a, 1)} %</b>.` };
}],
/* ---------- Duration ---------- */
k_dconv: ['risque', 2, ['cfa:105', 'd1:14'], r => {
  const D = r.i(4, 18, .5), C = Math.round(D * D * r.i(1.1, 1.4, .05)), dy = r.c([-150, -100, 100, 150]), x = dy / 1e4, a = (-D * x + .5 * C * x * x) * 100;
  return { p: { D, C, dy }, a, w: [-D * x * 100, (-D * x + C * x * x) * 100, (-D * x - .5 * C * x * x) * 100, -a], f: sgn(pc(2)),
    q: `Duration modifiée ${nf(D, 1)}, convexité ${C}. Les taux ${dy > 0 ? 'montent' : 'baissent'} de ${Math.abs(dy)} pb. Variation estimée du prix ?`,
    e: `−D·Δy = ${nf(-D * x * 100)} % ; ½·C·Δy² = +${nf(.5 * C * x * x * 100)} %. Total : <b>${nf(a)} %</b>. Ne pas oublier le ½, ni que ce terme est toujours positif.` };
}],
k_dv01: ['risque', 2, ['d1:13'], r => {
  const N = r.c([10, 20, 25, 50]), P = r.i(88, 108, 1), D = r.i(3, 16, .1), a = N * 1e6 * P / 100 * D / 1e4;
  return { p: { N, P, D }, a, w: [N * 1e6 * D / 1e4, a * 10, a / 10, N * 1e6 * D / 1e4 * 100 / P], f: eu(0),
    q: `Tu détiens ${N} M€ de nominal d’une obligation au prix dirty de ${P}, duration modifiée ${nf(D, 1)}. DV01 ?`,
    e: `DV01 = nominal × prix × D<sub>mod</sub> × 0,0001 = ${nf(N * P / 100)} M€ × ${nf(D, 1)} × 0,0001 = <b>${nf(a, 0)} €</b>. Elle porte sur la valeur de marché, pas sur le nominal.` };
}],
k_hedge: ['risque', 3, ['d1:16', 'd2:13'], r => {
  const N = r.c([20, 30, 40, 60, 80]), P = r.i(92, 106, 1), D = r.i(6, 14, .1), Pc = r.i(94, 102, 1), Dc = r.i(7.4, 8.4, .1), cf = r.i(.7, .85, .01);
  const dp = N * 1e6 * P / 100 * D / 1e4, dc = 1e5 * Pc / 100 * Dc / 1e4, a = dp / (dc / cf);
  return { p: { N, P, D, Pc, Dc, cf }, a, w: [dp / dc, dp / (dc * cf), N * 10, N * 10 * D / Dc], f: x => nf(x, 0) + ' contrats',
    q: `Couvre ${N} M€ d’obligations (prix ${P}, duration ${nf(D, 1)}) avec un future de nominal 100 000 €. CTD : prix ${Pc}, duration ${nf(Dc, 1)}, facteur de conversion ${nf(cf)}. Combien de contrats vendre ?`,
    e: `DV01 position = ${nf(dp, 0)} €. DV01 du CTD par contrat = ${nf(dc, 1)} €. DV01 du future = ${nf(dc, 1)} / ${nf(cf)} = ${nf(dc / cf, 1)} €. Ratio = <b>${nf(a, 0)} contrats</b>.` };
}],
k_steep: ['risque', 3, ['d2:22', 'd1:13'], r => {
  const N = r.c([50, 100, 150, 200]), d2 = r.i(1.8, 2, .05), d10 = r.i(8, 8.8, .1), a = N * d2 / d10;
  return { p: { N, d2, d10 }, a, w: [N * d10 / d2, N, N / 5, N * Math.sqrt(d2 / d10)], f: x => nf(x, 1) + ' M€',
    q: `Steepener 2s10s neutre en DV01 : tu achètes ${N} M€ d’un 2 ans (duration ${nf(d2)}). Combien vendre du 10 ans (duration ${nf(d10, 1)}) ? Les deux titres sont au pair.`,
    e: `Égaliser les DV01 : N₁₀ × ${nf(d10, 1)} = ${N} × ${nf(d2)}, donc N₁₀ = <b>${nf(a, 1)} M€</b>. La jambe courte demande un nominal bien plus gros.` };
}],
k_carry: ['risque', 4, ['d1:18'], r => {
  const y = r.i(2.8, 4.2, .1), rp = r.i(1.8, 2.6, .1), rl = r.i(.5, 2.5, .5), D = r.i(6, 9, .1), a = ((y - rp) * 100 * .25 + D * rl) / D;
  return { p: { y, rp, rl, D }, a, w: [(y - rp) * 25 / D, (y - rp) * 100 / D, (y - rp) * 25 + D * rl, ((y - rp) * 100 + D * rl) / D], f: pb(1),
    q: `Obligation à ${nf(y)} %, repo à ${nf(rp)} %, duration ${nf(D, 1)}. Le roll-down fait gagner ${nf(rl, 1)} pb de rendement en 3 mois. De combien les taux peuvent-ils monter en 3 mois avant de perdre de l’argent ?`,
    e: `Carry = (${nf(y)} − ${nf(rp)}) × ¼ = ${nf((y - rp) * 25, 1)} centimes. Roll = ${nf(D, 1)} × ${nf(rl, 1)} pb = ${nf(D * rl, 1)} centimes. Point mort = total / duration = <b>${nf(a, 1)} pb</b>.` };
}],
/* ---------- Crédit ---------- */
k_el: ['credit', 1, ['cfa:119', 'cfa:120'], r => {
  const N = r.c([5, 10, 20, 50]), pd = r.i(.5, 4, .25), R = r.c([20, 30, 40, 60]), a = N * 1e6 * pd / 100 * (1 - R / 100);
  return { p: { N, pd, R }, a, w: [N * 1e6 * pd / 100 * R / 100, N * 1e6 * pd / 100, N * 1e6 * (1 - R / 100)], f: eu(0),
    q: `Exposition de ${N} M€, probabilité de défaut annuelle ${nf(pd)} %, recouvrement ${R} %. Perte attendue sur un an ?`,
    e: `EL = ${N} M€ × ${nf(pd)} % × (1 − ${R} %) = <b>${nf(a, 0)} €</b>. On multiplie par la part <i>perdue</i>, pas par la part recouvrée.` };
}],
k_pd: ['credit', 2, ['cfa:120', 'w:Credit_default_swap'], r => {
  const s = r.i(60, 480, 20), R = r.c([20, 25, 40, 50]), a = s / 100 / (1 - R / 100);
  return { p: { s, R }, a, w: [s / 100, s / 100 * (1 - R / 100), s / R, s / 100 / (R / 100) / 2], f: pc(2),
    q: `Un CDS cote ${s} pb, recouvrement supposé ${R} %. Probabilité de défaut annuelle implicite (approximation) ?`,
    e: `PD ≈ s / (1 − R) = ${nf(s / 100)} % / ${nf(1 - R / 100)} = <b>${nf(a)} %</b> par an, sous la probabilité risque-neutre.` };
}],
k_surv: ['credit', 3, ['w:Credit_default_swap'], r => {
  const s = r.i(100, 500, 50), R = 40, T = r.c([3, 5, 7, 10]), h = s / 1e4 / .6, a = (1 - Math.exp(-h * T)) * 100;
  return { p: { s, R, T }, a, w: [h * 100, Math.exp(-h * T) * 100, (1 - Math.exp(-s / 1e4 * T)) * 100, h * T * 100 * 1.15], f: pc(1),
    q: `CDS plat à ${s} pb, recouvrement 40 %. Probabilité implicite de défaut <b>cumulée</b> sur ${T} ans (intensité constante) ?`,
    e: `Intensité h = s/(1−R) = ${nf(h * 100)} %. PD cumulée = 1 − e<sup>−h·T</sup> = <b>${nf(a, 1)} %</b>. Multiplier simplement h par T surestime : on ne fait défaut qu’une fois.` };
}],
k_upf: ['credit', 3, ['cds:16', 'cds:3'], r => {
  const cp = r.c([100, 500]), s = cp === 100 ? r.i(130, 320, 10) : r.i(540, 800, 20), A = r.i(3.6, 4.6, .1), N = r.c([10, 20]), a = (s - cp) / 1e4 * A * N * 1e6;
  return { p: { cp, s, A, N }, a, w: [s / 1e4 * A * N * 1e6, (s - cp) / 1e4 * N * 1e6, (s - cp) / 1e4 * 5 * N * 1e6 * 1.1, cp / 1e4 * A * N * 1e6], f: eu(0),
    q: `CDS 5 ans, nominal ${N} M€, coupon fixe ${cp} pb, spread de marché ${s} pb, annuité risquée ${nf(A, 1)}. Upfront payé par l’acheteur de protection ?`,
    e: `Upfront ≈ (spread − coupon) × annuité risquée × nominal = ${s - cp} pb × ${nf(A, 1)} × ${N} M€ = <b>${nf(a, 0)} €</b>, hors couru.` };
}],
k_oas: ['credit', 2, ['cfa:70'], r => {
  const z = r.i(120, 380, 5), o = r.i(20, 90, 5), a = z - o;
  return { p: { z, o }, a, w: [z + o, z, o], f: pb(0),
    q: `Obligation corporate callable : Z-spread de ${z} pb, valeur de l’option ${o} pb. OAS ?`,
    e: `OAS = ${z} − ${o} = <b>${a} pb</b> : c’est ce qu’il reste pour rémunérer crédit et liquidité.` };
}],
k_cva: ['credit', 4, ['w:Credit_valuation_adjustment'], r => {
  const E = r.i(4, 20, 1), s = r.i(100, 400, 20), T = r.c([1, 2, 3]), h = s / 1e4 / .6, a = .6 * E * 1e6 * (1 - Math.exp(-h * T));
  return { p: { E, s, T }, a, w: [E * 1e6 * (1 - Math.exp(-h * T)), .4 * E * 1e6 * (1 - Math.exp(-h * T)), .6 * E * 1e6 * (1 - Math.exp(-s / 1e4 * T))], f: eu(0),
    q: `Exposition positive attendue constante de ${E} M€ (déjà actualisée) sur ${T} an${T > 1 ? 's' : ''}. CDS de la contrepartie : ${s} pb plat, recouvrement 40 %. CVA (exposition et défaut indépendants) ?`,
    e: `PD = 1 − e<sup>−${nf(h * 100)} % × ${T}</sup> = ${nf((1 - Math.exp(-h * T)) * 100)} %. CVA = LGD × exposition × PD = 60 % × ${E} M€ × PD = <b>${nf(a, 0)} €</b>.` };
}],
/* ---------- Swaps & futures ---------- */
k_stir: ['swaps', 1, ['d2:18', 'cfa:199'], r => {
  const n = r.i(20, 200, 10), p0 = r.i(97, 98.5, .05), m = r.c([-14, -9, -6, 7, 11, 16]), a = n * m * 25;
  return { p: { n, p0, m }, a, w: [-a, n * m * 100, n * m * 10, a / 2], f: sgn(eu(0)),
    q: `Tu achètes ${n} futures Euribor 3 mois à ${nf(p0, 2)} et tu les revends à ${nf(p0 + m / 100, 2)}. P&L ? (nominal 1 M€)`,
    e: `Valeur du pb = 1 000 000 × 0,01 % × 3/12 = 25 €. Le prix varie de ${m > 0 ? '+' : '−'}${Math.abs(m)} pb : ${n} × ${m > 0 ? '' : '−'}${Math.abs(m)} × 25 = <b>${nf(a, 0)} €</b>.` };
}],
k_mtm: ['swaps', 2, ['d2:8'], r => {
  const N = r.c([50, 100, 200]), K = r.i(2, 3.4, .05), d = r.c([-45, -30, -20, 25, 35, 50]), A = r.i(4.4, 8.8, .1), pay = r.c([1, -1]), a = pay * d / 1e4 * A * N * 1e6;
  return { p: { N, K, d, A, pay }, a, w: [-a, pay * d / 1e4 * N * 1e6, a / A * 10], f: sgn(eu(0)),
    q: `Tu es ${pay > 0 ? 'payeur' : 'receveur'} du fixe à ${nf(K)} % sur ${N} M€. Le taux par est maintenant ${nf(K + d / 100)} %, l’annuité ${nf(A, 1)}. MtM ?`,
    e: `MtM payeur = (S − K) × A × N = ${nf(d, 0)} pb × ${nf(A, 1)} × ${N} M€ = ${nf(pay * a, 0)} €. ${pay > 0 ? 'Tu es payeur' : 'Tu es receveur, donc signe opposé'} : <b>${nf(a, 0)} €</b>.` };
}],
k_par: ['swaps', 3, ['d1:10', 'd2:8'], r => {
  const z = [r.i(1.8, 2.6, .1)]; z.push(z[0] + r.i(.1, .5, .1), 0); z[2] = z[1] + r.i(.1, .5, .1);
  const P = z.map((x, i) => Math.round(1e4 / Math.pow(1 + x / 100, i + 1)) / 1e4), A = P[0] + P[1] + P[2], a = (1 - P[2]) / A * 100;
  return { p: { P }, a, w: [(1 - P[2]) / 3 * 100, (1 / P[2] - 1) / 3 * 100 * 1.03, (1 - P[2]) / P[2] / A * 100, (P[1] / P[2] - 1) * 100], f: pc(3),
    q: `Facteurs d’actualisation : 1 an ${nf(P[0], 4)}, 2 ans ${nf(P[1], 4)}, 3 ans ${nf(P[2], 4)}. Taux par d’un swap 3 ans à paiement annuel (une seule courbe) ?`,
    e: `S = (1 − P₃) / (P₁ + P₂ + P₃) = ${nf(1 - P[2], 4)} / ${nf(A, 4)} = <b>${nf(a, 3)} %</b>. Le dénominateur est l’annuité.` };
}],
k_irr: ['swaps', 4, ['d2:13', 'd2:16'], r => {
  const F = r.i(124, 134, .1), cf = r.i(.7, .8, .0025), c0 = r.i(.3, 1.2, .1), j = r.c([45, 60, 75, 90]), c1 = Math.round((c0 + 2.6 * j / 365) * 100) / 100;
  const rt = r.i(1.4, 2.8, .1), P = Math.round(((F * cf + c1) / (1 + rt / 100 * j / 360) - c0) * 100) / 100, D = P + c0, a = (F * cf + c1 - D) / D * 360 / j * 100;
  return { p: { F, cf, c0, c1, j, P }, a, w: [(F * cf - P) / P * 360 / j * 100, (F * cf + c1 - D) / D * 100, a + (c1 - c0) / D * 100, a * 2], f: pc(2),
    q: `CTD : prix clean ${nf(P)}, couru ${nf(c0)}. Future à ${nf(F)}, facteur ${nf(cf, 4)}. Couru à la livraison ${nf(c1)}, dans ${j} jours. Repo implicite (base 360) ?`,
    e: `Tu paies ${nf(P)} + ${nf(c0)} = ${nf(D)}. Tu reçois ${nf(F)} × ${nf(cf, 4)} + ${nf(c1)} = ${nf(F * cf + c1, 3)}. Rendement × 360/${j} = <b>${nf(a)} %</b>. Oublier les courus fausse tout.` };
}],
k_fra: ['swaps', 4, ['cfa:195'], r => {
  const N = r.c([10, 20, 50]), K = r.i(1.8, 3, .1), d = r.c([-60, -40, 40, 60, 80]), L = K + d / 100, b = N * 1e6 * d / 1e4 / 2, a = b / (1 + L / 200);
  return { p: { N, K, L }, a, w: [b, 2 * a, -a, b / (1 + L / 100) * .9], f: sgn(eu(0)),
    q: `Acheteur d’un FRA 3×9 (taux à 6 mois) à ${nf(K)} % sur ${N} M€. Au fixing, le taux 6 mois sort à ${nf(L)} %. Montant réglé (période de 0,5 an) ?`,
    e: `Différence d’intérêts = ${N} M€ × ${nf(d / 100)} % × 0,5 = ${nf(b, 0)} €, due en fin de période. Payée au début : ÷ (1 + ${nf(L)} % × 0,5) = <b>${nf(a, 0)} €</b>.` };
}],
k_repo: ['swaps', 2, ['cfa:41', 'cfa:42'], r => {
  const V = r.c([10, 20, 50]), m = r.c([102, 103, 105]), rr = r.i(1.8, 3.2, .1), j = r.c([7, 14, 30, 90]), L = V * 1e6 / (m / 100), a = L * rr / 100 * j / 360;
  return { p: { V, m, rr, j }, a, w: [V * 1e6 * rr / 100 * j / 360, L * rr / 100, L * rr / 100 * j / 360 * m / 100 * m / 100], f: eu(0),
    q: `Repo : ${V} M€ de titres en valeur de marché, marge initiale de ${m} %, taux ${nf(rr)} %, ${j} jours (base 360). Intérêts payés ?`,
    e: `Cash reçu = ${V} M€ / ${nf(m / 100)} = ${nf(L, 0)} €. Intérêts = cash × ${nf(rr)} % × ${j}/360 = <b>${nf(a, 0)} €</b>.` };
}],
/* ---------- Options ---------- */
k_fwdeq: ['options', 2, ['cfa:188', 'cfa:191'], r => {
  const S = r.i(40, 160, 5), rr = r.i(2, 5, .5), q = r.i(1, 3.5, .5), T = r.c([.5, 1, 2]), a = S * Math.exp((rr - q) / 100 * T);
  return { p: { S, rr, q, T }, a: a, w: [S * Math.exp(rr / 100 * T), S * Math.exp((rr + q) / 100 * T), S * Math.exp((q - rr) / 100 * T - .002), S * Math.exp(-q / 100 * T)], f: nb(2), tol: .001,
    q: `Action à ${S}, taux continu ${nf(rr, 1)} %, rendement de dividende continu ${nf(q, 1)} %. Prix à terme à ${nf(T, 1)} an${T > 1 ? 's' : ''} ?`,
    e: `F = S·e<sup>(r − q)·T</sup> = ${S} × e<sup>${nf((rr - q) * T)} %</sup> = <b>${nf(a)}</b>. Le dividende réduit le coût de portage.` };
}],
k_parite: ['options', 2, ['cfa:214', 'cfa:215'], r => {
  const S = r.i(80, 120, 2), K = r.c([90, 95, 100, 105, 110]), rr = r.i(2, 5, .5), T = r.c([.5, 1]), v = r.i(18, 35, 1), C = Math.round(M.bs('c', S, K, T, rr / 100, 0, v / 100).prix * 100) / 100, a = C - S + K * Math.exp(-rr / 100 * T);
  return { p: { S, K, rr, T, C }, a, w: [C - S + K, C + S - K * Math.exp(-rr / 100 * T), Math.max(K - S, 0), C], f: nb(2),
    q: `Call européen ${K} à ${nf(C)}. Action à ${S}, sans dividende, taux continu ${nf(rr, 1)} %, échéance ${nf(T, 1)} an. Prix du put de même strike ?`,
    e: `P = C − S + K·e<sup>−rT</sup> = ${nf(C)} − ${S} + ${nf(K * Math.exp(-rr / 100 * T))} = <b>${nf(a)}</b>. Oublier l’actualisation du strike donnerait ${nf(C - S + K)}.` };
}],
k_bino: ['options', 3, ['cfa:219', 'cfa:220'], r => {
  const S = r.c([50, 80, 100]), u = r.c([1.1, 1.2, 1.25]), d = r.c([.8, .85, .9]), rr = r.i(1, 5, 1), K = S, p = (1 + rr / 100 - d) / (u - d), a = p * (S * u - K) / (1 + rr / 100);
  return { p: { S, u, d, rr, K }, a, w: [.5 * (S * u - K) / (1 + rr / 100), p * (S * u - K), (S * u - K) * (1 - p) / (1 + rr / 100), S * u - K], f: nb(2),
    q: `Arbre à une période : S = ${S}, hausse × ${nf(u)}, baisse × ${nf(d)}, taux ${rr} % sur la période. Valeur du call de strike ${K} ?`,
    e: `p = (1 + r − d)/(u − d) = ${nf(p, 4)}. C = p × ${nf(S * u - K)} / ${nf(1 + rr / 100)} = <b>${nf(a)}</b>. La probabilité réelle n’intervient pas.` };
}],
k_ratio: ['options', 2, ['cfa:219'], r => {
  const S = r.c([50, 80, 100, 120]), up = r.c([10, 20, 25]), dn = r.c([10, 15, 20]), Su = S * (1 + up / 100), Sd = S * (1 - dn / 100), K = Math.round(S * r.c([.95, 1, 1.05])), a = (Su - K) / (Su - Sd);
  return { p: { Su, Sd, K }, a, w: [1 - a, .5, (Su - K) / Su, (Su - S) / (S - Sd) / 2 + .02], f: nb(3),
    q: `Dans un arbre à une période, l’action (${S}) vaudra ${nf(Su)} ou ${nf(Sd)}. Combien d’actions acheter pour couvrir la vente d’un call de strike ${K} ?`,
    e: `h = (C<sub>u</sub> − C<sub>d</sub>) / (S<sub>u</sub> − S<sub>d</sub>) = (${nf(Su - K)} − 0) / ${nf(Su - Sd)} = <b>${nf(a, 3)}</b>. C’est l’ancêtre discret du delta.` };
}],
k_spread: ['options', 1, ['cfa:174', 'cfa:208'], r => {
  const K1 = r.i(90, 110, 5), g = r.c([5, 10, 15]), K2 = K1 + g, p1 = r.i(4, 7, .1), p2 = Math.round((p1 - g * r.i(.25, .4, .05)) * 10) / 10, S = K2 + r.i(2, 12, 1), a = g - (p1 - p2);
  return { p: { K1, K2, p1, p2, S }, a, w: [S - K1 - (p1 - p2), g, g - p1, p1 - p2], f: sgn(nb(2)),
    q: `Call spread : achat du call ${K1} à ${nf(p1)}, vente du call ${K2} à ${nf(p2)}. À l’échéance, S = ${S}. P&L par action ?`,
    e: `Au-dessus de ${K2}, le payoff plafonne à ${g}. Prime nette = ${nf(p1 - p2)}. P&L = ${g} − ${nf(p1 - p2)} = <b>${nf(a)}</b>.` };
}],
/* ---------- Grecques ---------- */
k_dg: ['grecques', 2, ['oicg', 'w:Greeks_(finance)'], r => {
  const d = r.i(.3, .7, .05), g = r.i(.02, .06, .005), x = r.c([-4, -3, 3, 4, 5]), n = r.c([100, 500, 1000]), a = n * (d * x + .5 * g * x * x);
  return { p: { d, g, x, n }, a, w: [n * d * x, n * (d * x + g * x * x), n * (d * x - .5 * g * x * x)], f: sgn(eu(0)),
    q: `${n} calls achetés : delta ${nf(d)}, gamma ${nf(g, 3)}. L’action ${x > 0 ? 'gagne' : 'perd'} ${Math.abs(x)} €. P&L estimé (delta + gamma) ?`,
    e: `Par option : ${nf(d)} × ${nf(x, 0)} + ½ × ${nf(g, 3)} × ${x * x} = ${nf(d * x + .5 * g * x * x, 4)}. × ${n} = <b>${nf(a, 0)} €</b>. Le gamma est favorable dans les deux sens.` };
}],
k_gt: ['grecques', 3, ['d3:12', 'd3:14'], r => {
  const G = r.c([200, 400, 500, 800]), im = r.i(64, 96, 4), m = r.i(2, 10, 1), be2 = im * im / 252, a = .5 * G * (m * m - be2);
  return { p: { G, im, m }, a, w: [.5 * G * m * m, G * (m * m - be2), -.5 * G * be2, .5 * G * (m - im / Math.sqrt(252))], f: sgn(eu(0)),
    q: `Straddle de swaptions couvert en delta : gamma ${G} €/pb², vol implicite ${im} pb/an. Aujourd’hui, le taux bouge de ${m} pb. P&L du jour ?`,
    e: `P&L = ½·Γ·(ΔF² − σ²/252) = ½ × ${G} × (${m * m} − ${nf(be2, 1)}) = <b>${nf(a, 0)} €</b>. Point mort : ${nf(im / Math.sqrt(252), 1)} pb par jour.` };
}],
k_rehedge: ['grecques', 3, ['w:Greeks_(finance)', 'w:Delta_neutral'], r => {
  const n = r.c([1000, 2000, 5000]), g = r.i(.015, .05, .005), x = r.c([-5, -4, 3, 4, 6]), a = -n * g * x * -1;
  return { p: { n, g, x }, a, w: [-a, a / 2, n * g], f: x => (x > 0 ? 'Acheter ' : 'Vendre ') + nf(Math.abs(x), 0),
    q: `Tu as <b>vendu</b> ${n} calls (gamma unitaire ${nf(g, 3)}) et tu es delta-neutre. L’action ${x > 0 ? 'monte' : 'baisse'} de ${Math.abs(x)} €. Combien d’actions traiter pour te recouvrir ?`,
    e: `Delta du book : −${n} × ${nf(g, 3)} × ${nf(x, 0)} = ${nf(-n * g * x, 0)}. Il faut l’opposé : <b>${x > 0 ? 'acheter' : 'vendre'} ${nf(Math.abs(a), 0)} actions</b>. Short gamma : on achète plus haut et on vend plus bas.` };
}],
k_gcash: ['grecques', 4, ['w:Greeks_(finance)'], r => {
  const S = r.c([50, 80, 100, 200]), n = r.c([1000, 5000, 10000]), v = r.c([16, 20, 25, 32]), T = r.c([.25, .5, 1]), g = Math.round(M.phi(.5 * v / 100 * Math.sqrt(T)) / (S * v / 100 * Math.sqrt(T)) * 1e5) / 1e5, a = n * g * S * S / 100;
  return { p: { S, n, g }, a, w: [n * g * S, n * g * S * S, a / 2, n * g * S / 100], f: eu(0),
    q: `${nf(n, 0)} options, gamma unitaire ${nf(g, 5)}, action à ${S} €. De combien varie ton delta <b>en euros</b> pour un mouvement de 1 % (à prix d’action constant dans la conversion) ?`,
    e: `ΔDelta en titres = n·Γ·(1 % × S) = ${nf(n * g * S / 100, 1)}. En euros : × ${S} = n·Γ·S²/100 = <b>${nf(a, 0)} €</b>. C’est le <i>gamma cash</i> à 1 %.` };
}],
/* ---------- Volatilité ---------- */
k_jour: ['vol', 1, ['d3:8'], r => {
  const v = r.i(12, 48, 2), S = r.c([100, 200, 4000, 5000]), a = S * v / 100 / Math.sqrt(252);
  return { p: { v, S }, a, w: [S * v / 100 / 252, S * v / 100 / 12, S * v / 100 / Math.sqrt(12), S * v / 100 / Math.sqrt(52)], f: nb(2),
    q: `Sous-jacent à ${nf(S, 0)}, vol implicite ${v} %. Amplitude d’un écart-type quotidien (252 jours) ?`,
    e: `${nf(S, 0)} × ${v} % / √252 = <b>${nf(a)}</b>, soit ${nf(v / Math.sqrt(252))} %. De tête : diviser la vol par 16.` };
}],
k_atm: ['vol', 2, ['bach:2.1'], r => {
  const S = r.c([50, 100, 200, 4000]), v = r.c([15, 20, 25, 30]), T = r.c([.25, 1, .5]), a = S * v / 100 * Math.sqrt(T / (2 * Math.PI));
  return { p: { S, v, T }, a, w: [2 * a, S * v / 100 * T * .55, S * v / 100 * Math.sqrt(T)], f: nb(2),
    q: `Sans calculatrice : prix approché d’un call à la monnaie forward (F = ${nf(S, 0)}, vol ${v} %, ${nf(T)} an, taux nuls) ?`,
    e: `C ≈ 0,4 × F × σ × √T = 0,4 × ${nf(S, 0)} × ${v} % × ${nf(Math.sqrt(T), 3)} = <b>${nf(a)}</b>. Le straddle vaut le double.` };
}],
k_fvol: ['vol', 3, ['w:Forward_volatility'], r => {
  const T1 = r.c([.25, .5, 1]), T2 = T1 * r.c([2, 3, 4]), v1 = r.i(15, 26, 1), v2 = v1 + r.c([-2, -1, 1, 2, 3]), a = Math.sqrt((v2 * v2 * T2 - v1 * v1 * T1) / (T2 - T1));
  return { p: { T1, T2, v1, v2 }, a, w: [(v2 * T2 - v1 * T1) / (T2 - T1), (v1 + v2) / 2, v2, Math.sqrt(v2 * v2 * T2 - v1 * v1 * T1)], f: pc(2), min: .003,
    q: `Vol implicite ATM : ${v1} % à ${nf(T1)} an, ${v2} % à ${nf(T2)} an. Vol forward entre ces deux dates ?`,
    e: `Les <b>variances</b> s’additionnent : σ² = (${v2}² × ${nf(T2)} − ${v1}² × ${nf(T1)}) / ${nf(T2 - T1)}, soit σ = <b>${nf(a)} %</b>. Faire la même chose sur les vols est l’erreur classique.` };
}],
k_var: ['vol', 4, ['w:Variance_swap'], r => {
  const V = r.c([50, 100, 200]), K = r.i(16, 26, 1), x = K + r.c([-6, -4, 5, 8, 12]), a = V * 1000 * (x * x - K * K) / (2 * K);
  return { p: { V, K, x }, a, w: [V * 1000 * (x - K), V * 1000 * (x * x - K * K), V * 1000 * (x * x - K * K) / K], f: sgn(eu(0)),
    q: `Acheteur d’un variance swap : strike ${K}, notionnel vega ${V} 000 € par point. Vol réalisée ${x}. P&L à l’échéance ?`,
    e: `Notionnel de variance = ${V} 000 / (2 × ${K}). P&L = × (${x}² − ${K}²) = <b>${nf(a, 0)} €</b>. Un vol swap donnerait ${nf(V * 1000 * (x - K), 0)} € : la différence est la convexité.` };
}],
k_corr: ['vol', 4, ['w:Correlation_trading'], r => {
  const n = r.c([10, 20, 50]), s = r.i(24, 40, 2), rh = r.i(.2, .7, .05), vi = Math.round(s * Math.sqrt(1 / n + (1 - 1 / n) * rh) * 10) / 10, a = ((vi / s) ** 2 - 1 / n) / (1 - 1 / n);
  return { p: { n, s, vi }, a, w: [vi / s, (vi / s) ** 2, 1 - (vi / s) ** 2], f: nb(3), min: .015,
    q: `Indice équipondéré de ${n} actions, toutes à ${s} % de vol implicite. La vol de l’indice est de ${nf(vi, 1)} %. Corrélation implicite moyenne ?`,
    e: `σ<sub>I</sub>² = σ²·[1/n + (1 − 1/n)·ρ], donc ρ = [(σ<sub>I</sub>/σ)² − 1/n] / (1 − 1/n) = <b>${nf(a, 3)}</b>. Pour n grand, ρ ≈ (σ<sub>I</sub>/σ)² = ${nf((vi / s) ** 2, 3)}.` };
}],
/* ---------- Options de taux ---------- */
k_capl: ['taux', 1, ['d3:5'], r => {
  const N = r.c([10, 20, 50]), K = r.i(2, 3.5, .25), L = K + r.c([-.5, .4, .6, .85, 1.1]), a = N * 1e6 * Math.max(L - K, 0) / 100 * .25;
  return { p: { N, K, L }, a, w: [N * 1e6 * (Math.abs(L - K)) / 100, N * 1e6 * (Math.abs(L - K)) / 100 * .5, N * 1e6 * L / 100 * .25, a > 0 ? 0 : N * 1e6 * Math.abs(L - K) / 100 * .25], f: eu(0),
    q: `Caplet Euribor 3 mois, strike ${nf(K)} %, nominal ${N} M€. Le fixing sort à ${nf(L)} %. Payoff (période de 0,25) ?`,
    e: `N × τ × max(L − K ; 0) = ${N} M€ × 0,25 × ${nf(Math.max(L - K, 0))} % = <b>${nf(a, 0)} €</b>.${L < K ? ' Le fixing est sous le strike : le caplet expire sans valeur.' : ''}` };
}],
k_bach: ['taux', 3, ['bach:2.1', 'd3:8'], r => {
  const v = r.i(60, 110, 5), T = r.c([.25, 1, 2, 5]), A = r.i(4, 9, .1), N = r.c([50, 100]), u = v * Math.sqrt(T / (2 * Math.PI)), a = u / 1e4 * A * N * 1e6;
  return { p: { v, T, A, N }, a, w: [2 * a, u / 1e4 * N * 1e6, v * Math.sqrt(T) / 1e4 * A * N * 1e6], f: eu(0),
    q: `Payer swaption ATM, expiry ${nf(T)} an${T > 1 ? 's' : ''}, vol normale ${v} pb, annuité ${nf(A, 1)}, nominal ${N} M€. Prime ?`,
    e: `Prime = A·N·σ<sub>N</sub>·√(T/2π) = ${nf(u, 1)} pb × ${nf(A, 1)} × ${N} M€ = <b>${nf(a, 0)} €</b>. De tête : 0,4·σ·√T. Un straddle coûterait le double.` };
}],
k_swpay: ['taux', 2, ['d3:5'], r => {
  const N = r.c([50, 100]), K = r.i(2.2, 3.2, .1), d = r.c([-40, -25, 30, 45, 60]), A = r.i(4.2, 8.8, .1), pay = r.c([1, -1]), a = Math.max(pay * d, 0) / 1e4 * A * N * 1e6, z = Math.abs(d) / 1e4 * A * N * 1e6;
  return { p: { N, K, d, A, pay }, a, w: [a > 0 ? 0 : z, z / A, z * 1.5, z / 2], f: eu(0),
    q: `À l’expiry, ta ${pay > 0 ? 'payer' : 'receiver'} swaption de strike ${nf(K)} % fait face à un taux swap de ${nf(K + d / 100)} %. Annuité ${nf(A, 1)}, nominal ${N} M€. Valeur d’exercice ?`,
    e: `${pay > 0 ? 'Payer : max(S − K ; 0)' : 'Receiver : max(K − S ; 0)'} × A × N = ${nf(Math.max(pay * d, 0), 0)} pb × ${nf(A, 1)} × ${N} M€ = <b>${nf(a, 0)} €</b>.${a === 0 ? ' Tu n’exerces pas.' : ''}` };
}],
k_conf: ['taux', 2, ['bach:2.1', 'd3:8'], r => {
  const F = r.i(1.5, 4.5, .1), v = r.i(15, 40, 1), a = v * F;
  return { p: { F, v }, a, w: [v / F, v * F * 10, v * F / Math.sqrt(12), v * 100 / F / 4], f: pb(0),
    q: `Taux swap forward ${nf(F)} %, vol lognormale ATM ${v} %. Vol normale équivalente (approximation) ?`,
    e: `σ<sub>N</sub> ≈ σ<sub>LN</sub> × F = ${v} % × ${nf(F * 100, 0)} pb = <b>${nf(a, 0)} pb</b> par an.` };
}],
/* ---------- Exotiques ---------- */
k_part: ['exo', 3, ['cfa:214', 'd1:10'], r => {
  const y = r.i(1.5, 4.5, .25), T = r.c([4, 5, 6]), c = r.i(12, 24, 1), f = r.c([1, 2]), z = 100 / Math.pow(1 + y / 100, T), a = (100 - z - f) / c * 100;
  return { p: { y, T, c, f }, a, w: [(100 - z) / c * 100, (100 - z - f), z / c * 10, (y * T - f) / c * 100 + 6], f: pc(1),
    q: `Produit à capital garanti ${T} ans : taux zéro ${nf(y)} %, call ATM à ${c} % du nominal, frais de ${f} %. Participation maximale à la hausse ?`,
    e: `Zéro-coupon = ${nf(z)}. Budget option = 100 − ${nf(z)} − ${f} = ${nf(100 - z - f)}. Participation = budget / ${c} = <b>${nf(a, 1)} %</b>.` };
}],
k_digi: ['exo', 4, ['w:Binary_option'], r => {
  const K = 100, S = r.i(94, 106, 1), v = r.i(16, 30, 1) / 100, T = r.c([.5, 1]), rr = .03, h = 1;
  const c1 = Math.round(M.bs('c', S, K - h, T, rr, 0, v).prix * 100) / 100, c2 = Math.round(M.bs('c', S, K + h, T, rr, 0, v).prix * 100) / 100, a = (c1 - c2) / 2 * 100;
  return { p: { c1, c2 }, a, w: [(c1 - c2) * 100, 100 - a, (c1 + c2) / 2, a / 2], f: nb(1),
    q: `Call(99) = ${nf(c1)} et Call(101) = ${nf(c2)}, même échéance. Prix approché d’un digital qui paie 100 si S<sub>T</sub> &gt; 100 ?`,
    e: `Digital ≈ [C(99) − C(101)] / 2 × 100 = ${nf(c1 - c2)} / 2 × 100 = <b>${nf(a, 1)}</b>. Utiliser de vrais prix de calls intègre automatiquement le skew.` };
}],
k_ko: ['exo', 2, ['w:Barrier_option'], r => {
  const v = r.i(6, 14, .1), ki = Math.round(v * r.i(.15, .8, .05) * 100) / 100, a = v - ki;
  return { p: { v, ki }, a, w: [v + ki, ki, v], f: nb(2),
    q: `Put vanille à ${nf(v)}, put <i>down-and-in</i> (mêmes strike et échéance) à ${nf(ki)}. Prix du put <i>down-and-out</i>, sans rebate ?`,
    e: `Parité in-out : KO = vanille − KI = ${nf(v)} − ${nf(ki)} = <b>${nf(a)}</b>.` };
}],
k_revc: ['exo', 3, ['w:Reverse_convertible_securities'], r => {
  const c = r.i(7, 14, 1), S = r.i(52, 96, 2), a = Math.min(S, 100) + c - 100;
  return { p: { c, S }, a, w: [c, S - 100, Math.min(S, 100) - c - 100], f: sgn(pc(0)),
    q: `Reverse convertible 1 an, coupon ${c} %, strike 100 % du cours initial, sans barrière. L’action termine à ${S} % de son niveau initial. Performance totale ?`,
    e: `Remboursement en actions : ${S} %. Avec le coupon : ${S} + ${c} − 100 = <b>${nf(a, 0)} %</b>. Point mort : une baisse de ${c} %.` };
}],
k_asian: ['exo', 4, ['w:Asian_option'], r => {
  const v = r.i(15, 45, 1), a = v / Math.sqrt(3);
  return { p: { v }, a, w: [v / 2, v / 3, v, v / Math.sqrt(2)], f: pc(1),
    q: `Sous-jacent à ${v} % de vol, sans portage. Vol effective de sa moyenne géométrique observée en continu depuis aujourd’hui ?`,
    e: `Var(moyenne) = σ²·T/3, donc vol effective = σ/√3 = <b>${nf(a, 1)} %</b>. D’où un call asiatique nettement moins cher qu’un européen.` };
}]
};

/* ---------- Questions graphiques ---------- */
const STRATS = {
  'Call acheté': [['c', 100, 1]], 'Put acheté': [['p', 100, 1]], 'Put vendu': [['p', 100, -1]], 'Call vendu': [['c', 100, -1]],
  'Straddle acheté': [['c', 100, 1], ['p', 100, 1]], 'Strangle vendu': [['c', 110, -1], ['p', 90, -1]],
  'Call spread acheté': [['c', 95, 1], ['c', 110, -1]], 'Put spread acheté': [['p', 105, 1], ['p', 90, -1]],
  'Butterfly acheté': [['c', 90, 1], ['c', 100, -2], ['c', 110, 1]], 'Risk reversal (achat call, vente put)': [['c', 110, 1], ['p', 90, -1]],
  'Call ratio spread 1×2': [['c', 95, 1], ['c', 105, -2]]
};
const GREC = { delta: 'Delta', gamma: 'Gamma', vega: 'Vega', theta: 'Theta' };
const strat = {
  prime: (L, v = .2, T = .5, r = .02) => L.reduce((s, [t, K, n]) => s + n * M.bs(t, 100, K, T, r, 0, v).prix, 0),
  fin: (L, S) => L.reduce((s, [t, K, n]) => s + n * Math.max(t === 'c' ? S - K : K - S, 0), 0)
};
/* Courbes SVG : fs = [{f, c: couleur, d: pointillés}] */
function graphe(fs, x0, x1, o = {}) {
  const W = 340, H = o.h || 190, n = 160, m = { g: 38, d: 10, h: 12, b: 24 };
  const P = fs.map(k => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, k.f(x)]; }));
  let a = Infinity, b = -Infinity;
  P.flat().forEach(([, y]) => { a = Math.min(a, y); b = Math.max(b, y); });
  if (o.y0 !== undefined) { a = Math.min(a, o.y0); b = Math.max(b, o.y0); }
  const e = (b - a) || 1; a -= e * .08; b += e * .08;
  const X = x => m.g + (x - x0) / (x1 - x0) * (W - m.g - m.d), Y = y => m.h + (b - y) / (b - a) * (H - m.h - m.b);
  const dec = b - a > 20 ? 0 : b - a > 2 ? 1 : b - a > .2 ? 2 : 3;
  let s = `<svg class="graphe" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.titre || 'Courbe'}">`;
  for (let i = 0; i <= 3; i++) { const y = a + (b - a) * (i + .5) / 4; s += `<line class="grille" x1="${m.g}" x2="${W - m.d}" y1="${Y(y)}" y2="${Y(y)}"/>${o.muet ? '' : `<text x="${m.g - 5}" y="${Y(y) + 3}" text-anchor="end">${nf(y, dec)}</text>`}`; }
  if (a < 0 && b > 0) s += `<line class="zero" x1="${m.g}" x2="${W - m.d}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  for (let i = 0; i <= 4; i++) { const x = x0 + (x1 - x0) * i / 4; s += `<text x="${X(x)}" y="${H - 8}" text-anchor="middle">${nf(x, x1 - x0 < 12 ? 1 : 0)}</text>`; }
  P.forEach((p, j) => { s += `<path d="M${p.map(([x, y]) => X(x).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L')}" class="trait ${fs[j].c || ''}"/>`; });
  if (o.x !== undefined) s += `<line class="repere" x1="${X(o.x)}" x2="${X(o.x)}" y1="${m.h}" y2="${H - m.b}"/>` + fs.slice(0, 1).map(k => `<circle class="point" cx="${X(o.x)}" cy="${Y(k.f(o.x))}" r="4.5"/>`).join('');
  return s + '</svg>';
}
const GRAPHES = {
g_payoff: ['options', 1, ['cfa:174', 'd3:4'], r => {
  const n = Object.keys(STRATS), k = r.c(n), L = STRATS[k], p = strat.prime(L);
  const autres = r.m(n.filter(x => x !== k)).slice(0, 3);
  return { p: { k }, svg: graphe([{ f: S => strat.fin(L, S) - p }], 70, 130, { titre: 'P&L à l’échéance selon le sous-jacent', y0: 0 }), q: 'Voici le P&L à l’échéance selon le cours du sous-jacent, prime incluse. Quelle est la stratégie ?', choix: [k, ...autres],
    e: `<b>${k}</b>. Pour lire un payoff, regarde les pentes de gauche à droite : chaque strike acheté ajoute +1 à la pente, chaque strike vendu retire 1. Puis regarde les extrêmes : perte limitée ou non ?` };
}],
g_grec: ['grecques', 2, ['w:Greeks_(finance)'], r => {
  const k = r.c(Object.keys(GREC)), t = r.c(['c', 'p']), T = r.c([.15, .5]);
  const ex = { delta: `Le delta d’un ${t === 'c' ? 'call va de 0 à 1' : 'put va de −1 à 0'}, en forme de S, avec une transition autour du strike.`, gamma: 'Le gamma est une cloche étroite, positive, centrée près du strike. Son échelle (quelques centièmes) le distingue du vega.', vega: 'Le vega est une cloche positive plus large que celle du gamma, exprimée ici en prix par point de vol.', theta: 'Le theta d’une option achetée est presque toujours négatif, et le plus marqué près du strike : c’est le miroir du gamma.' };
  return { p: { k, t, T }, svg: graphe([{ f: S => M.bs(t, S, 100, T, .02, 0, .25)[k] }], 60, 140, { titre: 'Sensibilité selon le sous-jacent' }), q: `${t === 'c' ? 'Call' : 'Put'} acheté, strike 100. Quelle grecque est tracée en fonction du sous-jacent ?`, choix: [GREC[k], ...Object.keys(GREC).filter(x => x !== k).map(x => GREC[x])], e: ex[k] };
}],
g_temps: ['grecques', 3, ['w:Greeks_(finance)'], r => {
  const k = r.c(['gamma', 'vega']), court = r.c([true, false]), g = k === 'gamma';
  /* courbe pleine = courte si « court » */
  const A = court ? .1 : 1, B = court ? 1 : .1, rep = court ? 'La courbe pleine' : 'La courbe pointillée';
  return { p: { k, court }, svg: graphe([{ f: S => M.bs('c', S, 100, A, 0, 0, .25)[k] }, { f: S => M.bs('c', S, 100, B, 0, 0, .25)[k], c: 'second' }], 60, 140, { titre: GREC[k] + ' pour deux maturités' }), q: `Voici le <b>${GREC[k].toLowerCase()}</b> d’un même call pour deux maturités : 1 mois environ et 1 an. Laquelle est la plus courte ?`, choix: [rep, court ? 'La courbe pointillée' : 'La courbe pleine', 'Impossible à dire'],
    e: g ? `<b>${rep}</b>. À la monnaie, le gamma évolue en 1/√T : court = pic haut et étroit.` : `<b>${rep}</b>. À la monnaie, le vega évolue en √T : court = cloche basse et étroite.` };
}],
g_bond: ['risque', 3, ['cfa:112', 'cfa:113'], r => {
  const k = r.c(['callable', 'putable']), f = y => M.oblig(4, y, 15).prix;
  const sm = (a, b, s) => -s * Math.log(Math.exp(-a / s) + Math.exp(-b / s)), sM = (a, b, s) => s * Math.log(Math.exp(a / s) + Math.exp(b / s));
  const h = k === 'callable' ? y => sm(f(y), 103, 4) : y => sM(f(y), 97, 4);
  return { p: { k }, svg: graphe([{ f: h }, { f, c: 'second' }], 1, 9, { titre: 'Prix selon le rendement, en %' }), q: 'Prix en fonction du rendement (%). En pointillé : une obligation classique. En trait plein, il s’agit d’une obligation…', choix: k === 'callable' ? ['callable', 'putable', 'à taux variable', 'zéro-coupon'] : ['putable', 'callable', 'à taux variable', 'zéro-coupon'],
    e: k === 'callable' ? 'Quand les taux baissent, le prix <b>plafonne</b> près du prix de rappel : l’émetteur refinancera. C’est la convexité négative. (Courbe schématique.)' : 'Quand les taux montent, le prix trouve un <b>plancher</b> près du prix de vente garanti au porteur. (Courbe schématique.)' };
}]
};

/* ---------- Curseurs : placer la bonne valeur ---------- */
const CURSEURS = {
s_strad: ['options', 2, ['d3:4', 'cfa:208'], r => {
  const L = STRATS['Straddle acheté'], v = r.i(16, 40, 2) / 100, p = Math.round(strat.prime(L, v) * 10) / 10, h = r.c([1, -1]), a = 100 + h * p;
  return { p: { p, h }, a, min: 70, max: 130, pas: .5, tol: 1, f: nb(1), graphe: x => graphe([{ f: S => strat.fin(L, S) - p }], 70, 130, { x, muet: true, y0: 0 }),
    q: `Straddle de strike 100 acheté pour ${nf(p, 1)}. Place le curseur sur le point mort <b>${h > 0 ? 'haut' : 'bas'}</b> à l’échéance.`,
    e: `Le mouvement doit rembourser les <b>deux</b> primes : 100 ${h > 0 ? '+' : '−'} ${nf(p, 1)} = <b>${nf(a, 1)}</b>.` };
}],
s_cs: ['options', 2, ['cfa:174', 'cfa:208'], r => {
  const K1 = r.c([90, 95, 100]), K2 = K1 + r.c([10, 15, 20]), L = [['c', K1, 1], ['c', K2, -1]], p = Math.round(strat.prime(L, r.i(18, 34, 2) / 100) * 10) / 10, a = K1 + p;
  return { p: { K1, K2, p }, a, min: 80, max: 130, pas: .5, tol: 1, f: nb(1), graphe: x => graphe([{ f: S => strat.fin(L, S) - p }], 80, 130, { x, muet: true, y0: 0 }),
    q: `Call spread ${K1}/${K2} acheté pour ${nf(p, 1)} net. Place le curseur sur le point mort à l’échéance.`,
    e: `Entre les deux strikes, seul le call ${K1} paie : point mort = ${K1} + ${nf(p, 1)} = <b>${nf(a, 1)}</b>.` };
}],
s_be: ['taux', 3, ['d3:8', 'd3:14'], r => {
  const v = r.i(48, 128, 4), a = v / Math.sqrt(252);
  return { p: { v }, a, min: 0, max: 12, pas: .1, tol: .35, f: pb(1),
    q: `Tu es long gamma sur une swaption à ${v} pb de vol normale implicite, couverte chaque jour. Quel mouvement quotidien du taux te met à l’équilibre ?`,
    e: `${v} / √252 = <b>${nf(a, 1)} pb</b>. De tête : diviser par 16.` };
}],
s_eff: ['risque', 2, ['d1:13'], r => {
  const D = r.i(3, 16, .5), l = r.i(2, 10, 1), a = l / D * 100;
  return { p: { D, l }, a, min: 0, max: 350, pas: 1, tol: Math.max(6, a * .06), f: pb(0),
    q: `Portefeuille de duration ${nf(D, 1)}. Quelle hausse des taux provoque une perte de ${l} % (premier ordre, sans convexité) ?`,
    e: `Δy = ${l} % / ${nf(D, 1)} = <b>${nf(a, 0)} pb</b>. La convexité rendrait la hausse nécessaire un peu plus grande.` };
}]
};
