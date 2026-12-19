export type Row = Record<string, any>;
export const factors = [
  "Growth acceleration",
  "Industry growth",
  "Technology & moat",
  "Institutional flows",
  "Financial strength",
  "Relative valuation",
  "Discussion momentum",
  "Business catalysts",
  "Market momentum",
  "Management & insiders",
];
export const defaults = [18, 15, 12, 10, 10, 10, 8, 7, 5, 5];
export const finite = (v: any): v is number =>
  typeof v === "number" && Number.isFinite(v);
export const ratio = (a: any, b: any) =>
  finite(a) && finite(b) && b > 0 ? a / b : null;
export const pct = (a: any, b: any) => {
  let r = ratio(a, b);
  return r == null ? null : 100 * r;
};
export const growth = (a: any, b: any) =>
  finite(a) && finite(b) ? pct(a - b, b) : null;
const delta = (a: any, b: any) => (finite(a) && finite(b) ? a - b : null);
const avg = (xs: any[]) => {
  const f = xs.filter(finite);
  return f.length ? f.reduce((a, b) => a + b, 0) / f.length : null;
};
const clip = (x: number) => Math.max(0, Math.min(100, x));
export function metrics(c: Row) {
  let [a = {}, b = {}, d = {}] = c.y,
    [q = {}, p = {}, r = {}] = c.q;
  let rev = growth(a.sales, b.sales),
    prior = growth(b.sales, d.sales),
    qg = growth(q.sales, p.sales),
    income = growth(a.profit, b.profit),
    margin = pct(a.profit, a.sales),
    improve = delta(margin, pct(b.profit, b.sales)),
    lev = ratio(a.liabilities, a.equity),
    dil = growth(a.shares, b.shares),
    price = c.quote?.close,
    cap = price && c.shares > 0 ? price * c.shares : null;
  let pe = ratio(cap, a.profit),
    ps = ratio(cap, a.sales),
    pb = ratio(cap, a.equity);
  return {
    ...c,
    rev,
    prior,
    qg,
    income,
    margin,
    improve,
    lev,
    dil,
    price,
    cap,
    pe,
    ps,
    pb,
    accel: delta(qg, growth(p.sales, r.sales)) ?? delta(rev, prior),
    gross: pct(a.gross, a.sales),
    op: pct(a.operating, a.sales),
    roe: pct(a.profit, a.equity),
    rd: pct(a.rd, a.sales),
    cashMargin: pct(a.fcf, a.sales),
    earnAccel: delta(income, growth(b.profit, d.profit)),
    fcfChange: delta(a.fcf, b.fcf),
    vol: c.quote?.volume,
  } as Row;
}
export function rank(rows: Row[], weights = defaults, now = Date.now()) {
  const all = rows.map((x) =>
    metrics(
      x.quote && now - Date.parse(x.quote.date) > 6 * 864e5
        ? { ...x, quote: null, staleQuote: x.quote }
        : x,
    ),
  );
  return all
    .map((c) => {
      let [a, b] = c.y;
      const peers = all.filter(
        (x) =>
          x.sector === c.sector &&
          x.cik !== c.cik &&
          now - Date.parse(x.y[0].end) < 550 * 864e5,
      );
      const rel = (key: string) => {
        let p = peers.map((x) => x[key]).filter(finite);
        return p.length >= 3 && finite(c[key])
          ? (100 *
              p.reduce(
                (n, x) => n + (x < c[key] ? 1 : x === c[key] ? 0.5 : 0),
                0,
              )) /
              p.length
          : null;
      };
      const lin = (x, k = 1) => (finite(x) ? clip(50 + k * x) : null);
      let sector = avg(
        peers
          .map((x) => x.rev)
          .filter(finite)
          .map((x) => Math.max(-50, Math.min(100, x))),
      );
      let bank = c.sector === "Finance",
        bio = c.sector === "Life sciences",
        semi = c.sector === "Chips";
      let scores = [
        avg([
          lin(c.rev),
          lin(c.qg),
          lin(c.accel, 1.5),
          lin(c.earnAccel, 0.4),
          lin(c.income, 0.5),
          lin(c.improve, 3),
          rel("rev"),
        ]),
        peers.filter((x) => finite(x.rev)).length >= 3
          ? lin(sector, 1.5)
          : null,
        bank ? null : avg([rel("rd"), rel("gross")]),
        null,
        bank
          ? rel("roe")
          : avg([
              lin(c.margin, 1.5),
              lin(c.cashMargin, 2),
              finite(c.lev) ? clip(100 - 25 * c.lev) : null,
              bio ? rel("cashMargin") : semi ? rel("gross") : rel("op"),
            ]),
        avg(
          (bank ? ["pb", "pe"] : ["pe", "ps"]).map((k) => {
            let v = rel(k);
            return v == null ? null : 100 - v;
          }),
        ),
        null,
        null,
        null,
        null,
      ];
      let penalties: Row = {};
      if (!bank && (c.lev > 3 || (a.equity <= 0 && finite(a.equity))))
        penalties["High liabilities or nonpositive equity"] = 10;
      if (a.fcf < 0 && b?.fcf < 0) penalties["Two years of cash burn"] = 8;
      if (c.dil > 10) penalties["Share count up over 10%"] = 8;
      if (c.rev < 0 || c.qg < -10) penalties["Declining sales"] = 7;
      if (c.pe > 80 || c.ps > 25) penalties["Stretched annual multiple"] = 6;
      if (c.vol < 100000 && finite(c.vol)) penalties["Low daily volume"] = 12;
      const mass = scores.reduce<number>(
          (s, x, i) => s + (finite(x) ? weights[i] : 0),
          0,
        ),
        coverage = [
          c.rev,
          c.qg,
          c.income,
          c.accel,
          c.improve,
          c.margin,
          c.lev,
          c.cashMargin,
          c.dil,
          c.gross,
        ].filter(finite).length;
      const confidence = Math.round(
        ((100 * scores.filter(finite).length) / 10) * (0.5 + 0.05 * coverage),
      );
      let score = mass
        ? Math.round(
            clip(
              scores.reduce<number>((s, x, i) => s + (x ?? 0) * weights[i], 0) /
                mass -
                Object.values(penalties).reduce((a, b) => a + b, 0),
            ) * 10,
          ) / 10
        : null;
      let risk =
        Object.keys(penalties).length >= 2 ||
        a.profit < 0 ||
        penalties["Low daily volume"]
          ? "High"
          : Object.keys(penalties).length
            ? "Elevated"
            : "Standard";
      let stale = now - Date.parse(a.end) > 550 * 864e5;
      let reason = stale
        ? "Old annual data"
        : !finite(c.rev) ||
            !finite(c.margin) ||
            coverage < 5 ||
            confidence < 24 ||
            score == null
          ? "Insufficient evidence"
          : risk === "High"
            ? "Speculative"
            : null;
      return {
        ...c,
        peers: peers.map((x) => x.t),
        sectorGrowth: sector,
        scores,
        confidence,
        penalties,
        score,
        risk,
        reason,
      } as Row;
    })
    .sort(
      (a, b) => (b.score ?? -1) - (a.score ?? -1) || a.t.localeCompare(b.t),
    );
}
export function scenario(
  base,
  shares,
  price,
  n,
  g,
  m,
  multiple,
  dil,
  discount,
  fx,
  investment,
) {
  let cap = ((base * (1 + g / 100) ** n * m) / 100) * multiple,
    unit = cap / (shares * (1 + dil / 100) ** n),
    factor = (unit / price) * fx;
  return {
    cap,
    unit,
    cagr: 100 * (factor ** (1 / n) - 1),
    change: 100 * (factor - 1),
    value: investment * factor,
    pv: (investment * factor) / (1 + discount / 100) ** n,
    required: [2, 5, 10].map(
      (k) =>
        100 *
        (((k * price * shares) / (((base * m) / 100) * multiple * fx)) **
          (1 / n) *
          (1 + dil / 100) -
          1),
    ),
  };
}
