import type { Row } from "../src/engine.ts";
const day = 864e5;
const average = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
export function track(history: Row[], benchmark = "SPY", now = Date.now()) {
  const candidates = new Map<number, Row>(),
    prices = new Map<number, Map<string, number>>(),
    index = new Map<string, number>();
  for (const h of [...history].sort((a, b) => a.at.localeCompare(b.at))) {
    for (const c of h.top)
      if (!candidates.has(c.cik)) candidates.set(c.cik, { ...c, at: h.at });
    for (const [id, p, date] of h.closes || []) {
      if (!(p > 0) || Date.parse(date) > Date.parse(h.at)) continue;
      if (!prices.has(id)) prices.set(id, new Map());
      if (!prices.get(id)!.has(date)) prices.get(id)!.set(date, p);
    }
    for (const x of h.indices || [])
      if (x.t === benchmark && x.close > 0 && !index.has(x.date))
        index.set(x.date, x.close);
  }
  const dates = [...index.keys()].sort();
  return [0, 1, 3, 6, 12, 36, 60].map((months) => {
    let due = 0,
      observed: Row[] = [];
    for (const [id, c] of candidates) {
      const after = Date.parse(c.at.slice(0, 10)) + day;
      let start = dates.find(
        (d) => Date.parse(d) >= after && Date.parse(d) < after + 7 * day,
      );
      let target = new Date(start ? Date.parse(start) : after);
      if (months) {
        let old = target.getUTCDate();
        target.setUTCDate(1);
        target.setUTCMonth(target.getUTCMonth() + months);
        target.setUTCDate(
          Math.min(
            old,
            new Date(
              Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
            ).getUTCDate(),
          ),
        );
      } else target.setUTCDate(target.getUTCDate() + 7);
      if (+target > now) continue;
      due++;
      if (!start) continue;
      let end = dates.find(
        (d) => Date.parse(d) >= +target && Date.parse(d) < +target + 7 * day,
      );
      if (!end) continue;
      let path = dates.filter((x) => x >= start && x <= end);
      let series = path.map((d) => prices.get(id)?.get(d) ?? NaN);
      if (
        series.some((x) => !Number.isFinite(x)) ||
        path.some(
          (x, i) => i > 0 && Date.parse(x) - Date.parse(path[i - 1]) > 7 * day,
        )
      )
        continue;
      let changes = series.slice(1).map((x, i) => x / series[i] - 1);
      if (!changes.length || changes.some((x) => Math.abs(x) > 0.4)) continue;
      let peak = 0,
        dd = 0;
      for (let v of series) {
        peak = Math.max(peak, v);
        dd = Math.min(dd, v / peak - 1);
      }
      let mu = average(changes),
        sd = Math.sqrt(average(changes.map((x) => (x - mu) ** 2)));
      observed.push({
        t: c.t,
        sector: c.sector,
        score: c.score,
        ret: 100 * (series.at(-1)! / series[0] - 1),
        bench: 100 * (index.get(end)! / index.get(start)! - 1),
        draw: 100 * dd,
        vol: 100 * sd * Math.sqrt(252),
        riskRatio: sd > 0 ? (mu / sd) * Math.sqrt(252) : null,
      });
    }
    let label =
      months === 0 ? "1W" : months >= 12 ? months / 12 + "Y" : months + "M";
    if (!due || observed.length !== due)
      return { label, due, count: observed.length };
    let sorted = observed.sort((a, b) => a.ret - b.ret),
      half = Math.floor(due / 2);
    const mean = (k: string) => average(sorted.map((x) => x[k]));
    const grouped = (fn: (x: Row) => string) =>
      Object.entries(Object.groupBy(sorted, fn)).map(([k, arr]) => [
        k,
        average(arr!.map((x) => x.ret)),
      ]);
    return {
      label,
      due,
      count: due,
      mean: mean("ret"),
      median: (sorted[half].ret + sorted[Math.floor((due - 1) / 2)].ret) / 2,
      beat: (100 * sorted.filter((x) => x.ret > x.bench).length) / due,
      market: mean("bench"),
      worst: sorted[0].t,
      best: sorted.at(-1)!.t,
      draw: Math.min(...sorted.map((x) => x.draw)),
      vol: mean("vol"),
      risk: sorted.every((x) => x.riskRatio !== null)
        ? mean("riskRatio")
        : null,
      multiples: [2, 5, 10].map(
        (v) =>
          (100 * sorted.filter((x) => x.ret >= 100 * (v - 1)).length) / due,
      ),
      sectors: grouped((x) => x.sector),
      scores: grouped((x) => Math.floor(x.score / 10) * 10 + "s"),
    };
  });
}
