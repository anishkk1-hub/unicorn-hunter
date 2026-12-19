import { finite, type Row } from "../src/engine.ts";
export const indexURL =
  "https://www.sec.gov/files/company_tickers_exchange.json";
export function sector(code: number) {
  if (code === 3674) return "Chips";
  if (code >= 6000 && code < 6800) return "Finance";
  if (code >= 2830 && code < 2840) return "Life sciences";
  if (code >= 7370 && code < 7380) return "Software";
  if (code >= 3840 && code < 3860) return "Medical equipment";
  if (code >= 3500 && code < 3700) return "Hardware";
  if (code >= 4900 && code < 5000) return "Utilities";
  if (code >= 2000 && code < 4000) return "Manufacturing";
  return "Other SIC " + Math.floor(code / 100);
}
export function normalize(entry: any[], raw: Row, s: Row, at: string) {
  let [cik, name, t, exchange] = entry;
  if (
    +raw.cik !== cik ||
    +s.cik !== cik ||
    !s.tickers?.includes(t) ||
    !["Nasdaq", "NYSE", "NYSE American"].includes(exchange) ||
    s.entityType !== "operating"
  )
    return;
  let us = raw.facts?.["us-gaap"];
  if (!us) return;
  let get = (key: string, unit = "USD", src = us) =>
    key
      .split("|")
      .flatMap((k) =>
        (src?.[k]?.units?.[unit] || [])
          .filter(
            (x) =>
              finite(x.val) &&
              /^10-[KQ](\/A)?$/.test(x.form) &&
              x.filed <= at.slice(0, 10) &&
              x.end <= x.filed &&
              /^\d{10}-\d\d-\d{6}$/.test(x.accn),
          )
          .map((x) => ({ ...x, k })),
      )
      .sort((a, b) => b.filed.localeCompare(a.filed));
  let sales = get(
    "RevenueFromContractWithCustomerExcludingAssessedTax|Revenues|SalesRevenueNet",
  );
  let tags = {
    profit: get("NetIncomeLoss|ProfitLoss"),
    operating: get("OperatingIncomeLoss"),
    gross: get("GrossProfit"),
    rd: get("ResearchAndDevelopmentExpense"),
    cf: get("NetCashProvidedByUsedInOperatingActivities"),
    capex: get("PaymentsToAcquirePropertyPlantAndEquipment"),
    eps: get("EarningsPerShareDiluted", "USD/shares"),
    shares: get("WeightedAverageNumberOfDilutedSharesOutstanding", "shares"),
    cash: get("CashAndCashEquivalentsAtCarryingValue"),
    equity: get("StockholdersEquity"),
    liabilities: get("Liabilities"),
  };
  function periods(year: boolean) {
    let data = sales
      .filter(
        (x) =>
          Math.abs(
            (Date.parse(x.end) - Date.parse(x.start)) / 864e5 -
              (year ? 365 : 91),
          ) < 16 &&
          x.val > 0 &&
          (!year || x.form.startsWith("10-K")),
      )
      .sort((a, b) => b.end.localeCompare(a.end));
    if (!data.length) return [];
    let out: Row[] = [];
    for (let i = 0; i < 5; i++) {
      let sale = data.find(
        (x) =>
          Math.abs(
            (Date.parse(data[0].end) - Date.parse(x.end)) / 864e5 - i * 365,
          ) < 20,
      );
      if (!sale) break;
      let rec: Row = {
        end: sale.end,
        start: sale.start,
        sales: sale.val,
        refs: { sales: [sale.k, sale.filed, sale.accn] },
      };
      for (let [k, ar] of Object.entries(tags)) {
        let z = ar.find(
          (x) => x.end === sale.end && (x.start === sale.start || !x.start),
        );
        if (z) {
          rec[k] = z.val;
          rec.refs[k] = [z.k, z.filed, z.accn];
        }
      }
      if (finite(rec.cf) && finite(rec.capex)) rec.fcf = rec.cf - rec.capex;
      out.push(rec);
    }
    return out;
  }
  let y = periods(true),
    q = periods(false);
  if (!y.length) return;
  let share = get(
    "EntityCommonStockSharesOutstanding",
    "shares",
    raw.facts.dei,
  ).sort((a, b) => b.end.localeCompare(a.end))[0];
  let filings = s.filings.recent,
    events = filings.form
      .flatMap((form, i) =>
        /^(4|8-K|SC 13[DG]|SCHEDULE 13[DG]|10-Q|10-K|13F-HR)(\/A)?$/.test(form)
          ? [
              {
                form,
                date: filings.filingDate[i],
                acc: filings.accessionNumber[i],
              },
            ]
          : [],
      )
      .slice(0, 25);
  if (
    filings.form.some(
      (x, i) =>
        ["25", "25-NSE", "15-12G"].includes(x) &&
        filings.filingDate[i] >= y[0].end,
    )
  )
    return;
  return {
    cik,
    name,
    t,
    exchange,
    industry: s.sicDescription,
    sector: sector(+s.sic),
    country:
      " AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC ".includes(
        " " + s.addresses?.business?.stateOrCountry + " ",
      )
        ? "US"
        : s.addresses?.business?.country || "Unknown",
    y,
    q,
    shares: share?.val,
    shareDate: share?.end,
    shareRef: share?.accn,
    at,
    events,
  };
}
