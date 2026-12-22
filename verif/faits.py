"""Contrôle des faits : chaque question factuelle est confrontée au texte de la source qu'elle cite.
Usage : python verif/faits.py [dossier de cache]. Les motifs sont des expressions régulières cherchées dans la page."""
import html, json, re, sys, time, urllib.parse, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).parent; CACHE = Path(sys.argv[1] if len(sys.argv) > 1 else ICI / 'cache'); CACHE.mkdir(exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (compatible; quiz-fact-check/1.0)'}
src = (ICI / '../js/culture.js').read_text(encoding='utf8')
SRC = dict(re.findall(r"^  (\w+):\s*\{.*?u: '([^']+)'", (ICI / '../js/sources.js').read_text(encoding='utf8'), re.M))
def texte(ref):
    k, _, v = ref.partition(':'); url = 'https://en.wikipedia.org/w/index.php?title=' + v if k == 'w' else SRC[k]
    f = CACHE / (re.sub(r'\W+', '_', ref)[:90] + '.html')
    if not f.exists():
        for essai in range(5):
            try: f.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read()); break
            except urllib.error.HTTPError as e:
                if e.code != 429: return f'!!{e.code}'
                time.sleep(4 * (essai + 1))
            except Exception as e: err = str(e)[:50]
        else: return '!!' + 'échec'
    t = f.read_text(encoding='utf8', errors='replace'); t = re.sub(r'<(script|style)\b.*?</\1>|<sup id="cite.*?</sup>', '', t, flags=re.S)
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', t)).replace('\u2212', '-').replace('\u2013', '-').replace('\u2019', "'").split())
QS = {m[1]: re.findall(r"'([^']+)'", m[2]) for m in re.finditer(r"^\['(\w+)',\d,.*?,\[((?:'[\w:][^' ]*',?)+)\]\],?$", src, re.M | re.S)}
F = json.loads((ICI / 'faits.json').read_text(encoding='utf8'))
refs = sorted({r for v in QS.values() for r in v})
with ThreadPoolExecutor(3) as ex: T = dict(zip(refs, ex.map(texte, refs)))
# Sites qui refusent les robots : données confirmées par une autre source citée avec eux.
BLOQUES = {'cbr', 'spfr'}
if __name__ == '__main__':
    ko = [f'{r} : {t}' for r, t in T.items() if (t.startswith('!!') or len(t) < 800) and r not in BLOQUES]
    ids = re.findall(r"^\['(\w+)',\d,", src, re.M)
    ko += [f'{i} sans contrôle' for i in ids if i not in F] + [f'{i} non lu' for i in ids if i not in QS]
    for i, motifs in F.items():
        t = ' '.join(T[r] for r in QS.get(i, []))
        ko += [f'{i} : « {m} » introuvable dans {QS.get(i)}' for m in motifs if not re.search(m, t, re.I)]
    print(len(ids), 'questions,', len(refs), 'pages,', sum(map(len, F.values())), 'motifs'); print('\n'.join(ko) or 'Tous les faits sont retrouvés dans les sources.'); sys.exit(bool(ko))
