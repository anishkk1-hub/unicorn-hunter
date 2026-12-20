import { classifications } from "./classifications.ts";
import type { Row } from "../src/engine.ts";

export function issuer(f: Row) {
  if (!/^(?:[SF]-1(?:\/A)?|424B4)$/.test(f.form)) return;
  const id =
    /^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/(\d{1,10})\/\d+\/[\d-]+-index\.html?$/.exec(
      f.url,
    )?.[1];
  if (id && +id) return String(+id);
}
export function lookup(id: string) {
  return (
    "https://data.sec.gov/submissions/CIK" + id.padStart(10, "0") + ".json"
  );
}
export function industry(f: Row) {
  const id = issuer(f);
  if (!id) return;
  const [code, label, at] = classifications[id] || [];
  const x =
    f.classification?.id === id ? f.classification : { code, label, at };
  if (
    /^\d{4}$/.test(x.code) &&
    +x.code > 0 &&
    typeof x.label === "string" &&
    x.label.trim() &&
    x.label.length <= 180 &&
    Number.isFinite(Date.parse(x.at))
  ) {
    return {
      id,
      code: x.code,
      label: x.label.trim(),
      at: x.at,
      url: lookup(id),
    };
  }
}

// Rotate a small batch through the scheduled refresh, independent of page views.
export async function updateIndustries(
  feed: Row[],
  read: (url: string) => Promise<any>,
  deadline: number,
) {
  const now = Date.now();
  const groups = new Map<string, Row[]>();
  for (const f of feed) {
    const id = issuer(f);
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(f);
  }
  const pending: string[] = [];
  for (const [id, items] of groups) {
    const known = items
      .map(industry)
      .filter(Boolean)
      .sort((a, b) => Date.parse(b!.at) - Date.parse(a!.at))[0];
    if (known) for (const item of items) item.classification = known;
    if (
      (!known || now - Date.parse(known.at) > 30 * 864e5) &&
      items.every((x) => !x.sicAttempt || now - x.sicAttempt >= 864e5)
    )
      pending.push(id);
  }
  await Promise.all(
    pending.slice(0, 3).map(async (id, i) => {
      await new Promise((r) => setTimeout(r, 300 * (i + 1)));
      if (Date.now() > deadline - 4300) return;
      const items = groups.get(id)!;
      for (const item of items) item.sicAttempt = now;
      try {
        const data = await read(lookup(id));
        if (String(Number(data.cik)) !== id) return;
        const value = industry({
          ...items[0],
          classification: {
            id,
            code: data.sic,
            label: data.sicDescription,
            at: new Date().toISOString(),
          },
        });
        if (value) for (const item of items) item.classification = value;
      } catch {
        /* Keep the last SEC classification on failure. */
      }
    }),
  );
}
