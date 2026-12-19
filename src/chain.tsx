import React, { useState } from "react";
import { Link } from "./widgets";
const links = [
  [
    "MU",
    "Memory",
    "Micron announced HBM3E for NVIDIA H200 GPUs.",
    "2024-02-26",
    "https://investors.micron.com/news/press-release/2024/Micron-Commences-Volume-Production-of-Industry-Leading-HBM3E-Solution-to-Accelerate-the-Growth-of-AI-02-26-2024/default.aspx",
  ],
  [
    "VRT",
    "Power & cooling",
    "Vertiv and NVIDIA designed power and cooling infrastructure for GB200 NVL72.",
    "2024-10-15",
    "https://investors.vertiv.com/news/news-details/2024/Vertiv-Codevelops-with-NVIDIA-Complete-Power-and-Cooling-Blueprint-for-NVIDIA-GB200-NVL72-Platform/",
  ],
  [
    "DELL",
    "Storage & servers",
    "Dell announced PowerScale and ObjectScale integration with NVIDIA Dynamo.",
    "2025-11-17",
    "https://investors.delltechnologies.com/news-events/press-releases/detail/105/dell-technologies-advances-enterprise-ai-innovation-with-nvidia",
  ],
];
export function Chain({ go }) {
  let [i, I] = useState(0),
    [t, k, desc, date, url] = links[i];
  return (
    <section>
      <h2>AI infrastructure map</h2>
      <p>
        Selected historical relationships · Click a branch to inspect its
        evidence.
      </p>
      <div className="chain">
        <button onClick={() => go(9, "NVDA")}>NVDA · Compute ↗</button>
        <svg viewBox="0 0 300 32">
          <path
            d="M150 0V32 M50 32V15H250V32"
            stroke="var(--cyan)"
            fill="none"
          />
        </svg>
        <div>
          {links.map(([t, k], j) => (
            <button
              key={t}
              className={j === i ? "chosen" : ""}
              onClick={() => I(j)}
            >
              {t}
              <small>{k}</small>
            </button>
          ))}
        </div>
      </div>
      <p>{desc} Current contract value and market share are unknown.</p>
      <div className="spread">
        <Link url={url}>Issuer release · {date}</Link>
        <small>Checked 19 Dec 2026 · 10:34 Dublin</small>
        <button onClick={() => go(9, t)}>Research {t} ↗</button>
      </div>
    </section>
  );
}
