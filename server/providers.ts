import { updateIndustries } from "./industry.ts";
import { ownership } from "./insiders.ts";
import { XMLParser } from "fast-xml-parser";
import { indexURL, normalize } from "./sec.ts";
import { finite, type Row } from "../src/engine.ts";
const ua =
  "UnicornHunterAI PersonalResearch " +
  (process.env.SEC_CONTACT || "https://unicorn-hunter-ai.netlify.app/");
async function request(url: string, headers = {}, xml = false) {
  let r = await fetch(url, {
    headers: { "User-Agent": ua, ...headers },
    redirect: "error",
    signal: AbortSignal.timeout(4200),
  });
  if (!r.ok) throw Error("HTTP " + r.status);
  return xml ? r.text() : r.json();
}
export function feed(text: string, at: string) {
  let entries = new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
  }).parse(text)?.feed?.entry;
  return [entries || []].flat().flatMap((e) => {
    let url = e.link?.["@_href"],
      form = e.category?.["@_term"];
    if (
      !/^https:\/\/www.sec.gov\/Archives\/edgar\/data\/\d+\/\d+\/[\d-]+-index.htm[l]?$/.test(
        url,
      ) ||
      !/^([SF]-1(\/A)?|424B4|13F-HR|SCHEDULE 13[DG])(\/A)?$/.test(form)
    )
      return [];
    return [
      {
        url,
        form,
        name: String(e.title)
          .replace(/^.*? - /, "")
          .split(" (0")[0]
          .slice(0, 130),
        date: e.updated?.slice(0, 10),
        at,
      },
    ];
  });
}
const wait = () => new Promise((r) => setTimeout(r, 270));
export const unique = (rows: Row[], key: string) =>
  Array.from(new Map(rows.map((x) => [x[key], x])).values());
export async function collect(old: Row, focus = "") {
  let at = new Date().toISOString(),
    state: Row = { ...old, health: { ...old.health }, at },
    deadline = Date.now() + 17500;
  async function attempt(key: string, fn: () => Promise<any>) {
    try {
      let result = await fn();
      if (!result?.length) throw Error("No matching records");
      state.health[key] = { at, count: result.length };
      return result;
    } catch (e: any) {
      state.health[key] = {
        ...state.health[key],
        error: /^HTTP \d{3}$|^No matching/.test(e.message)
          ? e.message
          : "Feed unavailable",
        attempt: at,
      };
      return [];
    }
  }
  state.feed = old.feed.map((x) => ({ ...x }));
  if (!focus) await updateIndustries(state.feed, request, deadline);
  let list = await attempt("SEC directory", async () => {
    let data = (await request(indexURL)).data.filter(
      (a) =>
        ["Nasdaq", "NYSE", "NYSE American"].includes(a[3]) &&
        /^[A-Z]{1,5}$/.test(a[2]),
    );
    return data.length > 500 ? data : [];
  });
  let rows = old.rows.slice();
  if (list.length) {
    const retained = rows.filter((c) =>
      list.some((a) => a[0] === c.cik && a[2] === c.t),
    );
    if (retained.length < rows.length * 0.85) {
      state.health["SEC directory"] = {
        ...old.health["SEC directory"],
        error: "Partial directory rejected",
      };
      return state;
    }
    rows = retained;
    let rotate = old.cursor || 0;
    let todo = [
      focus,
      ...rows
        .slice()
        .sort((a, b) => a.at.localeCompare(b.at))
        .slice(0, 3)
        .map((x) => x.t),
      ...list.slice(rotate, rotate + 3).map((a) => a[2]),
    ].filter(Boolean);
    state.cursor = (rotate + 3) % list.length;
    let fresh = await attempt("SEC financials", async () => {
      let res: Row[] = [];
      for (let t of new Set(todo)) {
        let entry = list.find((a) => a[2] === t);
        if (!entry || Date.now() > deadline - 4000) continue;
        let id = "CIK" + String(entry[0]).padStart(10) + ".json";
        try {
          await wait();
          let s = await request("https://data.sec.gov/submissions/" + id);
          await wait();
          let f = await request(
            "https://data.sec.gov/api/xbrl/companyfacts/" + id,
          );
          let c = normalize(entry, f, s, at);
          if (c) {
            let last = rows.find((x) => x.cik === c.cik);
            for (let e of c.events) {
              let prior = last?.events.find((x) => x.acc === e.acc);
              if (prior?.insider) e.insider = prior.insider;
            }
            let event = c.events.find((x) => x.form === "4");
            if (event && !event.insider && Date.now() < deadline - 5000) {
              let docs = s.filings.recent,
                filename = docs.primaryDocument[
                  docs.accessionNumber.indexOf(event.acc)
                ]
                  ?.split("/")
                  .pop();
              if (
                /^[a-zA-Z0-9._-]+[.]xml$/.test(filename) &&
                /^\d{10}-\d{2}-\d{6}$/.test(event.acc)
              ) {
                await wait();
                let url =
                  "https://www.sec.gov/Archives/edgar/data/" +
                  c.cik +
                  "/" +
                  event.acc.replaceAll("-", "") +
                  "/" +
                  filename;
                try {
                  event.insider = ownership(
                    await request(url, {}, true),
                    c.cik,
                    at,
                  );
                } catch (e: any) {
                  if (/403|429/.test(e.message)) throw e;
                }
              }
            }
            res.push(c);
          } else if (
            s.filings?.recent?.form?.some((x) =>
              ["25", "25-NSE", "15-12G"].includes(x),
            )
          )
            rows = rows.filter((x) => x.cik !== entry[0]);
        } catch (e: any) {
          if (/403|429/.test(e.message)) throw e;
        }
      }
      return res;
    });
    for (let c of fresh) {
      let i = rows.findIndex((x) => x.cik === c.cik);
      if (i < 0) {
        if (rows.length < 200) rows.push(c);
      } else if (rows[i].t === c.t) rows[i] = { ...c, quote: rows[i].quote };
    }
  }
  if (
    Date.now() < deadline &&
    !/403|429/.test(
      state.health["SEC directory"]?.error ||
        state.health["SEC financials"]?.error ||
        "",
    )
  ) {
    let form = [
      "S-1",
      "F-1",
      "424B4",
      "13F-HR",
      "SCHEDULE 13D",
      "SCHEDULE 13G",
    ][(old.round || 0) % 6];
    state.round = (old.round || 0) + 1;
    await wait();
    let news = await attempt("SEC " + form, async () =>
      feed(
        await request(
          "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=" +
            encodeURIComponent(form) +
            "&count=40&output=atom",
          {},
          true,
        ),
        at,
      ),
    );
    state.feed = unique([...news, ...state.feed], "url").slice(0, 500);
  }
  if (
    Date.now() < deadline &&
    (!old.health?.["Hacker News"]?.at ||
      Date.now() - Date.parse(old.health["Hacker News"].at) > 10800000)
  ) {
    let posts = await attempt("Hacker News", async () => {
      let base = "https://hacker-news.firebaseio.com/v0/",
        ids = await request(base + "topstories.json");
      return (
        await Promise.all(
          ids.slice(0, 18).map(async (id) => {
            if (!Number.isInteger(id)) return;
            let x = await request(base + "item/" + id + ".json").catch(
              () => null,
            );
            if (x?.title && x.by && x.time)
              return {
                title: String(x.title).slice(0, 200),
                author: x.by,
                date: new Date(x.time * 1000).toISOString(),
                url: "https://news.ycombinator.com/item?id=" + id,
                points: x.score,
                at,
              };
          }),
        )
      ).filter(Boolean);
    });
    state.posts = unique([...posts, ...(old.posts || [])], "url")
      .filter((x) => Date.parse(x.date) > Date.now() - 90 * 864e5)
      .slice(0, 1000);
  }
  if (process.env.MASSIVE_KEY && Date.now() < deadline) {
    let prices = await attempt("Massive", async () => {
      for (let i = 1; i <= 5; i++) {
        let day = new Date(Date.now() - 864e5 * i);
        if ([0, 6].includes(day.getUTCDay())) continue;
        let date = day.toISOString().slice(0, 10);
        let res = await request(
          "https://api.massive.com/v2/aggs/grouped/locale/us/market/stocks/" +
            date +
            "?adjusted=true",
          { Authorization: "Bearer " + process.env.MASSIVE_KEY },
        );
        if (res.results?.length)
          return res.results
            .filter(
              (x) =>
                x.c > 0 &&
                finite(x.c) &&
                finite(x.v) &&
                finite(x.t) &&
                new Date(x.t).toISOString().slice(0, 10) === date,
            )
            .map((x) => ({ date, t: x.T, close: x.c, volume: x.v, at }));
      }
    });
    rows = rows.map((c) => ({
      ...c,
      quote: prices.find((x) => x.t === c.t) || c.quote,
    }));
    if (prices.length)
      state.indices = prices.filter((x) => ["SPY", "QQQ"].includes(x.t));
  }
  if (rows.length && process.env.FINNHUB_KEY && Date.now() < deadline) {
    let c = rows[(old.round || 0) % rows.length],
      end = at.slice(0, 10),
      from = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    let results = await attempt("Finnhub", async () =>
      (
        await request(
          "https://finnhub.io/api/v1/company-news?symbol=" +
            c.t +
            "&from=" +
            from +
            "&to=" +
            end,
          { "X-Finnhub-Token": process.env.FINNHUB_KEY },
        )
      )
        .filter((x) => /^https:\/\//.test(x.url) && x.headline)
        .slice(0, 10)
        .map((x) => ({
          t: c.t,
          title: String(x.headline).slice(0, 200),
          url: x.url,
          date: new Date(x.datetime * 1000).toISOString(),
          at,
        })),
    );
    state.news = unique([...results, ...(old.news || [])], "title").slice(
      0,
      300,
    );
  }
  state.rows = rows;
  return state;
}
