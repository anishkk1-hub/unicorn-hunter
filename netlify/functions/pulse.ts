import { briefing, refresh } from "../../server/store.ts";
export default async function () {
  await briefing(new Date());
  await refresh();
}
export const config = { schedule: "0 * * * *" };
