"""Deuxième source pour les données pays : Banque mondiale, Eurostat et BRI. Usage : python verif/croise.py"""
import csv, io, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).parent; D = json.loads((ICI / 'tirages.json').read_text(encoding='utf8'))['donnees']; ko = []
lire = lambda u: subprocess.run(['curl', '-sSfL', '-m', '45', '-A', 'quiz-check/1.0', u], capture_output=True, check=True).stdout.decode('utf8')
BM = dict(pib='NY.GDP.MKTP.CD', croi='NY.GDP.MKTP.KD.ZG', infl='FP.CPI.TOTL.ZG', chom='SL.UEM.TOTL.ZS', hab='NY.GDP.PCAP.CD', courant='BN.CAB.XOKA.GD.ZS')
def bm(k): return {(r['countryiso3code'], int(r['date'])): r['value'] for r in json.loads(lire(f'https://api.worldbank.org/v2/country/all/indicator/{BM[k]}?format=json&date=2021:2025&per_page=3000'))[1] if r['value'] is not None}
ISO = dict(FR='FRA', DE='DEU', IT='ITA', ES='ESP', NL='NLD', EL='GRC', PL='POL')
def eu(k):
    j = json.loads(lire('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10dd_edpt1?format=JSON&unit=PC_GDP&sector=S13&na_item=' + dict(dette='GD', solde='B9')[k] + ''.join('&geo=' + g for g in ISO) + '&sinceTimePeriod=2022'))
    g, t = j['dimension']['geo']['category']['index'], j['dimension']['time']['category']['index']; return {(ISO[a], int(b)): j['value'].get(str(i * len(t) + l)) for a, i in g.items() for b, l in t.items()}
with ThreadPoolExecutor(4) as ex:
    F = {k: ex.submit(bm, k) for k in BM} | {k: ex.submit(eu, k) for k in ('dette', 'solde')}
    B = ex.submit(lire, 'https://stats.bis.org/api/v1/data/WS_CBPOL/D.CH+BR+CA+AU+ZA+NO+RU+GB/all?startPeriod=2026-12-01&format=csv')
V = {k: f.result() for k, f in F.items()}
num = lambda h: float(re.sub(r'[^\d,.\-]', '', h.replace('−', '-')).replace(',', '.').rstrip('.'))
n = 0
for m, v in V.items():
    for p, a, ch in D['n_' + m]:
        x = v.get((p['c'], p['a']))
        if x is None: continue
        x = x / 1e9 if m == 'pib' else x; n += 1; h = min(ch, key=lambda c: abs(num(c[0]) - x))
        if not h[1]: ko.append(f"{m} {p['c']} {p['a']} : FMI {a}, 2e source {x:.2f}")
    for p, a, ch in D['m_' + m]:
        w = [v.get((c, p['a'])) for c in p['out']]
        if None in w: continue
        n += 1
        if w[0] != (max if p['haut'] else min)(w): ko.append(f"classement {m} {p['a']} {p['out']} : {[round(x, 1) for x in w]}")
T = {}
for r in csv.DictReader(io.StringIO(B.result())):
    if r['OBS_VALUE'] not in ('', 'NaN'): T[r['REF_AREA']] = max(T.get(r['REF_AREA'], ('',)), (r['TIME_PERIOD'], float(r['OBS_VALUE'])))
for c, x in dict(CH=0, BR=13.75, CA=2.75, AU=4.85, ZA=7.25, NO=4.5, RU=14, GB=4).items():
    if T[c][1] != x: ko.append(f'taux {c} : {T[c]}')
print(n, 'comparaisons'); print('\n'.join(sorted(set(ko))) or 'Aucune divergence.'); sys.exit(bool(ko))
