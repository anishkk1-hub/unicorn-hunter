import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { defaults, metrics, rank, growth, scenario } from "../src/engine.ts";
import { social } from "../src/social.ts";
import { initial, unpack, dublin, briefing, get } from "../server/store.ts";
import { normalize } from "../server/sec.ts";
import { collect, feed } from "../server/providers.ts";
import handler from "../netlify/functions/research.ts";
import { setup } from "./local.mjs";
let seed = initial(),
  now = Date.parse("2026-12-19"),
  rows = seed.rows;
test("real SEC sample identity, periods, provenance", () => {
  assert.equal(rows.length, 72);
  assert.equal(new Set(rows.map((x) => x.cik)).size, rows.length);
  for (let c of rows) {
    assert.ok(c.y[0].refs.sales[2]);
    assert.equal(c.y[0].sales > 0, true);
    assert.ok(Date.parse(c.at) <= Date.now() + 864e5);
  }
  assert.equal(
    normalize([1, "A", "A", "Nasdaq"], { cik: 2 }, {}, ""),
    undefined,
  );
  assert.ok(
    seed.feed.every((x) => x.url.startsWith("https://www.sec.gov/Archives/")),
  );
});
test("invalid data & loss multiples suppressed", () => {
  assert.equal(growth(1, 0), null);
  assert.equal(growth(null, 2), null);
  assert.equal(growth(120, 100), 20);
  assert.equal(
    metrics({
      y: [{ sales: 20, profit: -3 }],
      q: [],
      quote: { close: 3 },
      shares: 3,
    }).pe,
    null,
  );
  assert.equal(
    metrics({
      y: [{ sales: 20, profit: 3 }],
      q: [],
      quote: { close: 3 },
      shares: 3,
    }).pe,
    3,
  );
});
test("weights, reproducibility, eligibility and high leverage", () => {
  assert.equal(
    defaults.reduce((x, y) => x + y),
    100,
  );
  let a = rank(rows, defaults, now),
    b = rank(rows, defaults, now);
  assert.deepEqual(a, b);
  assert.ok(a.some((x) => x.margin < 0 && x.reason));
  assert.ok(a.some((x) => x.rev > 20 && !x.reason));
  assert.ok(a.some((x) => x.lev > 3 && Object.keys(x.penalties).length));
  let missing = rank(
    [{ ...rows[0], y: [{ sales: 5, end: "2026-01-01" }], q: [] }],
    defaults,
    now,
  )[0];
  assert.ok(missing.reason);
  assert.ok(missing.confidence < a[0].confidence);
  assert.ok(rank(rows, defaults, now + 900 * 864e5).every((c) => c.reason));
});
test("scenario compounding, dilution and exchange rates", () => {
  let r = scenario(100, 10, 10, 5, 20, 10, 10, 20, 0, 1, 1000);
  assert.ok(Math.abs(r.value - 1000) < 1e-8);
  assert.equal(
    scenario(100, 10, 10, 1, 0, 10, 10, 0, 0, 2, 1000).required[0],
    0,
  );
});
test("social deduplication and feed host restriction", () => {
  let item = { title: "Buy now 100x", author: "a" };
  assert.equal(social([item, item]).dupes, 1);
  assert.equal(social([item]).promo, 1);
  assert.deepEqual(
    feed(
      '<feed><entry><link href="https://invalid.example"/></entry></feed>',
      "",
    ),
    [],
  );
});
test("outage preserves last working inputs", async () => {
  let original = global.fetch;
  try {
    global.fetch = async () => new Response("", { status: 429 });
    let r = await collect(seed);
    assert.deepEqual(r.rows, rows);
    assert.equal(r.health["SEC directory"].error, "HTTP 429");
  } finally {
    global.fetch = original;
  }
});
test("auth, origin, access limits, blob archive, settings, logout & Dublin DST", async () => {
  let b = await setup();
  try {
    let origin = "https://local.test",
      cookie = "";
    const call = (action, body = {}, o = origin, ip = "test") =>
      handler(
        new Request(origin + "/api", {
          method: "POST",
          headers: { origin: o, cookie, "content-type": "application/json" },
          body: JSON.stringify({ action, ...body }),
        }),
        { ip },
      );
    assert.equal((await call("load")).status, 401);
    assert.equal((await call("login", {}, "https://cross.test")).status, 403);
    for (let i = 0; i < 8; i++)
      assert.equal((await call("login", { key: "bad" })).status, 401);
    assert.equal((await call("login")).status, 429);
    let login = await call("login", { key: "local-test" }, origin, "other");
    assert.equal(login.status, 200);
    assert.match(
      login.headers.get("set-cookie"),
      /HttpOnly; Secure; SameSite=Strict/,
    );
    cookie = login.headers.get("set-cookie").split(";")[0];
    let first = await (await call("load")).json();
    assert.equal(first.history.length, 1);
    assert.equal(first.history[0].top.length, 10);
    let archive = await unpack(first.history[0].key);
    assert.equal(archive.rows.length, 72);
    assert.equal((await call("save", { data: { weights: [] } })).status, 400);
    assert.equal(
      (
        await call("save", {
          data: {
            ...first.prefs,
            watch: { AMD: { note: "private" } },
            weights: [19, ...defaults.slice(1)],
          },
        })
      ).status,
      200,
    );
    let next = await (await call("load")).json();
    assert.equal(next.prefs.watch.AMD.note, "private");
    assert.equal(next.history.length, 2);
    assert.deepEqual(archive, await unpack(first.history[0].key));
    assert.equal((await call("ask")).status, 403);
    for (let date of ["2026-06-03T06:00:00Z", "2026-12-03T07:00:00Z"]) {
      await briefing(new Date(date));
      assert.ok(await get("brief/" + dublin(new Date(date))));
    }
    await call("logout");
    assert.equal((await call("load")).status, 401);
  } finally {
    await b.stop();
  }
});
test("headers and private deployment boundary", () => {
  let toml = readFileSync("netlify.toml", "utf8");
  for (let x of [
    "frame-ancestors",
    "nosniff",
    "no-referrer",
    'publish = "dist"',
  ])
    assert.ok(toml.includes(x));
});
import { track } from "../server/performance.ts";
import deployCheck from "../netlify/functions/deploy-succeeded.ts";
test("forward prices start after publication, exclude repeated picks, withhold incomplete cohorts", () => {
  let h = Array.from({ length: 9 }, (_, i) => {
    let date = "2026-03-0" + (i + 1);
    return {
      at: date + "T12:00:00Z",
      top: [{ cik: 1, t: "A", sector: "Tech", score: 85 }],
      indices: [{ t: "SPY", close: 50, date }],
      closes: [[1, i === 0 ? 1 : 99 + i, date]],
    };
  });
  let s = track(h, "SPY", Date.parse("2026-03-10"))[0];
  assert.equal(s.due, 1);
  assert.ok(Math.abs(s.mean - 7) < 1e-8);
  h[1].top.push({ ...h[1].top[0], cik: 2, t: "B" });
  assert.equal(track(h, "SPY", Date.parse("2026-03-11"))[0].mean, undefined);
});
test("real Form 4 decoding and deploy archive replay", async () => {
  let b = await setup();
  try {
    assert.ok(
      rows.some((x) =>
        x.events.some((e) => e.insider?.details.some((d) => d.code === "S")),
      ),
    );
    await deployCheck();
  } finally {
    await b.stop();
  }
});
import { publication } from "../server/public.ts";
test("public feed excludes private fields, licensed data and owner-added symbols", () => {
  const seed = initial();
  let row = {
    ...seed.rows[0],
    quote: { close: 10, token: "SECRET" },
    note: "SECRET",
  };
  let input = {
    ...seed,
    weights: ["SECRET"],
    watch: "SECRET",
    news: ["SECRET"],
    posts: ["SECRET"],
    rows: [row, { ...row, t: "SECRET", cik: 8 }],
  };
  let result = publication(input);
  assert.equal(result.state.rows.length, 1);
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
  assert.deepEqual(result.prefs.watch, {});
  assert.ok(!result.state.rows[0].quote);
  assert.deepEqual(result.state.weights, defaults);
});
import { discovery, standardLimits } from "../src/discovery.ts";
test("early signals enforce size, acceleration, profitability and growth caps independently of overall rank", () => {
  const ranked = rank(rows, defaults, now),
    original = JSON.stringify(ranked);
  const list = discovery(ranked, standardLimits, now);
  assert.ok(list.length > 0 && list.length < 10);
  assert.equal(JSON.stringify(ranked), original);
  let c = list[0];
  for (let fields of [
    { rev: 100 },
    { qg: 100 },
    { cap: 11e9 },
    { cap: 20e6 },
    { cashMargin: 0 },
    { dil: null },
    { lev: 3 },
    { improve: -6 },
    { q: [] },
    { reason: "Speculative" },
    { q: [c.q[0]], improve: 0 },
    { y: [{ sales: 3.1e9 }] },
  ]) {
    assert.equal(
      discovery([{ ...c, ...fields }], standardLimits, now).length,
      0,
      JSON.stringify(fields),
    );
  }
  assert.ok(
    discovery(ranked, { ...standardLimits, sales: 1, growth: 50 }, now).every(
      (x) => x.rev < 50 && x.qg < 50 && x.y[0].sales <= 1e9,
    ),
  );
  assert.equal(discovery(ranked, standardLimits, now + 365 * 864e5).length, 0);
  assert.deepEqual(
    discovery(ranked.slice().reverse(), standardLimits, now).map((x) => x.t),
    list.map((x) => x.t),
  );
});
test("peer discount requires matching recent quotes, share dates and three comparable peers", () => {
  const ranked = rank(rows, defaults, now);
  const c = discovery(ranked, standardLimits, now)[0],
    opts = { ...standardLimits, value: true };
  assert.equal(discovery(ranked, opts, now).length, 0);
  let data = [1, 2, 3, 4].map((ps) => ({
    ...c,
    ps,
    cik: ps,
    shareDate: "2026-11-30",
    cap: 1e9,
    quote: { date: "2026-12-18" },
  }));
  assert.equal(discovery(data.slice(0, 3), opts, now).length, 0);
  let found = discovery(data, opts, now);
  assert.deepEqual(
    found.map((x) => x.ps),
    [1, 2],
  );
  assert.equal(found[0].median, 3);
  data[3].quote.date = "2026-12-17";
  assert.equal(discovery(data, opts, now).length, 0);
});

import { industry, updateIndustries } from "../server/industry.ts";
test("SEC industry uses the issuer CIK and rejects unknown records", () => {
  const filing = seed.feed.find(f => f.url.includes("/2131613/"));
  const value = industry(filing);
  assert.equal(value.code, "1700");
  assert.equal(value.url,"https://data.sec.gov/submissions/CIK0002131613.json");
  assert.equal(industry({...filing,form:"13F-HR"}),undefined);
  assert.equal(industry({...filing,url:filing.url.replace("www.sec.gov","wrong.example")}),undefined);
  assert.equal(industry({...filing,url:filing.url.replace("/2131613/","/9999999/"),classification:value}),undefined);
  const items = publication().state.feed.filter(f => /^[SF]-1|424B4/.test(f.form));
  assert.equal(items.length,23);
  assert.ok(items.every(f => f.classification?.label));
});
test("industry refresh batches duplicate filings, checks identity, retains cached data",async()=>{
 const sample = seed.feed.find(f => f.url.includes("/2131613/"));
 const record = {...sample,url:sample.url.replace("/2131613/","/9999999/")};
 const items = [record,{...record,form:"F-1/A"}];
 let calls=0;
 const read=async()=>{calls++;return {cik:"0009999999",sic:"1700",sicDescription:"Test category"}};
 await updateIndustries(items,read,Date.now()+10000);
 assert.equal(calls,1);
 assert.ok(items.every(f=>industry(f).label==="Test category"));
 for(const f of items){f.classification.at="2020-01-01";delete f.sicAttempt}
 await updateIndustries(items,async()=>{throw Error("offline")},Date.now()+10000);
 assert.equal(industry(items[0]).label,"Test category");
 const other={...sample,url:sample.url.replace("/2131613/","/9999998/")};
 await updateIndustries([other],read,Date.now()+10000);
 assert.equal(industry(other),undefined);
});
