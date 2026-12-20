import { industry } from "./industry.ts";
import { defaults, type Row } from "../src/engine.ts";
import { initial } from "./store.ts";
export function publication(latest?: Row | null) {
  const seed = initial();
  const allowed = new Set(seed.rows.map((x) => x.cik + ":" + x.t));
  const input = latest?.rows?.length ? latest : seed;
  const rows = input.rows
    .filter((x) => allowed.has(x.cik + ":" + x.t))
    .map(
      ({
        cik,
        t,
        name,
        exchange,
        industry,
        sector,
        country,
        y,
        q,
        shares,
        shareDate,
        shareRef,
        at,
        events,
      }) => ({
        cik,
        t,
        name,
        exchange,
        industry,
        sector,
        country,
        y,
        q,
        shares,
        shareDate,
        shareRef,
        at,
        events: events.map(({ form, date, acc }) => ({ form, date, acc })),
      }),
    );
  const feed = input.feed
    .filter((x) => /^https:\/\/www\.sec\.gov\/Archives\//.test(x.url))
    .map((f) => {
      const { url, form, name, date, at } = f;
      return { url, form, name, date, at, classification: industry(f) };
    });
  const at = rows
    .map((x) => x.at)
    .sort()
    .at(-1);
  return {
    guest: true,
    state: {
      rows,
      feed,
      posts: [],
      at,
      rankedAt: at,
      weights: defaults,
      health: {
        "SEC financials": { at, count: rows.length },
        "SEC filings": {
          at: feed
            .map((x) => x.at)
            .sort()
            .at(-1),
          count: feed.length,
        },
      },
    },
    prefs: { watch: {}, private: [], weights: defaults, budget: 0 },
    history: [],
    config: { Massive: false, Finnhub: false, AI: false },
  };
}
