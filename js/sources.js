/* Sources réellement consultées pour rédiger et contrôler les questions. */
'use strict';
const SOURCES = {
  cfa:  { n: 'SchweserNotes 2024, CFA niveau I, Livre 4 : Fixed Income & Derivatives (Kaplan)', p: 'page PDF' },
  d1:   { n: 'Support de cours 1 : Fondamentaux des taux souverains', p: 'diapo' },
  d2:   { n: 'Support de cours 2 : Dérivés de taux linéaires', p: 'diapo' },
  d3:   { n: 'Support de cours 3 : Options de taux', p: 'diapo' },
  d4:   { n: "Support de cours 4 : L'inflation vue par un gérant de taux", p: 'diapo' },
  sabr: { n: 'Hagan, Kumar, Lesniewski, Woodward : Managing Smile Risk (2002)', p: 'page', u: 'https://www.maths.univ-evry.fr/pages_perso/crepey/Finance/SABR.pdf' },
  cds:  { n: 'Markit : The CDS Big Bang (2009)', p: 'page', u: 'https://www.cdfa.net/cdfa/cdfaweb.nsf/ord/c262660031945ca488257936006983fd/$file/cds_big_bang.pdf' },
  cdo:  { n: 'Brigo, Pallavicini, Torresetti : Credit Models and the Crisis (arXiv 0912.5427)', p: 'page', u: 'https://arxiv.org/pdf/0912.5427' },
  bach: { n: "A Black-Scholes User's Guide to the Bachelier Model (arXiv 2104.08686)", p: 'section', u: 'https://ar5iv.labs.arxiv.org/html/2104.08686' },
  derm: { n: 'Demeterfi, Derman, Kamal, Zou : More Than You Ever Wanted to Know About Volatility Swaps (1999), résumé', u: 'https://emanuelderman.com/?p=5675' },
  aft:  { n: 'Agence France Trésor : caractéristiques des OAT€i', u: 'https://www.aft.gouv.fr/en/oateurois-characteristics' },
  ecb:  { n: 'BCE : définition et méthodologie de l’€STR', u: 'https://data.ecb.europa.eu/methodology/what-euro-short-term-rate-eurstr' },
  eurx: { n: 'Eurex : spécifications du future Euro-Bund (FGBL)', u: 'https://www.eurex.com/ex-en/markets/int/long-term-interest-rates/fix/government-bonds/Euro-Bund-Futures-137298' },
  bis:  { n: 'BRI, Quarterly Review 2013 : CoCos, a primer', u: 'https://www.bis.org/publ/qtrpdf/r_qt1309f.htm' },
  cboe: { n: 'Cboe : présentation du VIX', u: 'https://www.cboe.com/tradable_products/vix/' },
  oic:  { n: 'Options Industry Council : Put/Call Parity', u: 'https://www.optionseducation.org/advancedconcepts/put-call-parity' },
  oicg: { n: 'Options Industry Council : Volatility & the Greeks', u: 'https://www.optionseducation.org/advancedconcepts/volatility-the-greeks' },
  w:    { n: 'Wikipedia (en)', u: 'https://en.wikipedia.org/wiki/' }
};
/* 'cfa:94' -> {txt, url} ; 'w:Variance_swap' -> lien direct */
function source(ref) {
  const i = ref.indexOf(':'), k = i < 0 ? ref : ref.slice(0, i), v = i < 0 ? '' : ref.slice(i + 1), s = SOURCES[k];
  if (k === 'w') return { txt: s.n + ' : ' + v.replace(/_/g, ' '), url: s.u + encodeURI(v) };
  return { txt: s.n + (v ? ', ' + s.p + ' ' + v : ''), url: s.u };
}
const THEMES = {
  oblig: { n: 'Obligations & courbes', c: 'Obligations' },
  risque: { n: 'Duration & convexité', c: 'Duration' },
  credit: { n: 'Crédit & CDS', c: 'Crédit' },
  swaps: { n: 'Swaps, futures & repo', c: 'Swaps & futures' },
  options: { n: 'Options & stratégies', c: 'Options' },
  grecques: { n: 'Grecques & Black-Scholes', c: 'Grecques' },
  vol: { n: 'Volatilité & smile', c: 'Volatilité' },
  taux: { n: 'Options de taux', c: 'Options de taux' },
  exo: { n: 'Exotiques & structurés', c: 'Exotiques' }
};
const NIVEAUX = ['', 'Junior', 'Confirmé', 'Senior', 'Expert'];
