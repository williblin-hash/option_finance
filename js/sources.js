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
  fmi:  { n: 'FMI, World Economic Outlook, octobre 2026 (DataMapper)', u: 'https://www.imf.org/external/datamapper/datasets/WEO' },
  bri:  { n: 'BRI : taux directeurs des banques centrales', u: 'https://data.bis.org/topics/CBPOL' },
  bce:  { n: 'BCE : taux d’intérêt directeurs', u: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html' },
  fed:  { n: 'Réserve fédérale : Open Market Operations', u: 'https://www.federalreserve.gov/monetarypolicy/openmarket.htm' },
  boe:  { n: 'Banque d’Angleterre : Bank Rate', u: 'https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate' },
  boj:  { n: 'Décision de la Banque du Japon du 18 décembre 2026 (Regards of Wallstreet)', u: 'https://www.regardsofwallstreet.com/news/bank-of-japan-rate-decision-december-18-2026-what-time' },
  cbr:  { n: 'Banque de Russie : taux directeur', u: 'https://www.cbr.ru/eng/press/keypr/' },
  rte:  { n: 'RTÉ : la Banque de Russie maintient son taux (18 décembre 2026)', u: 'https://www.rte.ie/news/business/2026/1218/1603384-russian-central-bank-keeps-rates-steady/' },
  nb:   { n: 'Norges Bank : décision de décembre 2026', u: 'https://www.norges-bank.no/en/topics/monetary-policy/Monetary-policy-meetings/2026/december-2026/' },
  spfr: { n: 'Forbes Middle East : S&P et la perspective de la France (novembre 2026)', u: 'https://www.forbesmiddleeast.com/industry/economy/sp-revises-frances-outlook-to-negative-as-budget-pressures-mount' },
  atlas: { n: 'AtlasBig : Sovereign Credit Ratings by Country 2026', u: 'https://www.atlasbig.com/finance/credit-ratings-by-country' },
  ecbs: { n: 'BCE : la cible d’inflation de 2 %', u: 'https://www.ecb.europa.eu/home/search/review/html/price-stability-objective.en.html' },
  ecbt: { n: 'BCE : The Transmission Protection Instrument (juillet 2022)', u: 'https://www.ecb.europa.eu/press/pr/date/2022/html/ecb.pr220721~973e6e7273.en.html' },
  bisb: { n: 'BRI, Quarterly Review 2016 : Covered interest parity lost', u: 'https://www.bis.org/publ/qtrpdf/r_qt1609e.htm' },
  bisfx: { n: 'BRI : enquête triennale sur le marché des changes, avril 2025', u: 'https://www.bis.org/statistics/rpfx25_fx.htm' },
  esma1: { n: 'ESMA : passage de l’Union européenne à T+1', u: 'https://www.esma.europa.eu/press-news/esma-news/esma-proposes-move-t1-october-2027' },
  w: { n: 'Wikipedia (en)', u: 'https://en.wikipedia.org/wiki/' }
};
/* 'cfa:94' -> {txt, url} ; 'w:Variance_swap' -> lien direct */
function source(ref) {
  const i = ref.indexOf(':'), k = i < 0 ? ref : ref.slice(0, i), v = i < 0 ? '' : ref.slice(i + 1), s = SOURCES[k];
  if (k === 'w') return { txt: s.n + ' : ' + decodeURIComponent(v).replace(/_/g, ' '), url: s.u + v };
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
  exo: { n: 'Exotiques & structurés', c: 'Exotiques' },
  macro: { n: 'Macro & banques centrales', c: 'Macro' },
  pays: { n: 'Pays : données, taux et notations', c: 'Données pays' },
  histoire: { n: 'Histoire de la finance & crises', c: 'Histoire & crises' },
  culture: { n: 'Culture financière', c: 'Culture finance' },
  actions: { n: 'Actions & portefeuille', c: 'Actions' },
  change: { n: 'Change & matières premières', c: 'Change & matières' },
  regul: { n: 'Risque & régulation', c: 'Risque & régulation' }
};
const NIVEAUX = ['', 'Junior', 'Confirmé', 'Senior', 'Expert'];
