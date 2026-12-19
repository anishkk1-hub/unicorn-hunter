import React, { useState } from "react";
import { finite, scenario, factors, type Row } from "./engine";
export const fmt = (n: any, style = "") =>
  !finite(n)
    ? "N/A"
    : (style === "$" ? "$" : "") +
      (style === "%" && n > 0 ? "+" : "") +
      n.toLocaleString("en-US", {
        notation: Math.abs(n) >= 10000 ? "compact" : "standard",
        maximumFractionDigits: 2,
      }) +
      (style === "$" ? "" : style);
export const pc = (n: any) => fmt(n, "%");
export const money = (n: any) => fmt(n, "$");
export const when = (v: any) =>
  v
    ? new Date(v).toLocaleString("en-IE", {
        timeZone: "Europe/Dublin",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "N/A";
export const color = (x) => (x > 0 ? "up" : x < 0 ? "down" : "");
export const source = (c, acc) =>
  "https://www.sec.gov/Archives/edgar/data/" +
  c.cik +
  "/" +
  acc.replaceAll("-", "") +
  "/" +
  acc +
  "-index.htm";
export function Link({ url, children }: any) {
  return (
    <a target="_blank" rel="noopener noreferrer" href={url}>
      {children} ↗
    </a>
  );
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
export function Logo({ t }) {
  return (
    <span
      className="logo"
      style={{ "--h": (t.charCodeAt(0) * 39 + t.length * 7) % 325 } as any}
    >
      {t.slice(0, 2)}
    </span>
  );
}
export function Line({ values, large = false }: any) {
  let [i, set] = useState<number | null>(null),
    v = values.filter((x) => finite(x.v)),
    a = v.map((x) => x.v);
  if (a.length < 2) return <small>Insufficient history</small>;
  let low = Math.min(...a),
    d = Math.max(...a) - low || 1,
    w = large ? 540 : 92,
    h = large ? 150 : 31,
    p = a.map((y, i) => [
      4 + (i * (w - 8)) / (a.length - 1),
      h - 4 - ((y - low) * (h - 8)) / d,
    ]),
    col = a.at(-1) >= a[0] ? "var(--green)" : "var(--red)";
  return (
    <div className={large ? "plot" : "mini"}>
      {large && (
        <div>
          {v[i ?? v.length - 1]?.label} ·{" "}
          <strong>{money(v[i ?? v.length - 1]?.v)}</strong>
        </div>
      )}
      <svg
        viewBox={"0 0 " + w + " " + h}
        role="img"
        aria-label="Historical series"
        onPointerLeave={() => set(null)}
        onPointerMove={(e) => {
          let b = e.currentTarget.getBoundingClientRect();
          set(
            Math.max(
              0,
              Math.min(
                v.length - 1,
                Math.round(((e.clientX - b.left) / b.width) * (v.length - 1)),
              ),
            ),
          );
        }}
      >
        {large &&
          [10, 50, 90, 130].map((y) => (
            <path key={y} d={"M0 " + y + "H540"} stroke="var(--line)" />
          ))}
        <polygon
          points={"4," + h + " " + p.join(" ") + " " + (w - 4) + "," + h}
          fill={col}
          opacity=".09"
        />
        <polyline
          points={p.join(" ")}
          stroke={col}
          strokeWidth={large ? 3 : 2}
          strokeLinejoin="round"
          fill="none"
        />
        {p.map(([x, y], j) => (
          <circle
            key={j}
            cx={x}
            cy={y}
            r={large ? (i === j ? 7 : 4) : 2}
            fill={col}
          >
            <title>
              {v[j].label} · {money(v[j].v)}
            </title>
          </circle>
        ))}
      </svg>
      {large && (
        <div className="spread">
          <small>{v[0].label}</small>
          <small>{v.at(-1).label}</small>
        </div>
      )}
    </div>
  );
}
export function measures(c: Row) {
  let a = c.y[0];
  return {
    "Annual revenue": money(a.sales),
    "FY sales YoY": pc(c.rev),
    "Quarter sales YoY": pc(c.qg),
    "Annual net income": money(a.profit),
    "Earnings YoY": pc(c.income),
    "Diluted EPS": money(a.eps),
    "Gross margin": pc(c.gross),
    "Operating margin": pc(c.op),
    "Net margin": pc(c.margin),
    "Margin Δ": fmt(c.improve, " pp"),
    "Cash from operations": money(a.cf),
    "Free cash flow": money(a.fcf),
    Cash: money(a.cash),
    "Liabilities / equity": fmt(c.lev, "×"),
    "ROE · end equity": pc(c.roe),
    "Shares outstanding": fmt(c.shares),
    "Diluted shares YoY": pc(c.dil),
    "R&D / sales": pc(c.rd),
    "Close · USD": money(c.price),
    "Daily volume": fmt(c.vol),
    "Est. market cap": money(c.cap),
    "P/E · FY": fmt(c.pe, "×"),
    "P/S · FY": fmt(c.ps, "×"),
    "P/B · FY": fmt(c.pb, "×"),
    Score: fmt(c.score),
    Confidence: fmt(c.confidence) + "/100",
    "Risk flags": c.risk,
  };
}
export function Calculator({ c }) {
  let [n, N] = useState(5),
    [amount, A] = useState(5000),
    [price, P] = useState(c.price || 0),
    [fx, F] = useState(1),
    [dc, D] = useState(8),
    [mode, M] = useState("Earnings"),
    [ass, S] = useState([
      [-20, 2, 8, 6],
      [1, 8, 12, 3],
      [12, 16, 22, 1],
      [25, 24, 32, 0],
    ]);
  let base = mode === "Earnings" ? c.y[0].sales : c.y[0].fcf;
  return (
    <section>
      <h2>Scenario lab</h2>
      <p>
        Hypothetical inputs only. Price and market cap in USD. FX is the future
        EUR value of one dollar divided by its value today.
      </p>
      <div className="controls">
        <select
          aria-label="Method"
          value={mode}
          onChange={(e) => M(e.target.value)}
        >
          <option>Earnings</option>
          <option>Free cash flow</option>
        </select>
        {[1, 3, 5, 10].map((v) => (
          <button
            key={v}
            className={v === n ? "chosen" : ""}
            onClick={() => N(v)}
          >
            {v}Y
          </button>
        ))}
        {[1000, 5000, 10000].map((v) => (
          <button key={v} onClick={() => A(v)}>
            €{v}
          </button>
        ))}
      </div>
      <div className="controls">
        {[
          ["Investment €", amount, A],
          ["Entry $", price, P],
          ["FX factor", fx, F],
          ["Discount %", dc, D],
        ].map(([k, v, set]: any) => (
          <label key={k}>
            {k}
            <input
              type="number"
              value={v || ""}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        ))}
      </div>
      {!(
        price > 0 &&
        c.shares > 0 &&
        base > 0 &&
        amount > 0 &&
        fx > 0 &&
        dc >= 0
      ) && (
        <Empty>
          Enter a positive price, FX factor and investment. Positive starting
          fundamentals and outstanding shares are required.
        </Empty>
      )}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Case",
                "Growth %",
                "Margin %",
                "Exit ×",
                "Dilution %",
                "Cap",
                "Price",
                "CAGR",
                "Total",
                "End €",
                "PV €",
                "Growth for 2× / 5× / 10×",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ass.map(([g, m, mul, d], i) => {
              let r =
                price > 0 &&
                amount > 0 &&
                c.shares > 0 &&
                base > 0 &&
                fx > 0 &&
                dc >= 0 &&
                g > -100 &&
                d > -100 &&
                mul > 0 &&
                (mode !== "Earnings" || (m > 0 && m <= 100))
                  ? scenario(
                      base,
                      c.shares,
                      price,
                      n,
                      g,
                      mode === "Earnings" ? m : 100,
                      mul,
                      d,
                      dc,
                      fx,
                      amount,
                    )
                  : null;
              return (
                <tr key={i}>
                  <td>{["Severe", "Bear", "Base", "Bull"][i]}</td>
                  {ass[i].map((v, j) => (
                    <td key={j}>
                      <input
                        aria-label={"Case " + i + " input " + j}
                        type="number"
                        disabled={mode !== "Earnings" && j === 1}
                        value={v}
                        onChange={(e) =>
                          S(
                            ass.map((row, a) =>
                              row.map((x, b) =>
                                a === i && b === j ? +e.target.value : x,
                              ),
                            ),
                          )
                        }
                      />
                    </td>
                  ))}
                  {r ? (
                    [
                      money(r.cap),
                      money(r.unit),
                      pc(r.cagr),
                      pc(r.change),
                      fmt(r.value),
                      fmt(r.pv),
                      r.required.map(pc).join(" / "),
                    ].map((v, i) => <td key={i}>{v}</td>)
                  ) : (
                    <td colSpan={7}>N/A</td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <small>
        Annual compounded growth and dilution. Exit cap = projected sales × net
        margin × P/E, or projected FCF × P/FCF. No distributions, fees or taxes.
      </small>
    </section>
  );
}
export const formula = [
  "Mean of growth, acceleration, margin movement and sector rank",
  "1.5 × winsorised peer sales growth + 50",
  "Peer ranks of R&D intensity and gross margin • proxy",
  "Needs comparable positions",
  "Margins, balance sheet and sector ranks",
  "Inverse sector ranks of annual multiples",
  "Needs corroborated issuer mentions",
  "Needs confirmed future events",
  "Needs adjusted price history",
  "Needs verified transaction classification",
];
export function Report({ c, weights }) {
  let [metric, set] = useState("sales");
  return (
    <>
      <div className="columns">
        <section>
          <h2>Research brief</h2>
          <p>
            {c.name} · {c.industry}. Fiscal sales changed {pc(c.rev)} through{" "}
            {c.y[0].end}. Latest comparable reported quarter{" "}
            {c.q[0]?.end || "N/A"} · {pc(c.qg)} year over year.
          </p>
          <h3>Why it surfaced</h3>
          <p>
            {factors
              .filter((_, i) => c.scores[i] >= 65 && weights[i] > 0)
              .join(" • ") || "No factor above 65"}
            . Peer growth proxy {pc(c.sectorGrowth)}.
          </p>
          <h3>What could break the thesis</h3>
          <p>
            {Object.keys(c.penalties).join(" • ") ||
              "No measured penalty triggered"}
            . Check whether sales growth survives weaker demand and whether
            margin gains translate into cash. Customer concentration, pricing
            power, and competitive barriers require filing review.
          </p>
          <small>Sector comparisons · {c.peers.join(", ") || "N/A"}</small>
        </section>
        <section>
          <h2>Annual statements</h2>
          <div className="controls">
            {Object.entries({
              sales: "Sales",
              profit: "Profit",
              fcf: "Free cash flow",
            }).map(([k, v]) => (
              <button
                key={k}
                className={metric === k ? "chosen" : ""}
                onClick={() => set(k)}
              >
                {v}
              </button>
            ))}
          </div>
          <Line
            large
            values={[...c.y]
              .reverse()
              .map((x) => ({ v: x[metric], label: x.end }))}
          />
        </section>
      </div>
      <section>
        <h2>Financial profile</h2>
        <p>
          USD · Fiscal year ended {c.y[0].end} unless specified. Shares as of{" "}
          {c.shareDate || "N/A"}.{" "}
          {c.quote
            ? "End of day " + c.quote.date
            : c.staleQuote
              ? "Stale quote withheld · " + c.staleQuote.date
              : "Market data unavailable"}
        </p>
        <div className="stats">
          {Object.entries(measures(c)).map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <p>
          N/A · EV, trailing and forward P/E, PEG, EV/EBITDA, debt/equity, ROIC,
          ownership, short interest, average volume, dividend yield, 52-week
          range, YTD, 1/3/5-year returns and next earnings.
        </p>
      </section>
      <section>
        <h2>Unicorn Potential Score · {fmt(c.score)}</h2>
        <p>
          Confidence {c.confidence}/100 · Evidence coverage only. Missing
          factors excluded from weighted mean. No success probability.
        </p>
        {factors.map((f, i) => (
          <div className="factor" key={f}>
            <div>
              {f} · {weights[i]}
              <small>{formula[i]}</small>
            </div>
            <div className="bar">
              <i style={{ width: (c.scores[i] || 0) + "%" }} />
            </div>
            <b>{fmt(c.scores[i])}</b>
          </div>
        ))}
        {Object.entries(c.penalties).map(([k, v]) => (
          <p className="down" key={k}>
            {k} −{String(v)}
          </p>
        ))}
      </section>
      <Calculator key={c.t} c={c} />
      <section>
        <h2>Evidence ledger</h2>
        <p>
          SEC EDGAR · retrieved {when(c.at)} Dublin ·{" "}
          <Link
            url={
              "https://data.sec.gov/api/xbrl/companyfacts/CIK" +
              String(c.cik).padStart(10, "0") +
              ".json"
            }
          >
            Company facts
          </Link>{" "}
          {c.shareRef && <Link url={source(c, c.shareRef)}>Shares</Link>}
        </p>
        {[...c.y, ...c.q].map((x) => (
          <details key={x.start + x.end}>
            <summary>
              {x.start} → {x.end}
            </summary>
            {Object.entries(x.refs).map(([k, [tag, date, acc]]: any) => (
              <p key={k}>
                {k} · {fmt(x[k])} · {tag}{" "}
                <Link url={source(c, acc)}>{date}</Link>
              </p>
            ))}
          </details>
        ))}
      </section>
    </>
  );
}
