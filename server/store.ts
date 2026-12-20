import { industry } from "./industry.ts";
import { getStore } from "@netlify/blobs";
import { readFileSync } from "node:fs";
import { gzipSync, gunzipSync } from "node:zlib";
import { randomUUID } from "node:crypto";
import { defaults, rank, type Row } from "../src/engine.ts";
import { collect } from "./providers.ts";
export const db = () => getStore({ name: "hunter-v1", consistency: "strong" });
export const get = async (k: string) =>
  (await db().get(k, { type: "json" })) as any;
export const put = async (k: string, v: any) => db().setJSON(k, v);
export const dublin = (date: Date) =>
  date.toLocaleDateString("sv-SE", { timeZone: "Europe/Dublin" });
export const initial = () =>
  JSON.parse(readFileSync("server/initial.json", "utf8"));
export const prefs = async () =>
  (await get("preferences")) || {
    watch: {},
    weights: defaults,
    budget: 0,
    private: [],
  };
export async function pack(k: string, v: any, immutable = false) {
  let data = gzipSync(JSON.stringify(v));
  return db().set(
    k,
    new Uint8Array(data).buffer,
    immutable ? { onlyIfNew: true } : {},
  );
}
export async function unpack(k: string) {
  let data = await db().get(k, { type: "arrayBuffer" });
  return data ? JSON.parse(gunzipSync(new Uint8Array(data)).toString()) : null;
}
export function snapshot(state: Row, weights: number[], now: Date) {
  let ranked = rank(state.rows, weights, +now),
    top = ranked.filter((x) => !x.reason).slice(0, 10);
  return {
    at: now.toISOString(),
    model: 1,
    weights,
    top: top.map((x) => ({
      t: x.t,
      cik: x.cik,
      score: x.score,
      sector: x.sector,
      close: x.price,
      date: x.quote?.date,
    })),
    indices: state.indices,
    closes: ranked
      .filter((x) => x.price)
      .map((x) => [x.cik, x.price, x.quote.date]),
  };
}
export async function record(state: Row, weights: number[]) {
  let snap = snapshot(state, weights, new Date()),
    key = "archive/" + snap.at + "-" + randomUUID();
  await pack(key, { ...snap, rows: state.rows }, true);
  let history = (await unpack("history")) || [];
  history.unshift({ ...snap, key });
  await pack("history", history);
  await pack("latest", { ...state, rankedAt: snap.at, weights });
  return snap;
}
export async function start() {
  let current = await unpack("latest");
  if (current) {
    for (const f of current.feed) f.classification = industry(f);
    return current;
  }
  let seed = initial();
  for (const f of seed.feed) f.classification = industry(f);
  if ((await db().setJSON("init", true, { onlyIfNew: true })).modified)
    await record(seed, defaults);
  return (await unpack("latest")) || seed;
}
// Do not replicate the full archive on a timestamp-only poll.
function material(rows: Row[]) {
  return JSON.stringify(rows, (k, v) => (k === "at" ? undefined : v));
}
export async function refresh(ticker = "") {
  let old = await start();
  if (
    !(
      await db().setJSON("lock/" + Math.floor(Date.now() / 300000), true, {
        onlyIfNew: true,
      })
    ).modified
  )
    return false;
  let next = await collect(old, ticker);
  let w = (await prefs()).weights;
  if (
    dublin(new Date(old.rankedAt || 0)) !== dublin(new Date()) ||
    material(old.rows) !== material(next.rows) ||
    JSON.stringify(w) !== JSON.stringify(old.weights)
  )
    await record(next, w);
  else await pack("latest", next);
  return true;
}
export async function briefing(now: Date) {
  let h = Number(
    now.toLocaleString("en-GB", {
      timeZone: "Europe/Dublin",
      hour: "2-digit",
      hourCycle: "h23",
    }),
  );
  if (h !== 7) return;
  let state = await start(),
    history = (await unpack("history")) || [],
    y = history.find((x) => dublin(new Date(x.at)) < dublin(now)),
    top = history[0]?.top || [];
  let recent = (x) => Date.parse(x.date) > +now - 864e5;
  await db().setJSON(
    "brief/" + dublin(now),
    {
      at: now.toISOString(),
      top: top.map((x) => x.t),
      entries: y
        ? top.filter((x) => !y.top.some((a) => a.cik === x.cik)).map((x) => x.t)
        : null,
      exits: y
        ? y.top.filter((x) => !top.some((a) => a.cik === x.cik)).map((x) => x.t)
        : null,
      filings: state.feed.filter(recent).slice(0, 8),
      news: state.news?.filter(recent).slice(0, 5),
      risks: rank(state.rows, state.weights, Date.parse(state.rankedAt))
        .filter(
          (x) =>
            top.some((a) => a.cik === x.cik) && Object.keys(x.penalties).length,
        )
        .map((x) => [x.t, Object.keys(x.penalties)]),
    },
    { onlyIfNew: true },
  );
}
