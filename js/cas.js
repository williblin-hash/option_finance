/* Cas de desk : mini-scénarios à étapes. Dans chaque étape, la bonne réponse est la première. */
'use strict';
const CAS = [
{ id: 'cas_straddle', t: 'taux', l: 3, n: 'La réunion de la BCE', s: ['d3:12', 'd3:14', 'bach:2.1'],
  ctx: 'Tu achètes un straddle 3 mois × 10 ans à la monnaie, 100 M€ de nominal. Vol normale implicite 80 pb/an, annuité 8,5. Tu couvres le delta chaque soir.',
  e: [
  ['Quelle prime paies-tu, approximativement ?', ['2,7 M€','1,4 M€','5,4 M€','0,32 M€'], 'Un straddle vaut 2 × A·N·σ·√(T/2π) = 2 × 8,5 × 100 M€ × 80 pb × √(0,25/6,283) = <b>2,71 M€</b>. La prime d’une seule jambe est de 1,36 M€.'],
  ['Quel est ton point mort quotidien en mouvement du taux 10 ans ?', ['5,0 pb','0,3 pb','8,0 pb','23 pb'], '80 / √252 = <b>5,0 pb</b>. En dessous, le theta l’emporte ; au-dessus, c’est le gamma.'],
  ['Ton gamma est d’environ 1 700 €/pb². Le lendemain de la réunion, le 10 ans bouge de 12 pb. P&L gamma net de theta ?', ['+101 000 €','+122 000 €','+203 000 €','+6 000 €'], '½ × 1 700 × (144 − 25,4) = <b>+100 800 €</b>. Sans retirer le theta, on trouverait 122 400 €.'],
  ['Mais l’incertitude est levée et la vol implicite perd 6 pb. Ton vega est de 34 000 € par pb. Bilan du jour ?', ['−103 000 €','+305 000 €','−204 000 €','+101 000 €'], 'Vega : −6 × 34 000 = −204 000 €. Total = 100 800 − 204 000 = <b>−103 200 €</b>. Tu avais raison sur le mouvement et tu perds : c’est le <i>vol crush</i> qui suit un événement.']] },
{ id: 'cas_cds', t: 'credit', l: 3, n: 'Un émetteur sous pression', s: ['cds:3', 'cds:16', 'cfa:119', 'cfa:173'],
  ctx: 'Tu détiens 20 M€ d’obligations d’un équipementier. Tu crains une dégradation. Son CDS 5 ans cote 260 pb, coupon standard 100 pb, annuité risquée 4,2, recouvrement supposé 40 %.',
  e: [
  ['Tu achètes 20 M€ de protection. Quel est l’upfront ?', ['Tu paies 1,34 M€','Tu reçois 1,34 M€','Tu paies 2,18 M€','Tu paies 0,32 M€'], '(260 − 100) pb × 4,2 × 20 M€ = <b>1,344 M€</b>, payés par l’acheteur, car le spread dépasse le coupon.'],
  ['Quelle probabilité annuelle de défaut le marché price-t-il ?', ['Environ 4,3 %','Environ 2,6 %','Environ 1,6 %','Environ 6,5 %'], '2,60 % / (1 − 40 %) = <b>4,33 %</b>, en probabilité risque-neutre.'],
  ['Le spread s’écarte à 400 pb. L’annuité risquée passe à 3,9. Valeur de ta protection ?', ['2,34 M€','3,36 M€','1,09 M€','3,12 M€'], '(400 − 100) pb × 3,9 × 20 M€ = <b>2,34 M€</b>. On compare toujours au <b>coupon</b>. Gain depuis l’entrée : environ 1,0 M€, hors coupons versés.'],
  ['L’émetteur fait défaut et l’enchère fixe un recouvrement de 30 %. Combien reçois-tu du CDS ?', ['14 M€','6 M€','12 M€','20 M€'], '(1 − 30 %) × 20 M€ = <b>14 M€</b>. C’est le recouvrement de l’enchère qui compte, pas l’hypothèse de 40 %. Tes obligations valent environ 6 M€ : total proche du pair.']] },
{ id: 'cas_oat', t: 'risque', l: 3, n: 'Protéger un portefeuille d’OAT', s: ['d1:16', 'd1:13', 'd2:13', 'cfa:105'],
  ctx: 'Tu gères 80 M€ de nominal d’OAT au prix de 95, duration modifiée 9,0, convexité 100. Future OAT : CTD à 97, duration 8,0, facteur de conversion 0,78, contrat de 100 000 €.',
  e: [
  ['Quelle est la DV01 du portefeuille ?', ['68 400 €','72 000 €','6 840 €','76 000 €'], '80 M€ × 0,95 × 9,0 × 0,0001 = <b>68 400 €</b>.'],
  ['Combien de contrats vendre pour couvrir <b>la moitié</b> du risque ?', ['344','688','441','268'], 'DV01 du CTD = 100 000 × 0,97 × 8,0 × 0,0001 = 77,6 €. DV01 du future = 77,6 / 0,78 = 99,5 €. Moitié : 34 200 / 99,5 = <b>344</b>.'],
  ['Les taux OAT montent tous de 40 pb. P&L du portefeuille seul, convexité comprise ?', ['−2,68 M€','−2,74 M€','−1,37 M€','−2,80 M€'], 'Valeur = 76 M€. −9 × 0,40 % + ½ × 100 × (0,40 %)² = −3,60 % + 0,08 % = −3,52 %, soit <b>−2,675 M€</b>.'],
  ['Tu avais couvert avec des futures <b>Bund</b> au lieu d’OAT. Quel scénario te fait perdre des deux côtés ?', ['Le spread OAT-Bund s’écarte, avec un Bund en hausse','Le spread OAT-Bund se resserre','Les deux courbes montent en parallèle','Les deux courbes baissent en parallèle'], 'En fuite vers la qualité, l’OAT baisse et le Bund monte : tu perds sur le portefeuille <b>et</b> sur ta vente de futures. La couverture en Bund laisse intact le risque de spread souverain.']] },
{ id: 'cas_basis', t: 'swaps', l: 4, n: 'La base du Bund', s: ['d2:13', 'd2:15', 'd2:16'],
  ctx: 'CTD : prix clean 98,40, couru 0,60. Future à 130,50, facteur de conversion 0,7550. Livraison dans 90 jours, couru à la livraison 1,25. Repo du titre : 2,00 % (base 360).',
  e: [
  ['Quelle est la base brute ?', ['−0,13','+0,13','−0,73','+0,60'], '98,40 − 130,50 × 0,7550 = 98,40 − 98,5275 = <b>−0,13</b>.'],
  ['Quel est le repo implicite ?', ['3,14 %','0,79 %','0,52 %','2,00 %'], 'Achat : 99,00. Livraison : 98,5275 + 1,25 = 99,7775. (0,7775 / 99,00) × 360/90 = <b>3,14 %</b>. Sans annualiser, on lirait 0,79 %.'],
  ['Quel trade en découle ?', ['Acheter le CTD en repo et vendre le future','Vendre le CTD et acheter le future','Acheter le future seul','Vendre le CTD et le future'], 'Tu te finances à 2,00 % pour un actif qui rapporte 3,14 % s’il est livré : <i>cash-and-carry</i>.'],
  ['Quel gain, environ, pour 100 M€ de nominal porté jusqu’à la livraison ?', ['283 000 €','1 140 000 €','778 000 €','495 000 €'], 'Coût du repo : 99,00 × 2 % × 90/360 = 0,495. Gain : 0,7775 − 0,495 = 0,2825 par 100, soit <b>282 500 €</b>.'],
  ['Quel risque peut gâcher ce trade ?', ['Le repo au jour le jour s’envole ou les marges asphyxient ta trésorerie','Une hausse parallèle des taux de 10 pb','Une baisse parallèle des taux de 10 pb','La fin de la cotation du titre notionnel'], 'La base est peu sensible au niveau des taux. Le danger vient du <b>financement</b> : repo non verrouillé jusqu’à la livraison, appels de marge et levier. En étant vendeur du future, tu détiens en revanche l’option de livraison.']] },
{ id: 'cas_collar', t: 'options', l: 2, n: 'Le collar de l’actionnaire', s: ['cfa:208', 'cfa:217', 'cfa:173'],
  ctx: 'Une cliente détient 10 000 actions à 100 €. Elle craint une baisse mais refuse de dépenser une grosse prime. Put 90 à 4,00 € ; call 115 à 3,50 €.',
  e: [
  ['Tu proposes un collar. Quelle est la structure et son coût ?', ['Achat du put 90, vente du call 115 : 5 000 € à payer','Vente du put 90, achat du call 115 : 5 000 € à recevoir','Achat des deux options : 75 000 € à payer','Vente des deux options : 75 000 € à recevoir'], '(4,00 − 3,50) × 10 000 = <b>5 000 €</b>. La vente du call finance presque tout le put.'],
  ['L’action tombe à 70 €. Perte totale sur l’ensemble ?', ['−105 000 €','−300 000 €','−200 000 €','−95 000 €'], 'Le put fixe le prix de vente à 90 : −10 × 10 000 = −100 000 €, moins 5 000 € de prime = <b>−105 000 €</b>.'],
  ['L’action monte à 130 €. Gain total ?', ['+145 000 €','+300 000 €','+295 000 €','+150 000 €'], 'Le call vendu plafonne à 115 : +150 000 € − 5 000 € = <b>+145 000 €</b>. Le renoncement à la hausse est le vrai coût du collar.'],
  ['Le skew s’accentue (puts OTM plus chers, calls OTM moins chers) avant l’exécution. Le collar…', ['coûte plus cher','coûte moins cher','garde le même coût','devient sans risque'], 'La cliente achète la vol des strikes bas et vend celle des strikes hauts. Un skew plus marqué <b>joue contre elle</b> des deux côtés.']] }
];
