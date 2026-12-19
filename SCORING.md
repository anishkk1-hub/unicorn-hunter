# Unicorn Potential Score · model 1

This cross-sectional screen is uncalibrated. A score of 85 does not mean an 85% probability. It compares current observations from the covered sample. Results depend on which peers have data and on the chosen weights.

## Inputs and operations

All rates below are percentage points. Growth is 100 × (current − prior) / prior when prior is positive. Undefined values are left missing. A change from a loss to profit is captured separately by the turnaround screen. Margins divide gross profit, operating income, net earnings or free cash flow by revenue. FCF subtracts purchases of property, plant and equipment from cash from operations. Sales acceleration is the change in comparable quarter YoY rates when available, otherwise the change in annual rates. Earnings acceleration uses annual YoY rates. Share change uses weighted average diluted shares, distinct from latest outstanding shares.

L(x,k) = clamp(50 + kx, 0, 100), with default k = 1. R(x) = 100 × (number below + 0.5 × number tied) / number of peers with the value. Peers have a different CIK, matching SIC-derived sector and year-end age below 550 days. R needs three valid peers. Means omit missing inputs. An empty mean is unavailable.

| Factor | Default weight | Calculation |
|---|---:|---|
| Revenue and earnings | 18 | Mean of L(annual sales growth), L(quarterly YoY sales growth), L(sales acceleration,1.5), L(earnings acceleration,0.4), L(annual earnings growth,0.5), L(net margin change,3), R(annual sales growth) |
| Industry | 15 | L(mean peer annual growth clipped individually to [−50,100],1.5) with three valid peers. Dashboard sector pulse instead shows the raw cohort mean. Neither is a market-size forecast. |
| Competitive advantage proxy | 12 | Mean of R(R&D/sales) and R(gross margin), excluded for finance. No claim about patents or durable barriers. |
| Institutional accumulation | 10 | Unavailable until comparable positions are verified |
| Strength | 10 | Mean of L(net margin,1.5), L(FCF margin,2), clamp(100 − 25 × liabilities/equity), and R(operating margin). Chips use R(gross margin) for the last term and life sciences R(FCF margin). Finance uses only R(earnings/end equity). |
| Relative valuation | 10 | Mean of 100 − R(annual P/E) and 100 − R(annual P/S). Finance substitutes P/B for P/S. Cap estimates use the latest outstanding share count × close. Different share classes and splits can distort this estimate. Nonpositive earnings never produce a P/E. |
| News and discussion | 8 | Unavailable. Title keywords are descriptive only. |
| Catalysts | 7 | Unavailable. Past filings do not establish future events. |
| Price and volume momentum | 5 | Unavailable. The optional market adapter captures end-of-day observations. |
| Insider activity | 5 | Unavailable for score purposes. A purchase code can cover privately negotiated purchases. |

Potential = clamp(sum(weight × available component) / sum(available weights) − total penalties, 0, 100), rounded to one decimal. Zero effective weight gives no score. Missing terms are omitted. Only 55 of 100 default weight points can contribute in the no-price launch sample. The four available factors can therefore yield a high score with low confidence.

- Deduct 10 for non-finance liabilities/equity above 3 or nonpositive equity, 8 for two consecutive years of negative FCF, and 8 for diluted share growth above 10%.
- Deduct 7 for negative annual sales growth or quarterly growth below −10%, 6 for annual P/E over 80 or P/S over 25, and 12 for an observed daily volume below 100,000. Single-day volume is a rough warning.
- High risk means two or more penalties, a net loss or a low-volume warning. A single remaining penalty means Elevated. Standard means no measured trigger. It does not imply safety.
- Evidence = round(10 × number of available factors × (0.50 + 0.05 × number of measured inputs)). The ten inputs are annual and quarterly sales growth, earnings growth, sales acceleration, margin change, net margin, liabilities/equity, FCF margin, share growth and gross margin. A coverage indicator cannot measure research correctness.
- Eligibility requires a fiscal endpoint within 550 days, positive known prior sales, measurable growth and net margin, five measured inputs, evidence at least 24, a score and no High classification. Ties use ticker order. Issuer status, valuation, regulation, governance, manipulation and other unobserved risks can still be material.

## Scenarios and performance

Terminal equity value = starting annual revenue × (1+growth)^years × net margin × P/E, or positive starting FCF × (1+growth)^years × P/FCF. Terminal unit price divides by current outstanding shares × (1+dilution)^years. Growth and dilution here are decimal fractions. The return factor is terminal price / input entry price × future-to-current EUR per USD ratio. CAGR is factor^(1/years) − 1. Discounted value divides terminal wealth by (1+discount)^years. For a target multiple K, solve growth = (K × price × shares / (base × margin × multiple × FX))^(1/years) × (1+dilution) − 1. FCF mode uses margin 1. User inputs are hypothetical and independent of rankings.

Forward tracking starts with the first saved top-ten observation for each CIK. It uses the first recorded benchmark close after the UTC ranking day within seven days, then the first matched observation on or after the horizon within six more days. Horizons are one week and 1, 3, 6, 12, 36 and 60 calendar months, clamped to month end. All comparisons are against SPY or QQQ as ETF proxies. No retrospective selections. When a due issuer lacks a complete observed path, a gap exceeds seven days, or a single observed price move exceeds 40% in absolute value, the whole cohort is withheld. This conservative guard cannot correct unrecorded actions. Missing or delisted issuers are not silently dropped.

Mean and median are equally weighted by unique issuer. Outperformance compares each return with the matched proxy over that issuer's dates. Multiple rates use ending prices only. Drawdown uses the worst observed close versus running peak. Volatility uses the population standard deviation of observed simple returns times √252. The displayed risk ratio annualises mean return divided by standard deviation assuming zero cash rate. It is not a validated Sharpe estimate. No dividend, fee, tax, FX or full corporate-action reconciliation is included in tracking. Sparse observations can distort every metric. No historical return has been imputed.
