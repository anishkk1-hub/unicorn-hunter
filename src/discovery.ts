import { finite, growth, type Row } from "./engine.ts";
export const standardLimits = { sales: 3, growth: 100, value: false };
export function discovery(
  rows: Row[],
  limits = standardLimits,
  now = Date.now(),
) {
  const candidates: Row[] = [];
  for (const c of rows) {
    const a = c.y[0],
      [q, b, d] = c.q;
    const age = now - Date.parse(q?.end);
    if (
      c.reason ||
      c.sector === "Finance" ||
      !finite(age) ||
      age < 0 ||
      age > 210 * 864e5 ||
      ![
        a.sales,
        c.rev,
        c.qg,
        c.improve,
        c.cashMargin,
        c.lev,
        c.dil,
        c.fcfChange,
      ].every(finite) ||
      a.sales < 1e8 ||
      a.sales > limits.sales * 1e9 ||
      c.rev <= 0 ||
      c.rev >= limits.growth ||
      c.qg < 10 ||
      c.qg >= limits.growth ||
      c.improve < -5 ||
      c.cashMargin <= 0 ||
      c.lev < 0 ||
      c.lev > 2 ||
      c.dil > 10 ||
      (finite(c.cap) && (c.cap > 1e10 || c.cap < 3e8)) ||
      Object.keys(c.penalties).length
    )
      continue;
    const prior = growth(b?.sales, d?.sales);
    const acceleration = finite(prior) ? c.qg - prior : null;
    if (!(finite(acceleration) && acceleration > 0) && c.improve <= 0) continue;
    const fresh = (x: Row) =>
      finite(x.ps) &&
      x.ps > 0 &&
      finite(x.cap) &&
      x.cap > 0 &&
      x.quote?.date &&
      now - Date.parse(x.quote.date) >= 0 &&
      now - Date.parse(x.quote.date) <= 6 * 864e5 &&
      Math.abs(Date.parse(x.shareDate) - Date.parse(x.quote.date)) <=
        180 * 864e5;
    const peers = rows
      .filter(
        (x) =>
          x.cik !== c.cik &&
          x.sector === c.sector &&
          fresh(x) &&
          x.quote.date === c.quote?.date &&
          now - Date.parse(x.y[0].end) < 550 * 864e5,
      )
      .map((x) => x.ps)
      .sort((a, b) => a - b);
    const mid = Math.floor(peers.length / 2);
    const median =
      peers.length >= 3 && fresh(c)
        ? (peers[mid] + peers[peers.length - 1 - mid]) / 2
        : null;
    const discount = median ? 100 * (1 - c.ps / median) : null;
    if (limits.value && !(finite(discount) && discount > 0)) continue;
    const clip = (x: number) => Math.min(1, Math.max(0, x));
    const points = {
      "Smaller sales base": 25 * clip(1 - a.sales / (limits.sales * 1e9)),
      "Sales acceleration": 20 * clip((acceleration ?? 0) / 30),
      "Margin improvement": 15 * clip(c.improve / 5),
      "Free cash flow margin": 15 * clip(c.cashMargin / 20),
      "Rising free cash flow": c.fcfChange > 0 ? 10 : 0,
      "Lower liabilities": 10 * clip(1 - c.lev / 2),
      "Limited dilution": 5 * clip(1 - c.dil / 10),
    };
    const signal =
      Math.round(Object.values(points).reduce((a, b) => a + b, 0) * 10) / 10;
    candidates.push({ ...c, signal, points, acceleration, median, discount });
  }
  return candidates.sort(
    (a, b) => b.signal - a.signal || a.t.localeCompare(b.t),
  );
}
