import type { Row } from "./engine.ts";
export function social(items: Row[]) {
  let seen = new Set(),
    dupes = 0,
    promo = 0,
    positive = 0,
    negative = 0,
    technical = 0;
  for (let x of items) {
    let s = x.title.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (seen.has(s)) {
      dupes++;
      continue;
    }
    seen.add(s);
    if (/moon|100x|buy now|price target|guaranteed|🚀/i.test(x.title)) promo++;
    if (
      /benchmark|architecture|latency|compiler|kernel|inference/i.test(x.title)
    )
      technical++;
    if (/growth|record|launch|wins|gains|breakthrough/i.test(x.title))
      positive++;
    else if (/falls|loss|breach|fraud|layoff|fails|cuts/i.test(x.title))
      negative++;
  }
  return {
    stories: seen.size,
    contributors: new Set(items.map((x) => x.author)).size,
    positive,
    negative,
    neutral: seen.size - positive - negative,
    technical,
    promo,
    dupes,
  };
}
