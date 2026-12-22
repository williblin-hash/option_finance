"""Contrôle indépendant de l'application (numpy, scipy).
1. node verif/extraire.js > verif/tirages.json
2. python verif/verif.py
Chaque exercice chiffré est recalculé, autant que possible, par une autre méthode que celle de l'application.
Chaque affirmation théorique testable est vérifiée numériquement. Ecrit js/verifies.js."""
import json, math, sys
from pathlib import Path
import numpy as np
from scipy import integrate, optimize
from scipy.stats import norm, multivariate_normal
ICI = Path(__file__).parent
D = json.loads((ICI / 'tirages.json').read_text(encoding='utf8'))
E = math.exp; R = math.sqrt; N = norm.cdf
echecs, passes = [], set()

def proche(a, b, rel=1e-6, ab=1e-6): return abs(a - b) <= max(ab, rel * abs(b))

# ---------- outils indépendants ----------
def integ(pay, S, T, r, q, v, bornes=None):
    """Prix par intégration de la densité lognormale."""
    m = math.log(S) + (r - q - v * v / 2) * T; s = v * R(T)
    f = lambda z: pay(E(m + s * z)) * norm.pdf(z)
    pts = sorted(z for z in ((math.log(k) - m) / s for k in (bornes or [])) if -9 < z < 9)
    x = [-9, *pts, 9]
    return E(-r * T) * sum(integrate.quad(f, a, b, epsabs=1e-12, limit=200)[0] for a, b in zip(x, x[1:]))
def bs(t, S, K, T, r=0., q=0., v=.2):
    d = (math.log(S / K) + (r - q + v * v / 2) * T) / (v * R(T)); e = d - v * R(T); g = 1 if t == 'c' else -1
    return g * (S * E(-q * T) * N(g * d) - K * E(-r * T) * N(g * e))
def der(f, x, h): return (f(x + h) - f(x - h)) / (2 * h)
def der2(f, x, h): return (f(x + h) - 2 * f(x) + f(x - h)) / h ** 2
def delta(t, S, K, T, r=0., q=0., v=.2): return der(lambda s: bs(t, s, K, T, r, q, v), S, S * 1e-4)
def gamma(t, S, K, T, r=0., q=0., v=.2): return der2(lambda s: bs(t, s, K, T, r, q, v), S, S * 1e-3)
def vega(t, S, K, T, r=0., q=0., v=.2): return der(lambda x: bs(t, S, K, T, r, q, x), v, 1e-4)
def theta(t, S, K, T, r=0., q=0., v=.2): return -der(lambda x: bs(t, S, K, x, r, q, v), T, 1e-5)
def arbre(t, S, K, T, r, q, v, n=1500, am=False):
    dt = T / n; u = E(v * R(dt)); p = (E((r - q) * dt) - 1 / u) / (u - 1 / u); g = 1 if t == 'c' else -1
    x = S * u ** (2 * np.arange(n + 1) - n); V = np.maximum(g * (x - K), 0)
    for i in range(n - 1, -1, -1):
        V = E(-r * dt) * (p * V[1:] + (1 - p) * V[:-1])
        if am: x = S * u ** (2 * np.arange(i + 1) - i); V = np.maximum(V, g * (x - K))
    return V[0]
def prix(c, y, n, f=1): return sum((c / f + (100 if i == n * f else 0)) * (1 + y / 100 / f) ** -i for i in range(1, n * f + 1))
def bach(F, K, T, v): return integrate.quad(lambda z: max(F + v * R(T) * z - K, 0) * norm.pdf(z), max(-10, (K - F) / (v * R(T))), 10, epsabs=1e-13)[0]
def hz(f, T): return -math.log(1 - f)  # intensité cumulée
rng = np.random.default_rng(7)

# ---------- exercices chiffrés ----------
C = {
 'k_zero': lambda p: optimize.brentq(lambda P: P * (1 + p['y'] / 100) ** p['n'] - 100, 1, 200),
 'k_couru': lambda p: p['P'] + p['c'] / 365 * p['j'],
 'k_prix': lambda p: float(np.dot([p['c']] * (p['n'] - 1) + [p['c'] + 100], (1 + p['y'] / 100) ** -np.arange(1., p['n'] + 1))),
 'k_fwd': lambda p: optimize.brentq(lambda f: (1 + p['z1'] / 100) * (1 + f / 100) - (1 + p['z2'] / 100) ** 2, -10, 30),
 'k_be': lambda p: optimize.brentq(lambda b: (1 + p['y'] / 100) * (1 + b / 100) - (1 + p['n'] / 100), -10, 30),
 'k_5y5y': lambda p: optimize.brentq(lambda f: 5 * math.log1p(p['s5'] / 100) + 5 * math.log1p(f / 100) - 10 * math.log1p(p['s10'] / 100), -10, 30),
 'k_linker': lambda p: 1000 * (p['P'] / 100 * p['ir'] + p['c'] / 100 * p['ir']),
 'k_conv': lambda p: 100 * (p['P'] - 1000 / p['pc0'] * p['S']) / (1000 / p['pc0'] * p['S']),
 'k_dconv': lambda p: -p['D'] * p['dy'] / 100 + p['C'] * (p['dy'] / 100) ** 2 / 200,
 'k_dv01': lambda p: p['N'] * p['P'] * p['D'],
 'k_hedge': lambda p: (p['N'] * p['P'] * p['D']) / (0.1 * p['Pc'] * p['Dc'] / p['cf']),
 'k_steep': lambda p: optimize.brentq(lambda x: x * p['d10'] - p['N'] * p['d2'], 0, 1e5),
 'k_carry': lambda p: optimize.brentq(lambda m: (p['y'] - p['rp']) / 4 + p['D'] * p['rl'] / 100 - p['D'] * m / 100, -100, 200),
 'k_el': lambda p: p['N'] * 1e6 * (p['pd'] / 100 * (1 - p['R'] / 100) + (1 - p['pd'] / 100) * 0),
 'k_pd': lambda p: optimize.brentq(lambda x: x * (100 - p['R']) - p['s'], 0, 100),
 'k_surv': lambda p: 100 * integrate.quad(lambda t: p['s'] / 6000 * E(-p['s'] / 6000 * t), 0, p['T'])[0],
 'k_upf': lambda p: p['s'] * p['A'] * p['N'] * 100 - p['cp'] * p['A'] * p['N'] * 100,
 'k_oas': lambda p: p['z'] - p['o'],
 'k_cva': lambda p: integrate.quad(lambda t: .6 * p['E'] * 1e6 * p['s'] / 6000 * E(-p['s'] / 6000 * t), 0, p['T'])[0],
 'k_stir': lambda p: p['n'] * 1e6 * .25 * p['m'] / 1e4,
 'k_mtm': lambda p: p['pay'] * ((p['K'] + p['d'] / 100) - p['K']) / 100 * p['A'] * p['N'] * 1e6,
 'k_par': lambda p: optimize.brentq(lambda c: c / 100 * sum(p['P']) + p['P'][2] - 1, -5, 20),
 'k_irr': lambda p: optimize.brentq(lambda x: (p['P'] + p['c0']) * (1 + x / 100 * p['j'] / 360) - p['F'] * p['cf'] - p['c1'], -20, 40),
 'k_fra': lambda p: p['N'] * 1e6 * (p['L'] - p['K']) / 200 / (1 + p['L'] / 200),
 'k_repo': lambda p: p['V'] * 1e8 / p['m'] * p['rr'] * p['j'] / 36000,
 'k_fwdeq': lambda p: integ(lambda x: x, p['S'], p['T'], p['rr'] / 100, p['q'] / 100, .2) * E(p['rr'] / 100 * p['T']),
 'k_parite': lambda p: p['C'] + p['K'] * E(-p['rr'] * p['T'] / 100) - p['S'],
 'k_ratio': lambda p: np.linalg.solve([[p['Su'], 1], [p['Sd'], 1]], [max(p['Su'] - p['K'], 0), max(p['Sd'] - p['K'], 0)])[0],
 'k_spread': lambda p: max(p['S'] - p['K1'], 0) - max(p['S'] - p['K2'], 0) - p['p1'] + p['p2'],
 'k_dg': lambda p: p['n'] * integrate.quad(lambda x: p['d'] + p['g'] * x, 0, p['x'])[0],
 'k_gt': lambda p: p['G'] / 2 * p['m'] ** 2 - p['G'] / 2 * p['im'] ** 2 / 252,
 'k_rehedge': lambda p: -(-p['n'] * p['g'] * p['x']),
 'k_gcash': lambda p: p['n'] * (p['g'] * .01 * p['S']) * p['S'],
 'k_jour': lambda p: R((p['S'] * p['v'] / 100) ** 2 / 252),
 'k_atm': lambda p: bach(p['S'], p['S'], p['T'], p['S'] * p['v'] / 100),
 'k_fvol': lambda p: optimize.brentq(lambda f: p['v1'] ** 2 * p['T1'] + f * f * (p['T2'] - p['T1']) - p['v2'] ** 2 * p['T2'], 0, 200),
 'k_var': lambda p: p['V'] * 1000 * integrate.quad(lambda s: s / p['K'], p['K'], p['x'])[0],
 'k_capl': lambda p: p['N'] * 1e6 * max(p['L'] - p['K'], 0) / 400,
 'k_bach': lambda p: bach(.03, .03, p['T'], p['v'] / 1e4) * p['A'] * p['N'] * 1e6,
 'k_swpay': lambda p: max(p['pay'] * p['d'], 0) * 100 * p['A'] * p['N'],
 'k_conf': lambda p: p['v'] / 100 * p['F'] * 100,
 'k_part': lambda p: 100 * (100 - 100 * (1 + p['y'] / 100) ** -p['T'] - p['f']) / p['c'],
 'k_digi': lambda p: 50 * (p['c1'] - p['c2']),
 'k_ko': lambda p: p['v'] - p['ki'],
 'k_revc': lambda p: 100 - max(100 - p['S'], 0) + p['c'] - 100,
 'k_asian': lambda p: p['v'] * R(integrate.dblquad(lambda s, t: min(s, t), 0, 1, 0, lambda t: t)[0] * 2),
}
def bino(p):
    h, b = np.linalg.solve([[p['S'] * p['u'], 1 + p['rr'] / 100], [p['S'] * p['d'], 1 + p['rr'] / 100]], [p['S'] * p['u'] - p['K'], 0]); return h * p['S'] + b
C['k_bino'] = bino
def corr(p):
    def vol(rho): m = np.full((p['n'],) * 2, rho * p['s'] ** 2); np.fill_diagonal(m, p['s'] ** 2); w = np.ones(p['n']) / p['n']; return R(w @ m @ w)
    return optimize.brentq(lambda x: vol(x) - p['vi'], 0, 1)
C['k_corr'] = corr
for k, L in D['calculs'].items():
    if k not in C: echecs.append(k + ' : pas de contrôle'); continue
    lent = k in ('k_fwdeq', 'k_asian', 'k_corr', 'k_bach', 'k_atm')
    mauvais = [(p, a, C[k](p)) for p, a in L[:60 if lent else None] if not proche(a, C[k](p), 1e-5, 2e-5)]
    if mauvais: echecs.append(f'{k} : {len(mauvais)} écarts, ex. {mauvais[0]}')
    else: passes.add(k)
K = {
 's_strad': lambda p: optimize.brentq(lambda s: abs(s - 100) - p['p'], *((100, 200) if p['h'] > 0 else (0, 100))),
 's_cs': lambda p: optimize.brentq(lambda s: max(s - p['K1'], 0) - max(s - p['K2'], 0) - p['p'], p['K1'], p['K2']),
 's_be': lambda p: R(p['v'] ** 2 / 252), 's_eff': lambda p: optimize.brentq(lambda y: p['D'] * y / 100 - p['l'], 0, 1000)}
for k, L in D['curseurs'].items():
    if all(proche(a, K[k](p), 1e-5, 1e-5) for p, a in L): passes.add(k)
    else: echecs.append(k)

# ---------- fonctions de calcul de l'application ----------
for (t, S, k, T, r, q, v), o in D['bs']:
    ref = integ(lambda x: max((x - k) if t == 'c' else (k - x), 0), S, T, r, q, v, [k])
    grecs = dict(delta=delta(t, S, k, T, r, q, v), vega=vega(t, S, k, T, r, q, v) / 100, theta=theta(t, S, k, T, r, q, v) / 365)
    if not proche(o['prix'], ref, 1e-6, 1e-6): echecs.append(f'BS prix {t,S,k,T,r,q,v} {o["prix"]} {ref}')
    for g, x in grecs.items():
        if not proche(o[g], x, 1e-3, 1e-4): echecs.append(f'BS {g} {t,S,k,T,r,q,v} {o[g]} {x}')
    if not proche(o['gamma'], gamma(t, S, k, T, r, q, v), 5e-3, 1e-4): echecs.append(f'BS gamma {t,S,k,T,r,q,v}')
for (c, y, n, f), o in D['oblig']:
    P = lambda x: prix(c, x, n, f)
    if not (proche(o['prix'], P(y), 1e-9) and proche(o['mod'], -der(P, y, 1e-3) / P(y) * 100, 1e-5) and proche(o['conv'], der2(P, y, 1e-2) / P(y) * 1e4, 1e-3)): echecs.append(f'oblig {c,y,n,f}')

# ---------- affirmations théoriques ----------
A = {}
def test(i): return lambda f: A.__setitem__(i, f)
def simu(corr, vol, T=1., n=400000):
    Z = np.random.default_rng(3).multivariate_normal(np.zeros(len(vol)), corr, n); v = np.array(vol); return np.exp(-v * v / 2 * T + v * R(T) * Z)
def mc(rho, k, v=.25): return simu(np.full((k, k), rho) + (1 - rho) * np.eye(k), [v] * k)
A['o2'] = lambda: all(prix(3, 4, n) < 100 for n in range(1, 40))
def _():  # rendement réalisé si réinvestissement plus bas
    P = prix(4.2, 4.2, 10); fv = sum(4.2 * 1.03 ** (10 - i) for i in range(1, 11)) + 100; return (fv / P) ** .1 - 1 < .042
A['o3'] = _
A['o4'] = lambda: proche((1.02 ** 2 - 1) * 100, 4.04)
A['o5'] = lambda: proche((1.03 ** 2 / 1.02 - 1) * 100, 4.01, 1e-3)
def _():  # gagner contre le cash <=> finir sous le forward
    z1, z2 = .02, .03; f = (1 + z2) ** 2 / (1 + z1) - 1; gain = lambda x: (1 + z2) ** 2 / (1 + x) - (1 + z1); return gain(f - .001) > 0 > gain(f + .001) and f - .001 > z2
A['o6'] = _
A['o7'] = lambda: prix(3, 2.8, 9) > prix(3, 3, 10) - .01 and prix(3, 2.8, 9) - prix(3, 3, 9) > 0
A['o8'] = lambda: sum((2 + .6) / (1.029) ** i for i in range(1, 6)) + 100 / 1.029 ** 5 < 100
A['o10'] = lambda: 210 - 45 == 165
def _():
    z = [.02 + .002 * i for i in range(10)]; d = [(1 + x) ** -(i + 1) for i, x in enumerate(z)]; par = (1 - d[-1]) / sum(d); return par < z[-1] < d[-2] / d[-1] - 1
A['o17'] = _
def _():  # référence interpolée : au fil de mars, elle passe de I(déc) à I(jan)
    I = {12: 100., 1: 99.}; ref = lambda j: I[12] + (j - 1) / 31 * (I[1] - I[12]); return ref(1) == 100 and proche(ref(32), 99)
A['o18'] = _
def mac(c, y, n): P = prix(c, y, n); return sum(i * (c + (100 if i == n else 0)) * (1 + y / 100) ** -i for i in range(1, n + 1)) / P
def mod(c, y, n): return mac(c, y, n) / (1 + y / 100)
def conv(c, y, n): return der2(lambda x: prix(c, x, n), y, 1e-2) / prix(c, y, n) * 1e4
A['r1'] = lambda: proche(mac(0, 4, 8), 8)
A['r2'] = lambda: -7 * .5 == -3.5
A['r3'] = lambda: all(mac(c, 4, 15) > mac(c + 1, 4, 15) for c in range(9))
def _():
    a, b, m = [(mod(3, 3, n), conv(3, 3, n)) for n in (2, 30, 10)]; w = (b[0] - m[0]) / (b[0] - a[0]); return w * a[1] + (1 - w) * b[1] > m[1]
A['r4'] = _
def callable_(y, c=5., n=10, K=100., sg=1, vol=.15, pas=200):
    """Arbre sur le taux (lognormal, courbe plate) : option de rappel (sg=1) ou de vente (sg=-1) au pair dès 1 an."""
    m = n; u = E(vol); V = np.full(m + 1, 100. + c)
    for i in range(m - 1, -1, -1):
        r = y / 100 * u ** (2. * np.arange(i + 1) - i) * E(-vol * vol * i / 2); V = .5 * (V[1:] + V[:-1]) / (1 + r)
        if i > 0: V = (np.minimum if sg == 1 else np.maximum)(V, K); V = V + c
        if sg == 0: pass
    return V[0]
def eff(f, y, h=.25): return -(f(y + h) - f(y - h)) / (2 * h) / f(y) * 100
def convx(f, y, h=.5): return f(y + h) + f(y - h) - 2 * f(y)
A['r5'] = lambda: eff(callable_, 2) < eff(callable_, 8) and convx(callable_, 5) < 0
A['r12'] = lambda: eff(lambda y: callable_(y, sg=-1), 8) < eff(lambda y: prix(5, y, 10), 8) and all(convx(lambda y: callable_(y, sg=-1), y) > 0 for y in (3, 5, 7))
A['o9'] = lambda: callable_(5) < prix(5, 5, 10)
A['o19'] = lambda: callable_(5, sg=-1) > prix(5, 5, 10)
def _():  # risque d'horizon : duration > horizon, hausse des taux => perte à l'horizon
    n = next(k for k in range(5, 30) if mac(5, 5, k) > 7); w = lambda y: sum(5 * (1 + y / 100) ** (4 - i) for i in range(1, 5)) + prix(5, y, n - 4); return w(6) < w(5) < w(4)
A['r8'] = _
A['r9'] = lambda: abs(((1 + .03 / 4) * 100 / (1 + (.03 + 1e-4) / 4) - 100) / 100 / 1e-4) <= .25
A['r10'] = lambda: proche(-der(lambda y: 1 / y, .04, 1e-6) * .04, 25, 1e-4) and proche(1.04 / .04, 26)
A['r13'] = lambda: prix(4, 3, 15) - prix(4, 4, 15) > prix(4, 4, 15) - prix(4, 5, 15) > 0
A['r15'] = lambda: 20 - 20 == 0 and conv(3, 3, 2) / mod(3, 3, 2) < conv(3, 3, 10) / mod(3, 3, 10)
A['c2'] = lambda: proche(1.2 / .6, 2) and proche(1.2 / .8, 1.5)
def _():  # signe de l'upfront par actualisation des deux jambes
    h = .018 / .6; pv = lambda s: integrate.quad(lambda t: (.6 * h - s) * E(-(.02 + h) * t), 0, 5)[0]; return pv(.01) > 0 and abs(pv(.018)) < 1e-9
A['c4'] = _
A['c6'] = lambda: 200 - 287 == -87
A['c11'] = lambda: all(proche(min(V, 80), 80 - max(80 - V, 0)) for V in range(0, 200, 5)) and bs('p', 100, 80, 5, .02, 0, .4) > bs('p', 100, 80, 5, .02, 0, .2)
def tranches(rho, n=100, pd=.05):
    z = np.linspace(-8, 8, 2001); w = norm.pdf(z) * (z[1] - z[0]); p = N((norm.ppf(pd) - R(rho) * z) / R(1 - rho)); k = np.arange(n + 1)
    from scipy.stats import binom
    P = np.array([binom.pmf(j, n, p) @ w for j in k]); l = .6 * k / n; f = lambda a, b: P @ np.clip(l - a, 0, b - a) / (b - a); return f(0, .03), f(.12, .22), P @ l
def _(): a, b = tranches(.1), tranches(.5); return a[0] > b[0] and a[1] < b[1] and proche(a[2], b[2], 1e-3)
A['c13'] = _
A['c16'] = lambda: proche(.6 * 10 - 1.2, 4.8)
A['c21'] = lambda: proche(3 * .25, .75)
A['s3'] = lambda: (prix(3, 2.5, 10) - 100) > 0
def _():  # CTD sous et au-dessus de 6 % : coût = P / CF
    f = lambda y: [prix(3, y, n) / prix(3, 6, n) for n in (8, 11)]; return f(3)[0] < f(3)[1] and f(8)[0] > f(8)[1]
A['s7'] = _
A['s9'] = lambda: proche(100 - 97.85, 2.15)
def _():  # biais futures/forward, Ho-Lee : E*[L] sous la mesure risque-neutre > forward
    s, T, d = .01, 5., .25; r0 = .03; n = 400000; m = 200; dt = T / m; g = np.random.default_rng(1).standard_normal((m, n // 10)); W = np.cumsum(g, 0) * R(dt) * s
    t = (np.arange(m) + 1) * dt; r = r0 + s * s * t[:, None] ** 2 / 2 + W; rT = r[-1]
    P = np.exp(-rT * d - .5 * s * s * T * d * d + 0) ; L = (1 / P - 1) / d; return L.mean() > (E(r0 * d) - 1) / d + 1e-4
A['s10'] = _
def _():  # corrélation futures/taux positive : les marges réinvesties avantagent l'acheteur
    g = np.random.default_rng(2).standard_normal(200000); F = 100 + g; r = .03 + .01 * g; return ((F - 100) * (1 + r)).mean() > 0
A['s13'] = _
A['s18'] = lambda: 100 * E(.03 + .02 - .08) < 100
A['s19'] = lambda: proche(1e5 * 1e-4, 10)
A['s21'] = lambda: proche((2 - 1.9) / .25, .4)
A['p2'] = lambda: 6 - max(50 - 47, 0) == 3
A['p3'] = lambda: all(max(s - 100, 0) + 100 == max(100 - s, 0) + s for s in range(0, 250, 7))
A['p4'] = A['p3']
A['p5'] = lambda: all(s - max(s - 100, 0) == 100 - max(100 - s, 0) for s in range(0, 250, 7))
A['p6'] = lambda: bs('c', 100, 100, 1, .05) > bs('c', 100, 100, 1, .02) and bs('p', 100, 100, 1, .05) < bs('p', 100, 100, 1, .02)
A['p7'] = lambda: all(proche(arbre('c', S, 100, 1, .05, 0, .3, am=True), arbre('c', S, 100, 1, .05, 0, .3), 1e-9) and bs('c', S, 100, 1, .05, 0, .3) > S - 100 for S in (90, 120, 180)) and arbre('c', 150, 100, 1, .01, .1, .2, am=True) > arbre('c', 150, 100, 1, .01, .1, .2) + .1
A['p8'] = lambda: proche(bs('p', 50, 100, 1, .05, 0, .2), 45.1, 2e-3) and arbre('p', 50, 100, 1, .05, 0, .2, am=True) >= 50 - 1e-9 and arbre('p', 100, 100, 1, .05, 0, .2, am=True) > bs('p', 100, 100, 1, .05, 0, .2) + .1
A['p10'] = lambda: max(range(60, 141), key=lambda s: max(s - 90, 0) - 2 * max(s - 100, 0) + max(s - 110, 0)) == 100
A['p11'] = lambda: gamma('c', 100, 100, 1) < gamma('c', 100, 100, 1 / 12) and vega('c', 100, 100, 1) > vega('c', 100, 100, 1 / 12)
A['p12'] = lambda: delta('c', 100, 110, .5) > 0 and -delta('p', 100, 90, .5) > 0 and abs(vega('c', 100, 110, .5) - vega('p', 100, 90, .5)) < .3 * vega('c', 100, 110, .5)
A['p13'] = lambda: proche(C['k_bino'](dict(S=100, u=1.2, d=.9, rr=2, K=100)), .4 * 20 / 1.02)
A['p14'] = lambda: all(proche(max(s - 90, 0) - max(s - 110, 0) + max(110 - s, 0) - max(90 - s, 0), 20) for s in range(0, 200, 3))
A['p15'] = lambda: bs('c', 100, 100, 1, .03, .04) < bs('c', 100, 100, 1, .03, .02) and bs('p', 100, 100, 1, .03, .04) > bs('p', 100, 100, 1, .03, .02)
A['p16'] = lambda: 14 - 18 + 3 == -1 and all(max(s - 90, 0) - 2 * max(s - 100, 0) + max(s - 110, 0) >= 0 for s in range(200))
A['p18'] = lambda: (lambda f: f(110) == 10 and f(120) == 0 and f(200) < f(130) < 0)(lambda s: max(s - 100, 0) - 2 * max(s - 110, 0))
A['p19'] = lambda: proche(4 / 1.04, 3.846, 1e-3)
A['p9'] = lambda: gamma('c', 100, 100, .5) > 0 and vega('c', 100, 100, .5) > 0
A['g1'] = lambda: proche(.35 * 2, .7)
A['g2'] = lambda: gamma('c', 100, 100, .05) > max(gamma('c', 100, 100, 2), gamma('c', 100, 140, .05), gamma('c', 160, 100, 2))
A['g3'] = lambda: theta('c', 100, 100, .5) < 0
A['g4'] = lambda: proche(integ(lambda x: float(x > 110), 100, 1, .03, 0, .25, [110]) * E(.03), N((math.log(100 / 110) + .03 - .25 ** 2 / 2) / .25), 1e-6) and delta('c', 100, 110, 1, .03, 0, .25) > N((math.log(100 / 110) + .03 - .25 ** 2 / 2) / .25)
def couv(vr, vi, n=20000, m=252):
    dt = 1 / m; S = np.full(n, 100.); g = np.random.default_rng(4); pl = np.full(n, -bs('c', 100, 100, 1, 0, 0, vi))
    for i in range(m):
        T = 1 - i * dt; d = N((np.log(S / 100) + vi * vi / 2 * T) / (vi * R(T))); S2 = S * np.exp(-vr * vr / 2 * dt + vr * R(dt) * g.standard_normal(n)); pl -= d * (S2 - S); S = S2
    return (pl + np.maximum(S - 100, 0)).mean()
A['g5'] = lambda: couv(.3, .2) > .5 and couv(.12, .2) < -.5 and abs(couv(.2, .2)) < .1
A['g6'] = lambda: vega('c', 100, 100, 2) > vega('c', 100, 100, .5) and gamma('c', 100, 100, 2) < gamma('c', 100, 100, .5) and proche(vega('c', 100, 95, 1, .03, .01, .25), 1e4 * .25 * gamma('c', 100, 95, 1, .03, .01, .25), 1e-3)
A['g7'] = lambda: delta('c', 100, 120, .5, v=.3) > delta('c', 100, 120, .5, v=.2) and delta('c', 120, 100, .5, v=.3) < delta('c', 120, 100, .5, v=.2)
def vomma(K): return der(lambda v: vega('c', 100, K, .5, v=v), .2, 1e-3)
A['g8'] = lambda: abs(vomma(100)) < .05 * min(vomma(75), vomma(130))
A['g9'] = lambda: delta('c', 100, 108, 7 / 365) < delta('c', 100, 108, 10 / 365) and delta('c', 108, 100, 7 / 365) > delta('c', 108, 100, 10 / 365)
A['g10'] = lambda: proche(delta('c', 100, 100, 1), N(.1), 1e-5) and proche(N(.1), .54, 1e-2) and proche(bs('c', 100, 100, 1), bs('p', 100, 100, 1))
A['g11'] = lambda: proche(gamma('c', 100, 90, 1, .03), gamma('p', 100, 90, 1, .03), 1e-4) and proche(vega('c', 100, 90, 1, .03), vega('p', 100, 90, 1, .03), 1e-6)
A['g12'] = lambda: proche(16 / R(252), 1, .01)
A['g13'] = lambda: -gamma('c', 100, 100, .5) < 0 and -vega('c', 100, 100, .5) < 0 and -theta('c', 100, 100, .5) > 0
A['g14'] = lambda: theta('p', 50, 100, 1, .05) > 0 and theta('c', 100, 100, 1, .05) < 0
A['g15'] = lambda: 1e4 * gamma('c', 100, 100, .1) > 5 * 130 ** 2 * gamma('c', 130, 100, .1)
A['g16'] = lambda: proche(delta('p', 100, 95, 1, .03), delta('c', 100, 95, 1, .03) - 1, 1e-6) and proche(delta('c', 100, 95, 1, .03, .02) - delta('p', 100, 95, 1, .03, .02), E(-.02), 1e-6)
def _():  # digital avec skew par différence de calls
    sm = lambda K: .2 - .0015 * (K - 100); d = -der(lambda K: bs('c', 100, K, 1, v=sm(K)), 100, .01); plat = -der(lambda K: bs('c', 100, K, 1, v=.2), 100, .01); return d > plat and proche(d, plat + vega('c', 100, 100, 1) * .0015, 1e-3)
A['v3'] = _
A['v5'] = lambda: .2 ** 2 * .5 < .3 ** 2 * .25 and (.2 ** 2 * .5 - .3 ** 2 * .25) / .25 < 0
def sabr(K, f, a, b, rho, nu, T=1.):
    x = math.log(f / K); fk = (f * K) ** ((1 - b) / 2); A_ = 1 + ((1 - b) ** 2 / 24 * a * a / fk ** 2 + rho * b * nu * a / 4 / fk + (2 - 3 * rho ** 2) / 24 * nu ** 2) * T; dn = fk * (1 + (1 - b) ** 2 / 24 * x * x + (1 - b) ** 4 / 1920 * x ** 4)
    if abs(x) < 1e-9: return a / dn * A_
    z = nu / a * fk * x; return a / dn * z / math.log((R(1 - 2 * rho * z + z * z) + z - rho) / (1 - rho)) * A_
def _():
    pente = lambda r: sabr(.04, .03, .2, 1, r, .4) - sabr(.02, .03, .2, 1, r, .4); courb = lambda n: sabr(.04, .03, .2, 1, 0, n) + sabr(.02, .03, .2, 1, 0, n) - 2 * sabr(.03, .03, .2, 1, 0, n); return pente(-.5) < pente(0) - .02 and courb(.8) > courb(.2)
A['v7'] = _
A['v8'] = lambda: abs(sabr(.04, .04, .2, 1, -.3, .3) / sabr(.02, .02, .2, 1, -.3, .3) - 1) < .001 and sabr(.04, .04, .006, 0, -.3, .3) < .55 * sabr(.02, .02, .006, 0, -.3, .3)
A['v9'] = lambda: all((s * s - 400) / 40 > s - 20 for s in range(5, 60) if s != 20)
def _():  # gamma cash d'un panier 1/K² constant ; panier équipondéré : non
    Ks = np.arange(5, 900, 1.); g = lambda S, w: sum(w(k) * S * S * norm.pdf((math.log(S / k) + .02) / .2) / (S * .2) for k in Ks); a = [g(S, lambda k: k ** -2) for S in (70, 100, 140)]; b = [g(S, lambda k: 1) for S in (70, 100, 140)]; return max(a) / min(a) < 1.001 and b[2] / b[0] > 2
A['v10'] = _
A['v15'] = lambda: proche(E(.03) * der2(lambda K: bs('c', 100, K, 1, .03, 0, .25), 110, .05), norm.pdf((math.log(1.1) - .03 + .03125) / .25) / 110 / .25, 1e-4)
A['v12'] = lambda: (lambda v: v(.9) > v(.2))(lambda r: R(.3 ** 2 * (1 / 50 + 49 / 50 * r)))
A['v17'] = lambda: proche(.09 / 12, .0075) and proche(.04, .2 ** 2)
def _():  # Heston : la variance reste positive si 2κθ > ξ² (loi stationnaire gamma nulle en 0) ; densité explose sinon
    from scipy.stats import gamma as G; f = lambda k, t, x: G.pdf(1e-9, 2 * k * t / x ** 2, scale=x * x / 2 / k); return f(2, .04, .3) < 1 and f(2, .04, .8) > 1e3
A['v16'] = _
A['t4'] = lambda: all(proche(max(s - .03, 0) - max(.03 - s, 0), s - .03) for s in np.linspace(-.02, .08, 21))
A['t3'] = lambda: (100 - prix(3, 4, 10) > 0) and (100 - prix(3, 2, 10) < 0)
A['t5'] = lambda: proche(80 / R(252), 5.04, 1e-3) and proche(80 / R(12), 23.1, 1e-3)
def _():  # vol du taux swap croissante avec la corrélation des forwards
    w = np.ones(10) / 10; f = lambda r: R(w @ (np.full((10, 10), r) + (1 - r) * np.eye(10)) @ w); return f(.95) > f(.5)
A['t7'] = _
A['t12'] = lambda: bach(.03, .03, 1, .008) - bach(.03, .04, 1, .008) < bach(.03, .03, 1, .008) and all(max(s - .03, 0) - max(s - .04, 0) <= .01 + 1e-12 for s in np.linspace(0, .1, 50))
def _():  # E sous mesure T-forward du taux swap > forward (modèle : poids P(T)/A(S))
    s = np.random.default_rng(5).standard_normal(400000); S = .03 + .008 * R(5) * s; S = np.maximum(S, 1e-4); A_ = (1 - (1 + S) ** -10) / S; w = 1 / A_; return (S * w).mean() / w.mean() > S.mean() + 5e-4
A['t10'] = _
def _():  # conditional bull steepener, payoffs en pb à DV01 égale
    f = lambda d2, d10: max(-d2, 0) - max(-d10, 0); return f(-40, -15) == 25 and f(30, 50) == 0 and f(50, 10) == 0 and f(-10, -40) < 0
A['t13'] = _
A['t14'] = lambda: proche(bs('c', .03, .03, 1, 0, 0, .2), bach(.03, .03, 1, .006), 5e-3)
A['t15'] = lambda: (lambda f: f(-100) < 0 and f(20) > 0 and f(0) > 0)(lambda dy: 10 - max(-dy - 20, 0))
A['t17'] = lambda: proche(bach(.03, .03, 4, .008) / bach(.03, .03, 1, .008), 2, 1e-6)
def _():  # Vasicek : loi gaussienne, probabilité de taux négatif > 0
    a, b, s, r0, T = .1, .02, .01, .02, 5; return N((0 - (r0 * E(-a * T) + b * (1 - E(-a * T)))) / (s * R((1 - E(-2 * a * T)) / 2 / a))) > .01
A['t11'] = _
def uo(S, K, B, T, v, n=0):
    """Call up-and-out, r=q=0, par la densité du brownien absorbé."""
    s = v * R(T); mu = -v * v / 2 * T; b = math.log(B / S); f = lambda x: (S * E(x) - K) * (norm.pdf((x - mu) / s) - E(2 * mu * b / s ** 2) * norm.pdf((x - 2 * b - mu) / s)) / s
    return integrate.quad(f, math.log(K / S), b, epsabs=1e-12)[0]
A['x2'] = lambda: uo(118, 100, 120, .1, .22) < uo(118, 100, 120, .1, .2) and uo(118.1, 100, 120, .1, .2) < uo(118, 100, 120, .1, .2)
def chemins(n=60000, m=240, v=.2):
    g = np.random.default_rng(6).standard_normal((n, m)); return 100 * np.exp(np.cumsum(-v * v / 2 / m + v / R(m) * g, 1))
X = chemins()
def _():
    c = np.maximum(X[:, -1] - 100, 0); h = X.max(1) >= 120; return proche((c * h).mean() + (c * ~h).mean(), c.mean()) and c.mean() >= (c * h).mean()
A['x1'] = _
A['x3'] = lambda: all((max(s - 99, 0) - max(s - 100, 0)) >= float(s > 100) for s in np.linspace(80, 120, 401))
A['x4'] = lambda: np.maximum(X.mean(1) - 100, 0).mean() < .65 * np.maximum(X[:, -1] - 100, 0).mean() and proche(1 / R(3), .577, 1e-3)
A['x5'] = lambda: (X[:, -1] - np.minimum(X.min(1), 100)).mean() > np.maximum(X[:, -1] - 100, 0).mean()
A['x7'] = lambda: bs('p', 100, 100, 1, v=.35) > bs('p', 100, 100, 1, v=.2)
A['x8'] = lambda: np.maximum(1 - mc(.9, 3).min(1), 0).mean() < np.maximum(1 - mc(.2, 3).min(1), 0).mean()
A['x10'] = lambda: np.maximum(mc(.9, 2).mean(1) - 1, 0).mean() > np.maximum(mc(.2, 2).mean(1) - 1, 0).mean()
A['x11'] = lambda: np.maximum(mc(.9, 2).max(1) - 1, 0).mean() < np.maximum(mc(.2, 2).max(1) - 1, 0).mean()
def _():  # quanto : X = EUR par USD, sous Q_EUR ; E[S_T] sous Q_EUR < forward USD si rho > 0
    ru, re_, vs, vx, rho = .04, .02, .25, .1, .5; Z = np.random.default_rng(8).multivariate_normal([0, 0], [[1, rho], [rho, 1]], 1000000)
    S = 100 * np.exp(ru - vs ** 2 / 2 + vs * Z[:, 0]); Xt = np.exp(re_ - ru - vx ** 2 / 2 + vx * Z[:, 1])  # S sous Q_USD ; change de mesure Q_EUR = X·e^{(ru-re)}…
    # sous Q_EUR, S·X·e^{-re} doit être une martingale : la dérive d de S vérifie d + (re-ru) + rho·vs·vx = re
    d = ru - rho * vs * vx; Sq = 100 * np.exp(d - vs ** 2 / 2 + vs * Z[:, 0]); return proche((Sq * Xt).mean() * E(-re_), 100, 2e-3) and Sq.mean() < 100 * E(ru) - .5
A['x12'] = _
A['x13'] = lambda: (np.maximum(X[:, -1] - 100, 0) * (X[:, 19::20].max(1) < 120)).mean() > (np.maximum(X[:, -1] - 100, 0) * (X.max(1) < 120)).mean()
A['x14'] = lambda: proche(100 / 1.04 ** 5, 82.19, 1e-3) and proche(100 / 1.01 ** 5, 95.15, 1e-3)
A['x15'] = lambda: proche(bs('c', 200, 200, 1, .02), 2 * bs('c', 100, 100, 1, .02), 1e-9)
def _():  # Bermuda >= max européennes : arbre normal sur le taux forward, exercice à 1 ou 2 ans
    n = 200; s = .008 * R(2 / n); x = .03 + s * (2 * np.arange(n + 1) - n); V = np.maximum(x - .03, 0) * 8
    for i in range(n - 1, -1, -1):
        V = .5 * (V[1:] + V[:-1])
        if i == n // 2: y = .03 + s * (2 * np.arange(i + 1) - i); V = np.maximum(V, np.maximum(y - .03, 0) * 9)
    return V[0] >= max(bach(.03, .03, 1, .008) * 9, bach(.03, .03, 2, .008) * 8) - 1e-6
A['t9'] = _
for i, f in A.items():
    if i not in D['ids']: echecs.append('id inconnu ' + i); continue
    try: ok = bool(f())
    except Exception as e: ok = False; print(i, repr(e))
    if ok: passes.add(i)
    else: echecs.append('affirmation ' + i)

# ---------- macro, actions, change, risque ----------
A['ma5'] = lambda: 4 + 2 + .5 * (4 - 2) + .5 * 1 == 7.5
A['ma9'] = lambda: proche((1.05 / 1.03 - 1) * 100, 1.94, 1e-2, 5e-3)
A['ma11'] = lambda: proche(optimize.brentq(lambda s: (100 * 1.04 - s * 1.02) / 1.02 - 100, -10, 10), 1.96, 1e-2, 5e-3)
A['ma17'] = lambda: proche((1.06 / 1.02 - 1) * 100, 4, .03)
A['ac1'] = lambda: 3 + 1.2 * 5 == 9
A['ac2'] = lambda: proche(sum(3 * 1.03 ** k / 1.08 ** (k + 1) for k in range(1500)), 60)
A['ac7'] = lambda: proche(.6 * 10 + .4 * 5 * .75, 7.5)
A['ac8'] = lambda: proche(R(np.array([.5, .5]) @ np.diag([400., 400.]) @ np.array([.5, .5])), 14.142, 1e-4)
A['ac9'] = lambda: (10 - 3) / 14 == .5
A['ac13'] = lambda: proche(48 / 5, 9.6)
A['ac14'] = lambda: proche((1 / .95 - 1) * 100, 5.3, 1e-2)
A['ac16'] = lambda: proche(optimize.minimize_scalar(lambda f: -(.55 * math.log(1 + f) + .45 * math.log(1 - f)), bounds=(0, .9), method='bounded').x, .1, 1e-3)
A['ac17'] = lambda: proche((1.3 * 100 - 30) / 100, 1)
A['fx2'] = lambda: proche(1.10 * 1.04 / 1.02, 1.1216, 1e-4)
A['fx7'] = lambda: (lambda F: F(0) / F(1) - 1 < 0)(lambda t: 100 * E(.05 * t))
A['re2'] = lambda: proche(np.random.default_rng(9).standard_normal((400000, 10)).sum(1).std(), 3.16, 5e-3)
def _(): es = norm.pdf(norm.ppf(.975)) / .025; return proche(es, norm.ppf(.99), .01)
A['re3'] = _

# ---------- données pays : recalcul à partir des chiffres bruts ----------
brut = (ICI / '../js/chiffres.js').read_text(encoding='utf8'); CH = json.loads(brut.split('CHIFFRES = ')[1].split(';\n')[0])
for k, L in D['donnees'].items():
    ok = True
    for p, a, choix in L:
        if k[:2] == 'n_' and k[2:] in CH: ok &= CH[k[2:]][p['c']][p['a'] - 2020] == a
        elif k[:2] == 'm_':
            v = [CH[k[2:]][c][p['a'] - 2020] for c in p['out']]; ok &= v[0] == (max if p['haut'] else min)(v) and len(set(v)) == 4
        ok &= sum(x[1] for x in choix) == 1 and len({x[0] for x in choix}) == 4
    if ok: passes.add(k)
    else: echecs.append('donnée ' + k)

# ---------- cas de desk ----------
q = lambda n, a, b, tol: None if abs(a - b) <= tol else echecs.append(f'cas {n} : {a} attendu {b}')
pr = 2 * bach(.03, .03, .25, .008) * 8.5 * 1e8
q('straddle prime', pr, 2.71e6, 5e3); q('be', 80 / R(252), 5.04, .01)
g = 8.5 * 1e8 * der2(lambda F: bach(F, .03, .25, .008) + bach(-F, -.03, .25, .008), .03, 1e-5) * 1e-8
ve = 8.5 * 1e8 * der(lambda v: bach(.03, .03, .25, v), .008, 1e-6) * 1e-4 * 2
q('gamma', g, 1700, 10); q('vega', ve, 34000, 200)
q('pnl', .5 * 1700 * (144 - 6400 / 252), 100800, 60); q('bilan', .5 * 1700 * (144 - 6400 / 252) - 204000, -103200, 60)
q('upf', 160 * 4.2 * 20 * 100, 1.344e6, 1); q('pd', 2.6 / .6, 4.333, .01); q('mtm', 300 * 3.9 * 2000, 2.34e6, 1); q('def', .7 * 20, 14, 1e-9)
q('dv01', 80e6 * .95 * 9e-4, 68400, 1e-6); q('n', 34200 / (1e5 * .97 * 8e-4 / .78), 344, .5); q('dp', 76e6 * (-9 * .004 + 50 * .004 ** 2), -2.675e6, 1500)
q('base', 98.4 - 130.5 * .755, -.1275, 1e-9); q('irr', (130.5 * .755 + 1.25 - 99) / 99 * 400, 3.14, .005); q('gain', (.7775 - 99 * .02 / 4) * 1e6, 282500, 1)
q('c1', .5 * 1e4, 5000, 0); q('c2', (max(70, 90) - 100) * 1e4 - 5000, -105000, 0); q('c3', (min(130, 115) - 100) * 1e4 - 5000, 145000, 0)

echecs += D['err']
tr = [k for k in ('tirage', 'tirage4', 'srs', 'sansRepetition') if not D[k]]; echecs += tr
print(f"{len(passes)} questions vérifiées par le calcul sur {D['nb']}, {sum(map(len, D['calculs'].values()))} tirages recalculés")
print('ECHECS :' if echecs else 'Aucun échec.'); [print(' -', e) for e in echecs]
qs = sorted(i for i in passes if i[:2] not in ('k_', 's_', 'n_', 'm_'))
if not echecs: (ICI / '../js/verifies.js').write_text("/* Généré par verif/verif.py : affirmations contrôlées numériquement. */\n'use strict';\nconst VERIFIES = new Set(" + json.dumps(qs) + ');\n', encoding='utf8')
sys.exit(bool(echecs))
