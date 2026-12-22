"""Télécharge les données du FMI (WEO) et écrit js/chiffres.js. Usage : python verif/donnees.py
Notations et taux directeurs : relevés à la main, à revoir à chaque mise à jour (date ci-dessous)."""
import json, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).parent
PAYS = dict(FRA='la France', DEU='l’Allemagne', ITA='l’Italie', ESP='l’Espagne', NLD='les Pays-Bas', GRC='la Grèce', POL='la Pologne', GBR='le Royaume-Uni', CHE='la Suisse', USA='les États-Unis', CAN='le Canada', MEX='le Mexique', BRA='le Brésil', ARG='l’Argentine', RUS='la Russie', TUR='la Turquie', CHN='la Chine', JPN='le Japon', KOR='la Corée du Sud', IND='l’Inde', AUS='l’Australie', SAU='l’Arabie saoudite', ZAF='l’Afrique du Sud')
IND = dict(pib='NGDPD', croi='NGDP_RPCH', infl='PCPIPCH', chom='LUR', dette='GGXWDG_NGDP', solde='GGXCNL_NGDP', hab='NGDPDPC', courant='BCA_NGDPD')
# Séries dont la définition diffère trop de celle de la Banque mondiale : exclues
EXCLUS = {('chom', c) for c in ('CHN', 'IND', 'CHE', 'SAU')} | {('pib', 'ZAF')}
def lire(k): return json.load(urllib.request.urlopen(f'https://www.imf.org/external/datamapper/api/v1/{k}', timeout=50))['values'][k]
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as ex: V = dict(zip(IND, ex.map(lire, IND.values())))
    ind = json.load(urllib.request.urlopen('https://www.imf.org/external/datamapper/api/v1/indicators', timeout=50))['indicators']
    ed = ind['NGDPD']['source']; assert all(ind[c]['source'] == ed for c in IND.values()), 'éditions différentes'
    out = {i: {c: [V[i][c].get(str(a)) for a in range(2020, 2026)] for c in PAYS if (i, c) not in EXCLUS} for i in IND}
    etats = set(json.load(urllib.request.urlopen('https://www.imf.org/external/datamapper/api/v1/countries', timeout=50))['countries'])
    rang = sorted(((v['2025'], c) for c, v in V['pib'].items() if v.get('2025') and c in etats), reverse=True)[:10]
    (ICI / '../js/chiffres.js').write_text("/* Généré par verif/donnees.py. Edition : " + ed + " */\n'use strict';\nconst EDITION = " + json.dumps(ed) + ";\nconst PAYS = " + json.dumps(PAYS, ensure_ascii=False) + ";\nconst CHIFFRES = " + json.dumps(out) + ";\nconst RANG_PIB = " + json.dumps([c for _, c in rang]) + ";\n", encoding='utf8')
    print(ed, rang)
