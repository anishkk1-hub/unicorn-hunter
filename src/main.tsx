import { discovery, standardLimits } from "./discovery";
import { Early } from "./Early";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Trophy,
  Diamond,
  Orbit,
  Cpu,
  Radio,
  Landmark,
  Rocket,
  SlidersHorizontal,
  BookOpen,
  Columns3,
  Star,
  Sparkles,
  ChartNoAxesCombined,
  Bell,
  Database,
  Settings,
  Search,
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Menu,
  LockKeyhole,
  LogOut,
  Sun,
  Moon,
  PanelLeft,
  ShieldCheck,
  Plus,
  X,
  Activity,
  ScanLine,
  Target,
} from "lucide-react";
import { rank, defaults, factors, finite, type Row } from "./engine";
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
} from "./widgets";
import { Extra, Feed, Prefs, Screen, Gems, Analysis, History } from "./views";
import "./style.css";
const labels = [
  "Dashboard",
  "Top 10 Hunters",
  "Hidden Gems",
  "Next Market Leaders",
  "Technology Radar",
  "Social Radar",
  "Smart Money",
  "IPO Radar",
  "Financial Screener",
  "Company Research",
  "Compare Stocks",
  "Watchlist",
  "AI Analyst",
  "Performance Tracker",
  "Alerts",
  "Data Sources",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Trophy,
  Diamond,
  Orbit,
  Cpu,
  Radio,
  Landmark,
  Rocket,
  SlidersHorizontal,
  BookOpen,
  Columns3,
  Star,
  Sparkles,
  ChartNoAxesCombined,
  Bell,
  Database,
  Settings,
];
const day = (v) =>
  new Date(v).toLocaleDateString("sv-SE", { timeZone: "Europe/Dublin" });
const ownerRoute = new URLSearchParams(location.search).has("owner");
function enterOwner() {
  location.assign("/?owner=1");
}
async function api(action = "load", params = {}) {
  let r = await fetch("/.netlify/functions/research", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  let j = await r
    .json()
    .catch(() => ({ error: "Cannot reach the research service." }));
  if (!r.ok)
    throw Object.assign(Error(j.error || "Please try later."), {
      status: r.status,
    });
  return j;
}
function Brand() {
  return (
    <div className="brand">
      <img src="/mark.svg" alt="" />
      <span>
        UNICORN
        <br />
        HUNTER <em>AI</em>
      </span>
    </div>
  );
}
function Login({ login, error, busy }) {
  return (
    <div className="gate">
      <div className="portal">
        <div className="visual">
          <Brand />
          <div className="radar">
            <img src="/mark.svg" alt="" />
            {[0, 1, 2, 3].map((i) => (
              <i key={i} />
            ))}
          </div>
          <div>
            <small>PERSONAL RESEARCH TERMINAL</small>
            <h1>
              Discover tomorrow’s
              <br />
              market leaders, <em>today.</em>
            </h1>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            login(new FormData(e.currentTarget).get("key"));
          }}
        >
          <LockKeyhole size={28} />
          <h1>Owner sign in</h1>
          <p>Unlock your private research desk.</p>
          <label>
            Access key
            <input
              name="key"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Enter your owner key"
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Verifying…" : "Open terminal"}
            <ArrowRight size={17} />
          </button>
          {error && (
            <p role="alert" className="down">
              {error}
            </p>
          )}
          <small>
            <ShieldCheck size={16} /> <a href="/">Return to public research</a>
          </small>
        </form>
      </div>
    </div>
  );
}
function App() {
  const [early, setEarly] = useState(true),
    [limits, change] = useState(standardLimits);

  const [bundle, B] = useState<any>(),
    [busy, W] = useState(true),
    [error, E] = useState(""),
    [page, G] = useState(0),
    [ticker, T] = useState(""),
    [q, Q] = useState(""),
    [mobile, M] = useState(false),
    [fold, F] = useState(false),
    [light, L] = useState(localStorage.mode === "light"),
    [time, H] = useState(new Date()),
    [compare, C] = useState<string[]>([]),
    [sort, O] = useState(""),
    [asc, U] = useState(false),
    [notice, N] = useState(""),
    [sector, Sec] = useState("");
  function flash(x) {
    N(x);
    setTimeout(() => N(""), 4200);
  }
  async function run(action = "load", params: any = {}) {
    W(true);
    E("");
    try {
      let r =
        action === "load" && !ownerRoute
          ? await fetch("/.netlify/functions/published", {
              credentials: "omit",
            })
              .then(async (response) => {
                if (!response.ok)
                  throw Error("Research is temporarily unavailable");
                return response.json();
              })
              .catch(() => fetch("/snapshot.json").then((res) => res.json()))
          : await api(action, params);
      if (action === "login" || action === "save") r = await api();
      if (action === "logout") {
        B(null);
        T("");
        C([]);
        Q("");
        G(0);
        return;
      }
      C((v) => v.filter((t) => r.state.rows.some((c) => c.t === t)));
      B(r);
      if (action === "refresh")
        flash("Refresh finished. Check source health for gaps.");
      if (action === "save") flash("Saved to private workspace");
    } catch (e: any) {
      if (e.status === 401) B(null);
      if (action !== "load" || e.status !== 401) E(e.message);
    } finally {
      W(false);
    }
  }
  useEffect(() => {
    run();
    let t = setInterval(() => H(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    document.documentElement.className = light ? "light" : "";
    localStorage.mode = light ? "light" : "dark";
  }, [light]);
  if (!bundle && !busy && !ownerRoute)
    return (
      <div className="loading">
        <Brand />
        <p>Public research unavailable</p>
        <button onClick={() => run()}>Retry</button>
        <a href="/?owner=1">Owner sign in</a>
      </div>
    );
  if (!bundle)
    return busy ? (
      <div className="loading">
        <Brand />
        <div />
      </div>
    ) : (
      <Login busy={busy} login={(key) => run("login", { key })} error={error} />
    );
  let { state, prefs, history, brief, config, guest } = bundle,
    watch = prefs.watch;
  let rows = rank(
      state.rows,
      state.weights || prefs.weights,
      Date.parse(state.rankedAt) || Date.now(),
    ),
    top = rows.filter((c) => !c.reason).slice(0, 10),
    current = rows.find((c) => c.t === ticker) || top[0] || rows[0];
  let prev = history.find((x) => day(x.at) < day(state.rankedAt || Date.now()));
  let diff = (c) => {
    let old = prev?.top.find((x) => x.cik === c.cik);
    return old ? Math.round((c.score - old.score) * 10) / 10 : null;
  };
  let entries = prev ? top.filter((x) => diff(x) == null) : [],
    moves = top
      .filter((x) => (diff(x) ?? 0) > 0)
      .sort((a, b) => diff(b)! - diff(a)!);
  let sectors = Array.from(new Set(rows.map((x) => x.sector)))
    .map((k) => ({
      name: k,
      items: rows.filter((x) => x.sector === k && finite(x.rev)),
    }))
    .filter((x) => x.items.length >= 3)
    .map((x) => ({
      ...x,
      v: x.items.reduce((s, c) => s + c.rev, 0) / x.items.length,
    }))
    .sort((a, b) => b.v - a.v);
  function go(i, t = "", filter = "") {
    if (guest && i === 14) i = 1;
    if (guest && [5, 11, 13, 16].includes(i)) {
      enterOwner();
      return;
    }
    if (t) T(t);
    Sec(filter);
    G(i);
    M(false);
    Q("");
    O("");
    E("");
    window.scrollTo(0, 0);
  }
  let save = (changes) => run("save", { data: { ...prefs, ...changes } });
  function star(t) {
    if (guest) {
      enterOwner();
      return;
    }
    let copy = { ...watch };
    if (copy[t]) delete copy[t];
    else copy[t] = {};
    save({ watch: copy });
  }
  function toggle(t) {
    if (compare.includes(t)) C(compare.filter((x) => x !== t));
    else if (compare.length < 5) C([...compare, t]);
    else flash("Compare up to five stocks.");
  }
  function table(items: Row[], compact = false) {
    if (!items.length)
      return (
        <Empty>
          No matching companies. Missing data fails active filters. Try
          broadening the criteria.
        </Empty>
      );
    let sorted = sort
      ? [...items].sort((a, b) =>
          a[sort] == null
            ? 1
            : b[sort] == null
              ? -1
              : (asc ? 1 : -1) *
                String(a[sort]).localeCompare(String(b[sort]), "en", {
                  numeric: true,
                }),
        )
      : items;
    if (sort && sort !== "t")
      sorted.sort((a, b) =>
        a[sort] == null
          ? 1
          : b[sort] == null
            ? -1
            : (asc ? 1 : -1) * (a[sort] - b[sort]),
      );
    return (
      <div className="scroll">
        <table className="stocks">
          <thead>
            <tr>
              <th>#</th>
              {[
                ["t", "Company"],
                ["score", "Score"],
                ["rev", "FY sales YoY"],
                ["", "Revenue"],
                ["confidence", "Evidence"],
                ...(compact
                  ? []
                  : [
                      ["price", "Close"],
                      ["cap", "Est. cap"],
                      ["pe", "FY P/E"],
                      ["margin", "Margin"],
                      ["", "Risk"],
                      ["", "Compare"],
                    ]),
                ["", ""],
              ].map(([k, v], i) => (
                <th key={i}>
                  {k ? (
                    <button
                      onClick={() => {
                        U(k === sort ? !asc : false);
                        O(k);
                      }}
                    >
                      {v}
                      {sort === k ? (asc ? " ↑" : " ↓") : ""}
                    </button>
                  ) : (
                    v
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr key={c.cik}>
                <td>{items.indexOf(c) + 1}</td>
                <td>
                  <button className="company" onClick={() => go(9, c.t)}>
                    <Logo t={c.t} />
                    <span>
                      <b>{c.t}</b>
                      <small>{c.name}</small>
                    </span>
                  </button>
                </td>
                <td>
                  <strong className="score">{fmt(c.score)}</strong>
                  {diff(c) != null && (
                    <small className={color(diff(c))}>{fmt(diff(c))}</small>
                  )}
                </td>
                <td className={color(c.rev)}>{pc(c.rev)}</td>
                <td>
                  <Line
                    values={[...c.y]
                      .reverse()
                      .map((x) => ({ v: x.sales, label: x.end }))}
                  />
                </td>
                <td>
                  <span className="meter">
                    <i style={{ width: c.confidence + "%" }} />
                  </span>
                  {c.confidence}
                </td>
                {!compact && (
                  <>
                    <td>{money(c.price)}</td>
                    <td>{money(c.cap)}</td>
                    <td>{fmt(c.pe)}</td>
                    <td>{pc(c.margin)}</td>
                    <td>{c.risk}</td>
                    <td>
                      <input
                        aria-label={"Compare " + c.t}
                        type="checkbox"
                        checked={compare.includes(c.t)}
                        onChange={() => toggle(c.t)}
                      />
                    </td>
                  </>
                )}
                <td>
                  <button
                    className="plain"
                    aria-label={"Watch " + c.t}
                    disabled={busy}
                    onClick={() => star(c.t)}
                  >
                    <Star
                      size={16}
                      color={watch[c.t] ? "var(--gold)" : undefined}
                      fill={watch[c.t] ? "var(--gold)" : "none"}
                    />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  let results = rows
    .filter((c) => (c.t + " " + c.name).toLowerCase().includes(q.toLowerCase()))
    .sort(
      (a, b) =>
        +b.t.startsWith(q.toUpperCase()) - +a.t.startsWith(q.toUpperCase()),
    )
    .slice(0, 7);
  let ipos = state.feed.filter((x) => /^[SF]-1/.test(x.form)),
    events = rows
      .flatMap((c) =>
        c.events.map((x) => ({
          ...x,
          name: c.t,
          url: source(c, x.acc),
          at: c.at,
        })),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  let hidden = rows.filter(
    (c) =>
      !c.reason &&
      c.cap >= 3e8 &&
      c.cap <= 1e10 &&
      c.rev > 20 &&
      c.improve > 0 &&
      c.fcfChange > 0 &&
      finite(c.lev) &&
      c.lev < 2,
  );
  let risks = top.filter((c) => Object.keys(c.penalties).length);
  let props = {
    guest,
    go,
    rows,
    top,
    table,
    prefs,
    save,
    config,
    state,
    history,
    brief,
    watch,
    busy,
    api,
    current,
    compare,
    toggle,
    ipos,
    events,
    sectors,
    prev,
    entries,
    diff,
    hidden,
    flash,
    run,
  };
  const nav = (i) => {
    let Icon = icons[i];
    return (
      <button
        key={i}
        title={labels[i]}
        onClick={() => go(i)}
        className={page === i ? "active" : ""}
      >
        <Icon size={17} />
        <span>{labels[i]}</span>
      </button>
    );
  };
  const prospects = discovery(rows, limits, +time);
  const hero = early ? prospects[0] : top[0];
  const modes = (
    <div className="modepick">
      <button aria-pressed={early} onClick={() => setEarly(true)}>
        Early Signals
      </button>
      <button aria-pressed={!early} onClick={() => setEarly(false)}>
        Overall Top 10
      </button>
    </div>
  );
  const discoveryProps = {
    list: prospects,
    limits,
    change,
    go,
    universe: rows.length,
  };

  return (
    <div
      className={"shell " + (fold ? "fold " : "") + (mobile ? "opened" : "")}
    >
      {mobile && (
        <button
          aria-label="Close menu"
          className="shade"
          onClick={() => M(false)}
        />
      )}
      <aside>
        <Brand />
        <nav>
          {labels.map((v, i) => (
            <React.Fragment key={v}>
              {[0, 4, 8, 13].includes(i) && (
                <small>
                  {
                    {
                      0: "Overview",
                      4: "Intelligence",
                      8: "Workspace",
                      13: "Monitor",
                    }[i]
                  }
                </small>
              )}
              {guest && [5, 11, 13, 14, 16].includes(i) ? null : nav(i)}
            </React.Fragment>
          ))}
        </nav>
        <button onClick={() => (guest ? enterOwner() : run("logout"))}>
          <LogOut size={16} />
          <span>{guest ? "Owner sign in" : "Lock workspace"}</span>
        </button>
      </aside>
      <main>
        <header>
          <button
            aria-label="Toggle sidebar"
            className="plain desktop"
            onClick={() => F(!fold)}
          >
            <PanelLeft size={18} />
          </button>
          <img
            className="mobile"
            src="/mark.svg"
            width="32"
            alt="Unicorn Hunter AI"
          />
          <div className="search">
            <Search size={17} />
            <input
              aria-label="Search"
              placeholder="Search company or ticker"
              value={q}
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") Q("");
                if (e.key === "Enter" && results.length) go(9, results[0].t);
              }}
            />
            {q && (
              <div>
                {results.map((c) => (
                  <button key={c.t} onClick={() => go(9, c.t)}>
                    <b>{c.t}</b> {c.name}
                  </button>
                ))}
                {!results.length && <p>Outside the current research sample.</p>}
              </div>
            )}
          </div>
          <div className="spacer" />
          <small className="clock">{when(time)} · Dublin</small>
          <button
            aria-label="Theme"
            className="plain"
            onClick={() => L(!light)}
          >
            {light ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {guest ? (
            <button aria-label="Owner sign in" onClick={enterOwner}>
              <LockKeyhole size={15} />
              Owner
            </button>
          ) : (
            <>
              <button
                aria-label="Alerts"
                className="plain"
                onClick={() => go(14)}
              >
                <Bell size={18} />
              </button>
              <span className="avatar">AK</span>
            </>
          )}
        </header>
        <article>
          <div className="spread title">
            <div>
              <h1>{page === 0 ? "Research dashboard" : labels[page]}</h1>
              <small>
                {page === 0
                  ? "Discover tomorrow’s market leaders, today."
                  : rows.length + " issuers · US listings · USD"}{" "}
                <span className="mobile">{when(time)} Dublin</span>
              </small>
            </div>
            <button
              className="primary"
              aria-label={guest ? "Reload public research" : "Refresh research"}
              disabled={busy}
              onClick={() => run(guest ? "load" : "refresh")}
            >
              <RefreshCw size={16} className={busy ? "spin" : ""} />
              <span>
                {busy ? "Working…" : guest ? "Reload" : "Refresh research"}
              </span>
            </button>
          </div>
          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}
          {notice && <div className="toast">{notice}</div>}
          <div className="status">
            <i />{" "}
            {guest
              ? "Public SEC research · latest retrieval"
              : "Historical filings · ranked"}{" "}
            {when(state.rankedAt)} · {rows.length} issuers{" "}
            {+time - Date.parse(state.rankedAt) > 36 * 36e5 && (
              <b className="down">STALE</b>
            )}
            <button onClick={() => go(15)}>
              Source health <ChevronRight size={13} />
            </button>
          </div>
          {page === 0 && (
            <>
              {hero && (
                <div className="cards">
                  <button className="lead" onClick={() => go(9, hero.t)}>
                    <small>
                      <Trophy />
                      {early ? "Leading signal" : "Highest ranked"}
                    </small>
                    <strong>
                      {hero.t} <em>{early ? hero.signal : hero.score}</em>
                    </strong>
                    <span>FY revenue {pc(hero.rev)}</span>
                  </button>
                  <button onClick={() => go(3)}>
                    <small>
                      <Orbit />
                      Sector growth
                    </small>
                    <strong>{sectors[0]?.name || "N/A"}</strong>
                    <span>{pc(sectors[0]?.v)} · mean FY sales</span>
                  </button>
                  <button onClick={() => go(7)}>
                    <small>
                      <Rocket />
                      IPO radar
                    </small>
                    <strong>{ipos.length} filings</strong>
                    <span>Registrations & amendments</span>
                  </button>
                  <button onClick={() => go(14)}>
                    <small>
                      <Activity />
                      Risk monitor
                    </small>
                    <strong>{risks.length} flagged</strong>
                    <span>Overall top 10 with penalties</span>
                  </button>
                </div>
              )}
              <div className="grid">
                <section className="ranking">
                  <div className="spread">
                    <h2>
                      {early ? "Early discovery" : "Overall ranking"}{" "}
                      <span className="tag">Hunters</span>
                    </h2>
                    <button className="link" onClick={() => go(1)}>
                      View all <ArrowRight size={15} />
                    </button>
                  </div>
                  {modes}
                  {early ? (
                    <Early {...discoveryProps} />
                  ) : (
                    <>
                      {top.length < 10 && (
                        <p>
                          Only {top.length} companies pass the evidence, age and
                          risk rules. Missing signals and speculative issuers
                          are excluded.
                        </p>
                      )}
                      {table(top, true)}
                      <p>
                        FY sales YoY measures annual revenue growth, not stock
                        returns. Evidence measures coverage. Revenue sparklines
                        show available fiscal years.
                      </p>
                    </>
                  )}
                </section>
                <div>
                  <section>
                    <div className="spread">
                      <h2>Sector pulse</h2>
                      <button
                        aria-label="Explore sectors"
                        className="plain"
                        onClick={() => go(3)}
                      >
                        <ArrowUpRight size={18} />
                      </button>
                    </div>
                    <p>Average annual revenue growth</p>
                    {sectors.slice(0, 5).map((s) => (
                      <button
                        className="sector"
                        key={s.name}
                        onClick={() => go(8, "", s.name)}
                      >
                        <span className="spread">
                          {s.name}
                          <b className={color(s.v)}>{pc(s.v)}</b>
                        </span>
                        <div className="bar">
                          <i
                            style={{
                              width:
                                Math.min(
                                  100,
                                  (Math.abs(s.v) /
                                    Math.max(1, Math.abs(sectors[0].v))) *
                                    100,
                                ) + "%",
                            }}
                          />
                        </div>
                      </button>
                    ))}
                  </section>
                  <section>
                    <h2>
                      {guest
                        ? "How to read the scores"
                        : "Overall ranking since yesterday"}
                    </h2>
                    <p>
                      {prev
                        ? "Highest entry · " +
                          (entries[0]?.t || "None") +
                          " · Biggest gain · " +
                          (moves[0]?.t || "None")
                        : guest
                          ? "The public rankings use SEC filings and default weights. Market prices are excluded. Open a company to inspect its evidence."
                          : "Waiting for a prior Dublin-day snapshot."}
                    </p>
                    <button className="link" onClick={() => go(13)}>
                      {guest
                        ? "Owner performance tracker"
                        : "Performance tracker"}{" "}
                      <ArrowRight size={14} />
                    </button>
                  </section>
                  <section>
                    <h2>IPO spotlight</h2>
                    <Feed items={ipos.slice(0, 2)} />
                    <button className="link" onClick={() => go(7)}>
                      Registration filings →
                    </button>
                  </section>
                </div>
              </div>
              <div className="columns">
                <section>
                  <h2>Latest disclosures</h2>
                  <Feed
                    items={events.filter((x) => x.form === "8-K").slice(0, 4)}
                  />
                </section>
                <section>
                  <h2>Research signals</h2>
                  {[
                    [
                      2,
                      "Hidden gem",
                      hidden[0]?.t || "Needs qualifying market data",
                    ],
                    [
                      6,
                      "Smart money",
                      events.filter((x) => x.form === "4").length +
                        " sampled Form 4 records",
                    ],
                    [
                      5,
                      "Market sentiment",
                      guest
                        ? "Owner access required for discussions"
                        : "Unconfirmed · see discussion sample",
                    ],
                    [
                      14,
                      "Risk flags",
                      risks.map((c) => c.t).join(", ") || "None measured",
                    ],
                  ].map(([i, k, v]: any) => (
                    <button className="item" key={i} onClick={() => go(i)}>
                      {k}
                      <small>{v}</small>
                    </button>
                  ))}
                </section>
              </div>
            </>
          )}
          {page === 1 && (
            <>
              <section>
                {modes}
                {early ? (
                  <Early {...discoveryProps} expanded />
                ) : (
                  <>
                    <h2>Highest qualifying scores</h2>
                    <p>
                      Requires comparable annual sales, net margin, at least
                      five supporting metrics, coverage ≥24 and no high-risk
                      classification. Click a ticker for evidence.
                    </p>
                    {table(top)}
                  </>
                )}
              </section>
              <section>
                <h2 className="down">Speculative · high risk</h2>
                <p>
                  Losses, low daily volume or multiple penalties. Liquidity is
                  unverified without prices.
                </p>
                {table(
                  rows.filter((x) => x.reason === "Speculative").slice(0, 10),
                )}
              </section>
            </>
          )}
          {page === 2 && <Gems {...props} />}
          {[3, 4, 5, 6, 7, 14, 15].includes(page) && (
            <Extra {...props} page={page} key={page} />
          )}
          {page === 8 && <Screen {...props} sector={sector} key={sector} />}
          {page === 9 && current && (
            <>
              <section className="spread">
                <div>
                  <h2>
                    {current.t} · {current.name}
                  </h2>
                  <p>
                    {current.exchange} / {current.country} / {current.sector} ·{" "}
                    {current.reason || "Eligible"}
                  </p>
                </div>
                <div className="controls">
                  <button onClick={() => star(current.t)} disabled={busy}>
                    {guest
                      ? "Sign in to watch"
                      : watch[current.t]
                        ? "Unwatch"
                        : "Watch"}
                  </button>
                  <button onClick={() => toggle(current.t)}>
                    {compare.includes(current.t)
                      ? "Remove comparison"
                      : "Compare +"}
                  </button>
                  <button onClick={() => go(12)}>Ask analyst</button>
                </div>
              </section>
              <Report c={current} weights={state.weights || prefs.weights} />
              <section>
                <h2>Filing timeline</h2>
                <Feed
                  items={events
                    .filter((x) => x.name === current.t)
                    .slice(0, 10)}
                />
              </section>
            </>
          )}
          {page === 10 && (
            <section>
              <h2>Compare up to five issuers</h2>
              <div className="controls">
                <select
                  aria-label="Add comparison"
                  value=""
                  onChange={(e) => toggle(e.target.value)}
                >
                  <option disabled value="">
                    Add ticker
                  </option>
                  {rows
                    .filter((x) => !compare.includes(x.t))
                    .map((x) => (
                      <option key={x.t}>{x.t}</option>
                    ))}
                </select>
                {compare.map((t) => (
                  <button key={t} onClick={() => toggle(t)}>
                    {t} ×
                  </button>
                ))}
              </div>
              {compare.length ? (
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Measure</th>
                        {compare.map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(measures(current)).map((k) => (
                        <tr key={k}>
                          <td>{k}</td>
                          {compare.map((t) => (
                            <td key={t}>
                              {
                                (
                                  measures(
                                    rows.find((c) => c.t === t) || current,
                                  ) as any
                                )[k]
                              }
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>Select a ticker above or use the screener.</Empty>
              )}
            </section>
          )}
          {page === 11 && (
            <Prefs {...props} key={JSON.stringify(watch)} personal />
          )}
          {page === 12 && <Analysis {...props} />}
          {page === 13 && <History {...props} />}
          {page === 16 && <Prefs {...props} key={JSON.stringify(prefs)} />}
          <footer>
            Research only · Incomplete market coverage · Scores are relative
            indicators, not forecasts.
          </footer>
        </article>
      </main>
      <div className="bottom">
        {[0, 1, 7, guest ? 8 : 11, 17].map((x, i) => {
          let Icon = icons[x] || Menu;
          return (
            <button
              className={page === x ? "active" : ""}
              key={x}
              onClick={() => (x === 17 ? M(true) : go(x))}
            >
              <Icon size={19} />
              {
                [
                  "Home",
                  "Discover",
                  "IPOs",
                  guest ? "Screen" : "Watchlist",
                  "More",
                ][i]
              }
            </button>
          );
        })}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
