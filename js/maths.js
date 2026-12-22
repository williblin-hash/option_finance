/* Fonctions de calcul partagées : Black-Scholes, Bachelier, obligations. Contrôlées par verif/verif.py */
'use strict';
const M = {
  phi: x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI),
  /* Fonction de répartition normale : série / fraction continue, précision ~1e-14 */
  N(x) {
    const a = Math.abs(x);
    let r;
    if (a < 5) {
      let t = a, s = a;
      for (let i = 1; i < 200 && Math.abs(t) > 1e-17; i++) { t *= a * a / (2 * i + 1); s += t; }
      r = 0.5 + s * M.phi(a);
    } else {
      let f = 0;
      for (let i = 60; i > 0; i--) f = i / (a + f);
      r = 1 - M.phi(a) / (a + f);
    }
    return x >= 0 ? r : 1 - r;
  },
  /* Black-Scholes-Merton, taux continus. type : 'c' ou 'p'. vega pour 1 pt de vol, theta par jour calendaire */
  bs(type, S, K, T, r, q, v) {
    const sg = type === 'c' ? 1 : -1;
    if (T <= 0) {
      return { prix: Math.max(sg * (S - K), 0), delta: sg * (S - K) > 0 ? sg : 0, gamma: 0, vega: 0, theta: 0 };
    }
    const sq = Math.sqrt(T), d1 = (Math.log(S / K) + (r - q + v * v / 2) * T) / (v * sq), d2 = d1 - v * sq;
    const dq = Math.exp(-q * T), dr = Math.exp(-r * T);
    return {
      d1, d2,
      prix: sg * (S * dq * M.N(sg * d1) - K * dr * M.N(sg * d2)),
      delta: sg * dq * M.N(sg * d1),
      gamma: dq * M.phi(d1) / (S * v * sq),
      vega: S * dq * M.phi(d1) * sq / 100,
      theta: (-S * dq * M.phi(d1) * v / (2 * sq) - sg * r * K * dr * M.N(sg * d2) + sg * q * S * dq * M.N(sg * d1)) / 365
    };
  },
  /* Obligation : prix pour 100, coupon et taux en %, f coupons par an */
  oblig(c, y, n, f = 1) {
    const k = Math.round(n * f), yp = y / 100 / f, cp = c / f;
    let p = 0, d = 0, x = 0;
    for (let i = 1; i <= k; i++) {
      const cf = cp + (i === k ? 100 : 0), pv = cf / Math.pow(1 + yp, i);
      p += pv; d += i / f * pv; x += i * (i + 1) * pv;
    }
    const mac = d / p, mod = mac / (1 + yp);
    return { prix: p, mac, mod, conv: x / p / (f * f) / Math.pow(1 + yp, 2), dv01: mod * p / 1e4 };
  }
};
const nf = (x, d = 2) => {
  const s = (Math.abs(x) < Math.pow(10, -d) / 2 ? 0 : x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  return s.replace('-', '−');
};
