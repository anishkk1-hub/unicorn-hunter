const feedURL =
  "https://raw.githubusercontent.com/anishkk1-hub/unicorn-hunter/research-data/research.json";
const key = "uh-public-v1";
function valid(data: any) {
  return (
    data?.guest === true &&
    data.prefs &&
    data.config &&
    Array.isArray(data.history) &&
    Number.isFinite(Date.parse(data.state?.rankedAt)) &&
    Array.isArray(data.state?.feed) &&
    Array.isArray(data.state.rows) &&
    data.state.rows.length &&
    data.state.rows.every(
      (row: any) =>
        row.t &&
        row.cik &&
        Array.isArray(row.y) &&
        Array.isArray(row.q) &&
        Array.isArray(row.events),
    )
  );
}
async function read(path: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(path, {
      credentials: "omit",
      signal: controller.signal,
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (!valid(data)) throw Error();
    return data;
  } finally {
    clearTimeout(timer);
  }
}
export async function publicResearch() {
  const options: any[] = [];
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (valid(data)) options.push({ ...data, source: "saved copy" });
  } catch {}
  const local =
    location.hostname.endsWith(".netlify.app") ||
    location.hostname === "localhost";
  await Promise.all(
    [
      [feedURL, "GitHub"],
      ...(local ? [["/.netlify/functions/published", "Netlify"]] : []),
    ].map(async ([url, source]) => {
      try {
        options.push({ ...(await read(url)), source });
      } catch {}
    }),
  );
  if (!options.length) {
    try {
      return { ...(await read("/snapshot.json")), source: "bundled copy" };
    } catch {
      throw Error("Research unavailable. Please try again later.");
    }
  }
  const time = (x: any) => Date.parse(x.state.rankedAt);
  const best = options.sort(
    (a, b) =>
      time(b) - time(a) ||
      Number(a.source === "saved copy") - Number(b.source === "saved copy") ||
      Number(b.source === "GitHub") - Number(a.source === "GitHub"),
  )[0];
  try {
    localStorage.setItem(key, JSON.stringify(best));
  } catch {}
  return best;
}
