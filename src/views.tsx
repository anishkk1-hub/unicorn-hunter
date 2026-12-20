import { Chain } from "./chain";
import React, { useState } from "react";
import {
  fmt,
  pc,
  money,
  when,
  color,
  source,
  Link,
  Empty,
  Logo,
  Line,
  measures,
  Report,
  formula,
} from "./widgets";
import { finite, factors, defaults, type Row } from "./engine";
import { social } from "./social";
export function Feed({ items }) {
  return items.length ? (
    <>
      {items.map((x, i) => (
        <div className="item" key={i}>
          <Link url={x.url}>{x.title || x.name}</Link>
          {/^(?:[SF]-1(?:\/A)?|424B4)$/.test(x.form) && (
            <div className="ipoIndustry">
              Industry ·{" "}
              {x.classification ? (
                <>
                  <strong>{x.classification.label}</strong>{" "}
                  <a
                    href={`https://www.sec.gov/search-filings/standard-industrial-classification-sic-code-list#:~:text=${encodeURIComponent(x.classification.code)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View this industry in the SEC code list"
                    aria-label={`SIC ${x.classification.code} in the SEC industry directory (opens in a new tab)`}
                  >
                    SIC {x.classification.code} ↗
                  </a>
                  <small>
                    SEC classification retrieved {when(x.classification.at)}
                  </small>
                </>
              ) : (
                "Unavailable"
              )}
            </div>
          )}
          <small>
            {x.form || x.t} · {x.date?.slice(0, 10)} · retrieved {when(x.at)}
          </small>
        </div>
      ))}
    </>
  ) : (
    <Empty>No verified records in this sample.</Empty>
  );
}
export function Screen({ rows, table, sector, run, busy, guest }) {
  let [f, F] = useState<Row>({ sector }),
    [t, T] = useState("");
  let dims = {
    country: "Business country",
    exchange: "Exchange",
    industry: "Industry",
    sector: "Sector",
    risk: "Risk",
    bucket: "Cap size",
    prof: "Profitable FY",
    reason: "Status",
    currency: "Currency",
  };
  let num = {
    price: "Min price $",
    cap: "Min cap $",
    rev: "Min growth %",
    pe: "Max FY P/E",
    vol: "Min daily volume",
    confidence: "Min evidence",
    margin: "Min margin %",
  };
  let data = rows.map((c) => ({
    ...c,
    currency: "USD",
    reason: c.reason || "Eligible",
    prof: finite(c.margin) ? (c.margin > 0 ? "Yes" : "No") : "Unknown",
    bucket: !c.cap
      ? "Unknown"
      : c.cap < 3e8
        ? "Micro"
        : c.cap < 2e9
          ? "Small"
          : c.cap < 1e10
            ? "Mid"
            : c.cap < 2e11
              ? "Large"
              : "Mega",
  }));
  let shown = data.filter(
    (c) =>
      Object.keys(dims).every((k) => !f[k] || f[k] === c[k]) &&
      Object.keys(num).every(
        (k) =>
          !f[k] ||
          (finite(c[k]) && (k === "pe" ? c[k] <= +f[k] : c[k] >= +f[k])),
      ),
  );
  return (
    <section>
      <h2>Screen {rows.length} companies</h2>
      {!guest && (
        <>
          <form
            className="controls"
            onSubmit={(e) => {
              e.preventDefault();
              run("refresh", { t });
            }}
          >
            <input
              aria-label="SEC ticker"
              value={t}
              onChange={(e) => T(e.target.value.toUpperCase())}
              placeholder="New US ticker"
              required
              pattern="[A-Z]{1,5}"
            />
            <button disabled={busy}>Request SEC update</button>
          </form>
          <p>
            Subject to the refresh limit. Unsupported issuers and issuers
            without usable annual facts are omitted.
          </p>
        </>
      )}
      <div className="controls">
        {Object.entries(dims).map(([k, v]) => (
          <label key={k}>
            {v}
            <select
              value={f[k] || ""}
              onChange={(e) => F({ ...f, [k]: e.target.value })}
            >
              <option value="">All</option>
              {Array.from(new Set<string>(data.map((x) => x[k])))
                .sort()
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
          </label>
        ))}
        {Object.entries(num).map(([k, v]) => (
          <label key={k}>
            {v}
            <input
              type="number"
              value={f[k] || ""}
              onChange={(e) => F({ ...f, [k]: e.target.value })}
            />
          </label>
        ))}
        <button onClick={() => F({})}>Reset</button>
      </div>
      <p>
        {shown.length} matches · Latest available annual filings. Dividend yield
        unavailable. Use scenario lab for horizon analysis.
      </p>
      {table(shown)}
    </section>
  );
}
export function Gems({ rows, table }) {
  let [i, I] = useState(0),
    [min, A] = useState(300),
    [max, B] = useState(10000),
    [g, G] = useState(20),
    [lev, L] = useState(2);
  let groups: [string, string, (c: any) => boolean][] = [
    [
      "Hidden gems",
      "Cap range, sales growth, rising net margin and FCF, positive equity with liabilities/equity below limit.",
      (c) =>
        c.cap >= min * 1e6 &&
        c.cap <= max * 1e6 &&
        c.rev > g &&
        c.improve > 0 &&
        c.fcfChange > 0 &&
        finite(c.lev) &&
        c.lev < lev,
    ],
    [
      "Small caps",
      "Estimated cap $300M–$2B and growth above threshold.",
      (c) => c.cap >= 3e8 && c.cap < 2e9 && c.rev > g,
    ],
    [
      "Turnarounds",
      "Prior annual loss, positive annual earnings now.",
      (c) => c.y[1]?.profit < 0 && c.y[0].profit > 0,
    ],
    [
      "Early technology",
      "Chips, software or hardware with R&D above 10% of sales and growth above threshold.",
      (c) =>
        ["Chips", "Software", "Hardware"].includes(c.sector) &&
        c.rd > 10 &&
        c.rev > g,
    ],
    [
      "Underfollowed suppliers",
      "Requires verified supplier relationships and analyst coverage. Neither is connected.",
      () => false,
    ],
    [
      "Profitable growth",
      "Positive net income and annual growth above threshold.",
      (c) => c.margin > 0 && c.rev > g,
    ],
    [
      "Near profitability",
      "Loss-making, improving margins above −10%. Speculative.",
      (c) => c.margin < 0 && c.margin > -10 && c.improve > 0,
    ],
  ];
  let group = groups[i];
  return (
    <section>
      <div className="controls">
        {groups.map(([k], j) => (
          <button
            key={j}
            className={j === i ? "chosen" : ""}
            onClick={() => I(j)}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="controls">
        {[
          ["Min $M", min, A],
          ["Max $M", max, B],
          ["Growth %", g, G],
          ["Liabilities / equity", lev, L],
        ].map(([k, v, set]: any) => (
          <label key={k}>
            {k}
            <input
              value={v}
              type="number"
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        ))}
      </div>
      <p>
        {group[1]} Cap-based screens require prices. Media and institutional
        filters are unavailable.
      </p>
      {table(
        rows
          .filter(
            (c) =>
              (!c.reason || (i === 6 && c.reason === "Speculative")) &&
              group[2](c),
          )
          .slice(0, 10),
      )}
    </section>
  );
}
export function Prefs({
  prefs,
  save,
  busy,
  personal = false,
  rows,
  go,
  run,
}: any) {
  let [p, P] = useState(prefs),
    [l, L] = useState(""),
    [value, V] = useState("");
  let update = (t, k, v) =>
    P({ ...p, watch: { ...p.watch, [t]: { ...p.watch[t], [k]: v } } });
  return (
    <>
      {personal ? (
        <>
          <section>
            <h2>Favourites & notes</h2>
            <p>
              Star companies to add them. Assign a list name, edit notes and
              save your changes.
            </p>
            <div className="controls">
              <select
                aria-label="Filter list"
                value={l}
                onChange={(e) => L(e.target.value)}
              >
                <option value="">All lists</option>
                {Array.from(
                  new Set<string>(
                    Object.values(p.watch)
                      .map((w: any) => w.list)
                      .filter(Boolean),
                  ),
                ).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <button onClick={() => go(8)}>Find stocks</button>
            </div>
          </section>
          {Object.entries(p.watch)
            .filter(([, w]: any) => !l || w.list === l)
            .map(([t, w]: any) => (
              <section key={t}>
                <div className="spread">
                  <button onClick={() => go(9, t)}>{t} ↗</button>
                  <button
                    onClick={() => {
                      let watch = { ...p.watch };
                      delete watch[t];
                      P({ ...p, watch });
                    }}
                  >
                    Remove
                  </button>
                </div>
                <div className="controls">
                  {Object.entries({
                    list: "List",
                    target: "Price below $",
                    valuation: "FY P/E below",
                    threshold: "Score at least",
                  }).map(([k, v]) => (
                    <label key={k}>
                      {v}
                      <input
                        type={k === "list" ? "text" : "number"}
                        value={w[k] ?? ""}
                        onChange={(e) =>
                          update(
                            t,
                            k,
                            k === "list"
                              ? e.target.value
                              : e.target.value === ""
                                ? undefined
                                : +e.target.value,
                          )
                        }
                      />
                    </label>
                  ))}
                </div>
                <textarea
                  aria-label="Research notes"
                  placeholder="Research notes"
                  maxLength={5000}
                  value={w.note || ""}
                  onChange={(e) => update(t, "note", e.target.value)}
                />
              </section>
            ))}
          <section>
            <h2>Next private unicorns</h2>
            <p>
              Personal watchlist only. Names here do not imply a filing or IPO.
            </p>
            <div className="controls">
              <input
                aria-label="Private company"
                value={value}
                onChange={(e) => V(e.target.value)}
                placeholder="Company name"
              />
              <button
                onClick={() => {
                  if (value.trim())
                    P({
                      ...p,
                      private: [...new Set([...p.private, value.trim()])],
                    });
                  V("");
                }}
              >
                Add
              </button>
              {p.private.map((k) => (
                <button
                  key={k}
                  onClick={() =>
                    P({ ...p, private: p.private.filter((x) => x !== k) })
                  }
                >
                  {k} ×
                </button>
              ))}
            </div>
          </section>
        </>
      ) : (
        <section>
          <h2>
            Factor weights · {p.weights.reduce((a, b) => a + b, 0)} points
          </h2>
          <p>
            Weights are normalised across available signals. Saving a different
            model creates a new ranking.
          </p>
          {factors.map((k, i) => (
            <label className="factor" key={k}>
              <span>
                {k}
                <small>{formula[i]}</small>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={p.weights[i]}
                onChange={(e) =>
                  P({
                    ...p,
                    weights: p.weights.map((v, j) =>
                      j === i ? +e.target.value : v,
                    ),
                  })
                }
              />
              {p.weights[i]}
            </label>
          ))}
          <div className="controls">
            <button onClick={() => P({ ...p, weights: defaults })}>
              Restore weights
            </button>
            <label>
              Monthly remote AI calls
              <input
                type="number"
                min="0"
                max="100"
                value={p.budget}
                onChange={(e) => P({ ...p, budget: +e.target.value })}
              />
            </label>
          </div>
          <p>
            Zero disables remote AI. Server cap also applies. No billing changes
            from this page.
          </p>
          <button onClick={() => run("logout")}>Lock workspace</button>
        </section>
      )}
      <button disabled={busy} className="primary" onClick={() => save(p)}>
        Save changes
      </button>
    </>
  );
}
export function Extra({
  guest,
  page,
  rows,
  go,
  sectors,
  state,
  prefs,
  config,
  events,
  ipos,
  brief,
  entries,
  diff,
  top,
  watch,
  flash,
  table,
}) {
  let [industryFilter, setIndustryFilter] = useState("");
  let [i, I] = useState(0),
    [period, D] = useState(7),
    [query, Q] = useState(""),
    [date, A] = useState(new Date().toISOString().slice(0, 10));
  if (page === 3 || page === 4) {
    let themes = [
      "AI inference",
      "AI agents",
      "Custom accelerators",
      "High bandwidth memory",
      "NAND flash",
      "Enterprise storage",
      "Data centres",
      "Optical interconnects",
      "Silicon photonics",
      "Advanced packaging",
      "Chip equipment",
      "Robotics",
      "Humanoids",
      "Autonomous vehicles",
      "Quantum computing",
      "Cybersecurity",
      "Nuclear energy",
      "Small modular reactors",
      "Electricity infrastructure",
      "Power semiconductors",
      "Liquid cooling",
      "Batteries",
      "Solid-state batteries",
      "Space technology",
      "Satellites",
      "Biotechnology",
      "Medical technology",
      "Drones",
      "Industrial automation",
      "Critical minerals",
      "Water technology",
      "Networking",
    ];
    let group = sectors[i];
    let terms = [
      ...new Set(
        [...state.posts, ...(state.news || [])].flatMap(
          (x) => String(x.title).match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) || [],
        ),
      ),
    ].slice(0, 10);
    return (
      <>
        {page === 3 && <Chain go={go} />}
        <section>
          <h2>Industry explorer</h2>
          <p>
            Choose an SEC industry group. Colour indicates mean annual sales
            growth. These are peers, with no inferred customer or supplier
            relationship.
          </p>
          <div className="tiles">
            {sectors.map((s, j) => (
              <button
                className={i === j ? "chosen" : ""}
                key={s.name}
                onClick={() => I(j)}
              >
                {s.name}
                <strong className={color(s.v)}>{pc(s.v)}</strong>
                {s.items.length} issuers
              </button>
            ))}
          </div>
          {group && table(group.items.slice(0, 10), true)}
        </section>
        <section>
          <h2>Theme monitor</h2>
          <p>
            Search sampled headlines and discussions. Name matches are research
            leads only.
          </p>
          <div className="controls">
            {themes.map((t) => (
              <button
                key={t}
                onClick={() => Q(t)}
                className={query === t ? "chosen" : ""}
              >
                {t}
              </button>
            ))}
          </div>
          <h3>New phrases from feeds</h3>
          <div className="controls">
            {terms.map((t) => (
              <button key={t} onClick={() => Q(t)}>
                {t}
              </button>
            ))}
          </div>
          <input
            aria-label="Topic search"
            placeholder="Search any theme"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          <Feed
            items={[...state.posts, ...(state.news || [])]
              .filter((x) =>
                x.title.toLowerCase().includes(query.toLowerCase()),
              )
              .slice(0, 12)}
          />
        </section>
      </>
    );
  }
  if (page === 5) {
    let posts = state.posts.filter(
        (x) =>
          x.title.toLowerCase().includes(query.toLowerCase()) &&
          Date.parse(x.date) > Date.now() - period * 864e5,
      ),
      stats = social(posts);
    return (
      <section>
        <h2>Hacker News · sampled headlines</h2>
        <div className="controls">
          <input
            aria-label="Topic"
            placeholder="Filter topic"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          {[1, 7, 30, 90].map((x) => (
            <button
              key={x}
              className={period === x ? "chosen" : ""}
              onClick={() => D(x)}
            >
              {x === 1 ? "24h" : x + "d"}
            </button>
          ))}
        </div>
        <p>
          Keyword counts only. Coverage starts at first collection. No
          cross-platform confirmation or evidence of manipulation from these
          counts alone.
        </p>
        {posts.length > 0 && (
          <div className="stats">
            {Object.entries(stats).map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        )}
        <Feed items={posts.slice(0, 40)} />
      </section>
    );
  }
  if (page === 6)
    return (
      <section>
        <h2>Ownership disclosures</h2>
        <p>
          Form 4 may include awards, exercises, planned trades or purchases.
          Check transaction codes and footnotes. Form 13F is a lagged quarterly
          position report, generally filed up to 45 days after quarter-end. No
          trade inference.
        </p>
        <div className="controls">
          {["Form 4", "13D / 13G", "13F managers"].map((v, j) => (
            <button
              key={v}
              className={i === j ? "chosen" : ""}
              onClick={() => I(j)}
            >
              {v}
            </button>
          ))}
          <input
            placeholder="Filter filer or ticker"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        </div>
        {!guest && i === 0 && (
          <>
            <h3>Decoded transactions · latest available sample</h3>
            <p>
              Code P can include a private purchase. A 10b5-1 flag applies to
              the filing. Read footnotes for each trade.
            </p>
            {events
              .filter(
                (x) =>
                  x.insider &&
                  x.name.toLowerCase().includes(query.toLowerCase()),
              )
              .map((x) => (
                <details key={x.acc + x.name}>
                  <summary>
                    {x.name} · {x.date} · {x.insider.owners} ·{" "}
                    {[...new Set(x.insider.details.map((d) => d.code))].join(
                      ", ",
                    )}{" "}
                    {x.insider.plan ? " · Plan flagged" : ""}
                  </summary>
                  <p>
                    <Link url={x.url}>Original Form 4</Link> · retrieved{" "}
                    {when(x.insider.at)} · Up to 40 transactions
                  </p>
                  {x.insider.details.map((d, j) => (
                    <p key={j}>
                      {d.date} · {d.code} / {d.label} · {d.security} ·{" "}
                      {fmt(d.amount)} units · reported unit price {fmt(d.price)}
                    </p>
                  ))}
                </details>
              ))}
            <h3>All sampled filings</h3>
          </>
        )}
        <Feed
          items={[...events, ...state.feed]
            .filter(
              (x) =>
                [/^4(\/A)?$/, /13[DG]/, /13F/][i].test(x.form) &&
                x.name.toLowerCase().includes(query.toLowerCase()),
            )
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 60)}
        />
      </section>
    );
  if (page === 7) {
    const filings: Row[] = state.feed
      .filter((x) =>
        i === 3
          ? x.form === "424B4"
          : /^[SF]-1/.test(x.form) &&
            (i === 0 ||
              (i === 1 &&
                x.date >= date &&
                Date.parse(x.date) < Date.parse(date) + 7 * 864e5) ||
              (i === 2 && x.date.startsWith(date.slice(0, 7)))),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    const labelOf = (f: Row): string =>
      f.classification?.label || "Unavailable";
    const labels = [...new Set(filings.map(labelOf))].sort();
    const selected = labels.includes(industryFilter) ? industryFilter : "";
    const filtered = filings.filter(
      (f) => !selected || labelOf(f) === selected,
    );
    return (
      <>
        <section>
          <h2>Registration calendar</h2>
          <p>
            Filing dates only. S-1 and F-1 can also cover resales. A
            registration or prospectus does not confirm an IPO or first trading
            day.
          </p>
          <div className="controls">
            {[
              "All filings",
              "7 days from date",
              "Calendar month",
              "Prospectuses",
              ...(guest ? [] : ["Private list"]),
            ].map((k, j) => (
              <button
                key={k}
                className={i === j ? "chosen" : ""}
                onClick={() => I(j)}
              >
                {k}
              </button>
            ))}
            {[1, 2].includes(i) && (
              <input
                aria-label="Start date"
                type="date"
                value={date}
                onChange={(e) => A(e.target.value)}
              />
            )}
          </div>
          {i === 4 ? (
            <>
              <button onClick={() => go(11)}>Edit private watchlist</button>
              {prefs.private.map((x) => (
                <p key={x}>{x}</p>
              ))}
            </>
          ) : (
            <>
              <div className="controls">
                <label>
                  Industry
                  <select
                    aria-label="IPO industry"
                    value={selected}
                    onChange={(e) => setIndustryFilter(e.target.value)}
                  >
                    <option value="">All industries</option>
                    {labels.map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <small>
                  {filtered.length} of {filings.length} filings · SEC issuer
                  classifications
                </small>
              </div>
              <Feed items={filtered} />{" "}
            </>
          )}
        </section>
        <Empty>
          Confirmed dates, price ranges, private valuations and IPO scores
          unavailable.
        </Empty>
      </>
    );
  }
  if (page === 14) {
    let messages = [
      ...events
        .filter(
          (x) =>
            x.insider?.details.some((d) => d.code === "P") &&
            Date.parse(x.date) > Date.now() - 7 * 864e5,
        )
        .map(
          (x) =>
            x.name +
            " · Purchase code P reported " +
            x.date +
            " · check footnotes",
        ),
      ...entries.map((c) => c.t + " entered the top 10"),
      ...rows.flatMap((c) => {
        let w = watch[c.t];
        let a: string[] = [];
        if (top.includes(c)) a.push(...Object.keys(c.penalties));
        if (Math.abs(diff(c) || 0) >= 5) a.push("Score change " + diff(c));
        if (w) {
          if (c.score != null && c.score >= w.threshold)
            a.push("Score threshold reached");
          if (c.price && c.price <= w.target) a.push("Price target reached");
          if (c.pe && c.pe <= w.valuation) a.push("Valuation target reached");
          if (c.qg < 0) a.push("Quarterly sales down YoY");
        }
        return a.map((x) => c.t + " · " + x);
      }),
    ];
    return (
      <>
        <section>
          <h2>07:00 Dublin briefing</h2>
          {brief ? (
            <>
              <p>
                {when(brief.at)} · {brief.top.join(" · ")}
              </p>
              <p>
                New {brief.entries?.join(", ") || "—"} / Exited{" "}
                {brief.exits?.join(", ") || "—"}
              </p>
              <Feed items={[...brief.filings, ...(brief.news || [])]} />
            </>
          ) : (
            <Empty>First report pending the scheduled Dublin run.</Empty>
          )}
        </section>
        <section>
          <h2>Signals to review</h2>
          {messages.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <button
            onClick={async () => {
              try {
                if ((await Notification.requestPermission()) === "granted") {
                  let sw = await navigator.serviceWorker.ready;
                  await sw.showNotification("Unicorn Hunter AI", {
                    body: messages.length + " signals to review",
                  });
                } else flash("Permission denied");
              } catch {
                flash("Browser notifications unavailable");
              }
            }}
          >
            Send current count to this device
          </button>
        </section>
        <section>
          <h2>Latest news</h2>
          <Feed items={state.news || []} />
        </section>
      </>
    );
  }
  return (
    <>
      <section>
        <h2>Provider health</h2>
        <p>
          Last collection attempt · {when(state.at)} Dublin. Counts refer to the
          last successful batch. Provider quotas are unknown unless reported.
          Older filings remain available.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Provider",
                  "Status",
                  "Success · Dublin",
                  "Records",
                  "Error",
                  "API cost",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from(
                new Set([
                  "SEC financials",
                  "SEC directory",
                  "SEC registrations",
                  "Hacker News",
                  "Massive",
                  "Finnhub",
                  "AI",
                  ...Object.keys(state.health),
                ]),
              ).map((k) => {
                let h = state.health[k];
                return (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>
                      {h?.error
                        ? "Degraded"
                        : h?.at
                          ? Date.now() - Date.parse(h.at) > 36 * 36e5
                            ? "Stale"
                            : "Retrieved"
                          : config[k] === false
                            ? "Disabled"
                            : "Pending"}
                    </td>
                    <td>{when(h?.at)}</td>
                    <td>{h?.count ?? "—"}</td>
                    <td>{h?.error || "—"}</td>
                    <td>
                      {k === "AI" || k === "Massive" || k === "Finnhub"
                        ? config[k]
                          ? "Plan dependent"
                          : "Off"
                        : "$0"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Coverage</h2>
        <p>
          US SEC operating issuers with comparable USD filings. Initial sample
          favours technology. Rolling directory scan capped at 200. Suspension,
          fraud, ticker changes and split coverage are incomplete. Verify
          listing status independently.
        </p>
        <p>
          Massive supplies optional end-of-day closes. Annual multiples use
          fiscal earnings and estimated market cap. Finnhub supplies optional
          company news. Hacker News samples top stories.
        </p>
        <p>
          International exchanges, licensed discussions, consensus estimates and
          verified supply-chain edges are offline.
        </p>
      </section>
    </>
  );
}
export function Analysis({
  rows,
  top,
  current,
  compare,
  hidden,
  config,
  prefs,
  api,
  go,
}) {
  let [q, Q] = useState("Why is this company ranked here?"),
    [t, T] = useState(current.t),
    [a, A] = useState(""),
    [busy, B] = useState(false);
  let c = rows.find((x) => x.t === t) || current,
    group = /compare/i.test(q)
      ? rows.filter((x) => compare.includes(x.t))
      : /overlook/i.test(q)
        ? hidden.slice(0, 1)
        : /number one|#1/i.test(q)
          ? top.slice(0, 1)
          : [c];
  return (
    <section>
      <h2>Research analyst</h2>
      <p>
        Local evidence templates · Choose a company and question. For
        comparisons, use Compare Stocks first.
      </p>
      <select
        aria-label="Company"
        value={t}
        onChange={(e) => {
          T(e.target.value);
          A("");
        }}
      >
        {rows.map((x) => (
          <option key={x.t}>{x.t}</option>
        ))}
      </select>
      <div className="controls">
        {[
          "Why this rank?",
          "Biggest risk",
          "What could drive 10x?",
          "Valuation",
          "Compare",
          "Most overlooked",
          "IPO evidence",
          "AI demand",
        ].map((k) => (
          <button
            key={k}
            onClick={() => {
              Q(k);
              A("");
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <textarea
        aria-label="Question"
        value={q}
        onChange={(e) => {
          Q(e.target.value);
          A("");
        }}
      />
      {/IPO/i.test(q) ? (
        <Empty>
          Prospectus financials have not been compared. Review original
          registration documents in IPO Radar.
        </Empty>
      ) : !group.length ? (
        <Empty>No qualifying selection.</Empty>
      ) : (
        group.map((x) => (
          <div className="item" key={x.t}>
            <h2>
              {x.t} · {fmt(x.score)} / 100
            </h2>
            <p>
              {/10x|tenfold/i.test(q)
                ? "A tenfold return over five years needs 58.49% compounded annually. Test margin, growth and dilution in Scenario lab."
                : /valuation/i.test(q)
                  ? "Annual P/E " +
                    fmt(x.pe) +
                    " · P/S " +
                    fmt(x.ps) +
                    ". Multiples alone cannot justify a price."
                  : /risk|contradict/i.test(q)
                    ? "Measured penalties · " +
                      (Object.keys(x.penalties).join(", ") ||
                        "None. Check market valuation and unmeasured risks.")
                    : /AI demand|competitor|last quarter/i.test(q)
                      ? "No verified attribution in the current data. Review disclosures."
                      : "Strongest available factors · " +
                        factors.filter((f, j) => x.scores[j] >= 65).join(", ")}
            </p>
            <p>
              FY sales change {pc(x.rev)} · net margin {pc(x.margin)} ·
              comparable quarter YoY {pc(x.qg)}. Evidence {x.confidence}/100.
            </p>
            <Link url={source(x, x.y[0].refs.sales[2])}>
              Sales filing {x.y[0].refs.sales[1]}
            </Link>{" "}
            <button className="link" onClick={() => go(9, x.t)}>
              Full evidence →
            </button>
          </div>
        ))
      )}
      {config.AI && prefs.budget > 0 && (
        <button
          disabled={busy}
          onClick={async () => {
            B(true);
            try {
              A(
                (
                  await api("ask", {
                    question: q,
                    tickers: group.map((x) => x.t),
                  })
                ).text,
              );
            } catch (e: any) {
              A(e.message);
            } finally {
              B(false);
            }
          }}
        >
          Request remote interpretation
        </button>
      )}
      {a && <p>Unverified interpretation · {a}</p>}
    </section>
  );
}
export function History({ history, api }) {
  let [b, B] = useState("SPY"),
    [res, R] = useState<Row[]>([]),
    [message, M] = useState("");

  return (
    <>
      <section>
        <h2>Forward tracking</h2>
        <p>
          Actual saved rankings · {history.length} recent snapshots. Each
          snapshot keeps its own membership. No simulated history.
        </p>
        <div className="controls">
          <select
            aria-label="Benchmark"
            value={b}
            onChange={(e) => {
              B(e.target.value);
              R([]);
            }}
          >
            <option>SPY</option>
            <option>QQQ</option>
          </select>
          <button
            onClick={async () => {
              M("Checking observations…");
              try {
                R((await api("performance", { benchmark: b })).results);
                M("");
              } catch {
                M("Cannot load history");
              }
            }}
          >
            Evaluate recorded closes
          </button>
        </div>
        <p>{message}</p>
        <p>
          Price-only observations · first appearance per SEC issuer. First
          benchmark close strictly after ranking. Incomplete cohorts are
          withheld, including suspicious price gaps. Distributions, corporate
          actions and delistings are not fully reconciled. Treat results as
          provisional.
        </p>
        {res.map((r) => (
          <details key={r.label}>
            <summary>
              {r.label} · {r.count} / {r.due} due ·{" "}
              {finite(r.mean) ? pc(r.mean) : "Insufficient history"}
            </summary>
            {finite(r.mean) && (
              <>
                <p>
                  Mean {pc(r.mean)} · Median {pc(r.median)} · {b} {pc(r.market)}{" "}
                  · Outperforming {pc(r.beat)} · Worst drawdown {pc(r.draw)} ·
                  Mean annualised volatility {pc(r.vol)} · Mean return / risk
                  (zero cash rate) {fmt(r.risk)}
                </p>
                <p>
                  Best {r.best} · Worst {r.worst} · Ending 2× / 5× / 10× rates{" "}
                  {r.multiples.map(pc).join(" / ")}
                </p>
                <p>
                  {[...r.sectors, ...r.scores]
                    .map(([k, v]) => k + " " + pc(v))
                    .join(" · ")}
                </p>
              </>
            )}
          </details>
        ))}
      </section>
      <section>
        <h2>Ranking archive</h2>
        {history.map((h, i) => (
          <details key={i} open={!i}>
            <summary>
              {when(h.at)} ·{" "}
              {h.top
                .slice(0, 3)
                .map((x) => x.t)
                .join(" / ")}
            </summary>
            <p>
              Model {h.model} · weights {h.weights.join(" / ")}
            </p>
            {h.top.map((x, j) => (
              <div key={x.t} className="spread item">
                <b>
                  {j + 1}. {x.t}
                </b>
                {x.sector} · {x.score} · {money(x.close)}
              </div>
            ))}
          </details>
        ))}
      </section>
    </>
  );
}
