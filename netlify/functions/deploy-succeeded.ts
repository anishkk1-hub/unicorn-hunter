import { start, unpack } from "../../server/store.ts";
import { rank } from "../../src/engine.ts";
// Netlify deployment event. The handler never returns private records.
export default async function () {
  if (process.env.CONTEXT && process.env.CONTEXT !== "production") return;
  const state = await start();
  const first = (await unpack("history"))?.[0];
  if (!first) throw Error("Missing initial ranking");
  const archive = await unpack(first.key);
  const recomputed = rank(archive.rows, archive.weights, Date.parse(archive.at))
    .filter((x) => !x.reason)
    .slice(0, 10);
  if (
    !state.rankedAt ||
    !first.top.length ||
    first.top.some(
      (x, i) =>
        recomputed[i]?.cik !== x.cik || recomputed[i]?.score !== x.score,
    )
  )
    throw Error("Snapshot verification failed");
  console.info(
    "Research archive verified",
    state.rows.length,
    first.top.length,
  );
}
