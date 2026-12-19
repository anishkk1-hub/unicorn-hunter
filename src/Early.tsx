import React from "react";
import { finite } from "./engine";
import { money, fmt, pc, Empty } from "./widgets";
export function Early({
  list,
  limits,
  change,
  go,
  universe,
  expanded = false,
}) {
  return (
    <div className="early">
      <p>
        Smaller businesses showing faster sales growth or improving margins.
        Percentages show <b>revenue growth</b>, not stock returns. A company can
        still have a large market value.
      </p>
      <div className="controls">
        <label>
          Max annual sales
          <select
            value={limits.sales}
            onChange={(e) => change({ ...limits, sales: +e.target.value })}
          >
            {[0.5, 1, 2, 3, 5].map((x) => (
              <option key={x} value={x}>
                {money(x * 1e9)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Revenue growth below
          <select
            value={limits.growth}
            onChange={(e) => change({ ...limits, growth: +e.target.value })}
          >
            {[30, 50, 75, 100].map((x) => (
              <option key={x} value={x}>
                {x}%
              </option>
            ))}
          </select>
        </label>
        <label className="valuecheck">
          <input
            type="checkbox"
            checked={limits.value}
            onChange={(e) => change({ ...limits, value: e.target.checked })}
          />
          Below peer P/S only
        </label>
      </div>
      <div className="spread">
        <b>
          {list.length} of {universe} qualify
        </b>
        <small>Ranked by signal score / 100</small>
      </div>
      {!list.length && (
        <Empty>
          {limits.value
            ? "No verified discount in this sample. Comparing price to sales requires same-day prices, recent share counts and three sector peers. Public research excludes quotes."
            : "No businesses pass these criteria with sufficient current evidence. Try a higher sales or growth ceiling."}
        </Empty>
      )}
      {list.slice(0, expanded ? list.length : 10).map((c, i) => (
        <div className="signalrow" key={c.cik}>
          <button className="company" onClick={() => go(9, c.t)}>
            <small>{i + 1}</small>
            <span>
              <b>{c.t} ↗</b> {c.name}
              <small>
                {money(c.y[0].sales)} FY revenue · {pc(c.rev)} YoY
              </small>
            </span>
            <strong className="score">{c.signal}</strong>
          </button>
          <p>
            Quarterly revenue {pc(c.qg)} YoY ·{" "}
            {c.improve > 0
              ? "Net margin up " + fmt(c.improve) + " pp"
              : "Sales growth accelerated by " +
                fmt(c.acceleration) +
                " pp"}{" "}
            · FCF margin {pc(c.cashMargin)}
          </p>
          <small>
            {finite(c.discount)
              ? "P/S " + fmt(c.ps) + "× vs peer median " + fmt(c.median) + "×"
              : "Valuation unverified"}{" "}
            ·{" "}
            {finite(c.cap)
              ? "Est. cap " + money(c.cap)
              : "Market cap unavailable"}
          </small>
          <details>
            <summary>Why this score?</summary>
            <p>
              Fiscal year to {c.y[0].end} · Quarter to {c.q[0].end} · SEC data.
              Open the ticker for the original filings and the separate overall
              score.
            </p>
            {Object.entries(c.points).map(([k, v]) => (
              <div key={k} className="spread">
                <span>{k}</span>
                <b>{fmt(v)}</b>
              </div>
            ))}
            <p>
              Liabilities / equity {fmt(c.lev)}× · Diluted share change{" "}
              {pc(c.dil)} · FCF change {money(c.fcfChange)} · Sales acceleration{" "}
              {finite(c.acceleration) ? fmt(c.acceleration) + " pp" : "N/A"}
            </p>
          </details>
        </div>
      ))}
      <details>
        <summary>Screen rules and limitations</summary>
        <p>
          Start with eligible non-financial issuers with no measured penalty.
          Require annual sales from $100M through the chosen ceiling, positive
          annual growth, quarterly growth of at least 10% and both rates below
          the selected limit. The latest comparable quarter must end within 210
          days.
        </p>
        <p>
          Require positive free cash flow, liabilities / equity ≤2, diluted
          share growth ≤10% and net margin decline no worse than 5 percentage
          points. Growth must accelerate against the same quarter a year earlier
          or annual net margin must improve.
        </p>
        <p>
          Where observed, estimated market cap must be $300M–$10B. Missing
          prices leave valuation unknown. A lower price-to-sales ratio than
          peers alone cannot establish undervaluation. Prior stock returns and
          analyst coverage are unavailable.
        </p>
        <p>
          Smaller annual sales contribute up to 25 points, accelerating growth
          20, improving margins 15, cash flow margin 15, rising cash flow 10,
          low liabilities 10 and limited dilution 5. This screen is separate
          from the archived Top 10.
        </p>
      </details>
    </div>
  );
}
