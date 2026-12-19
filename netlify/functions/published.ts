import { publication } from "../../server/public.ts";
import { unpack } from "../../server/store.ts";
export default async function published(req: Request) {
  if (req.method !== "GET") return new Response(null, { status: 405 });
  const latest = await unpack("latest").catch(() => null);
  return Response.json(publication(latest), {
    headers: {
      "Cache-Control": "public,max-age=120",
      "Netlify-CDN-Cache-Control":
        "public,s-maxage=1800,stale-while-revalidate=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
