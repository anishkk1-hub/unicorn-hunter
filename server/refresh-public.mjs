import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { normalize } from "./sec.ts";
import { feed, unique } from "./providers.ts";
import { publication } from "./public.ts";
import { updateIndustries } from "./industry.ts";
const seed = publication();
const { rows, feed: old } = existsSync("previous.json")
  ? publication(JSON.parse(readFileSync("previous.json")).state).state
  : seed.state;
if (rows.length !== seed.state.rows.length) throw Error("Incomplete universe");
const paused = new Set();
let stopped = false,
  updated = 0;
async function read(url, xml = false) {
  const host = new URL(url).hostname;
  if (paused.has(host)) throw Error("Paused");
  await new Promise((r) => setTimeout(r, 420));
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "UnicornHunterAI PersonalResearch " +
        (process.env.SEC_CONTACT ||
          "https://github.com/anishkk1-hub/unicorn-hunter"),
    },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if ([429, 403].includes(res.status)) {
    paused.add(host);
    stopped = true;
  }
  if (!res.ok) throw Error("HTTP " + res.status);
  return xml ? res.text() : res.json();
}
const fresh = [];
for (const form of [
  "S-1",
  "F-1",
  "424B4",
  "13F-HR",
  "SCHEDULE 13D",
  "SCHEDULE 13G",
]) {
  try {
    const xml = await read(
      "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=" +
        encodeURIComponent(form) +
        "&count=40&output=atom",
      true,
    );
    fresh.push(
      ...feed(xml, new Date().toISOString()).filter(
        (x) =>
          Number.isFinite(Date.parse(x.date)) &&
          new URL(x.url).hostname === "www.sec.gov",
      ),
    );
  } catch (e) {
    console.warn(form, e.message);
  }
  if (stopped) break;
}
const filings = unique([...fresh, ...old], "url")
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 480);
stopped = false;
const batch = Math.floor(Date.now() / 14400000) % 6;
for (const c of rows.slice(12 * batch, 12 * batch + 12)) {
  if (stopped) break;
  const id = "CIK" + String(c.cik).padStart(10, "0") + ".json";
  try {
    const s = await read("https://data.sec.gov/submissions/" + id);
    const f = await read("https://data.sec.gov/api/xbrl/companyfacts/" + id);
    const row = normalize(
      [c.cik, c.name, c.t, c.exchange],
      f,
      s,
      new Date().toISOString(),
    );
    if (row?.y?.length && row.y.length >= Math.min(2, c.y.length)) {
      Object.assign(c, row);
      updated++;
    }
  } catch (e) {
    console.warn(c.t, e.message);
  }
}
await updateIndustries(filings, read, Date.now() + 30000);
console.log({ updated, filings: fresh.length, stopped });
const json = JSON.stringify(publication({ rows, feed: filings }));
writeFileSync("dist/research.json", json);
writeFileSync("dist/snapshot.json", json);
if (!updated || !fresh.length)
  console.warn(
    "::warning::SEC unavailable. Retained previous retrieval times.",
  );
