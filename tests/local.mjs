import published from "../netlify/functions/published.ts";
import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createServer } from "node:https";
import handler from "../netlify/functions/research.ts";
export async function setup() {
  let blobs = new BlobsServer({
    directory: mkdtempSync(tmpdir() + "/hunter-"),
    token: "local",
  });
  let { port } = await blobs.start(),
    address = "http://localhost:" + port;
  setEnvironmentContext({
    edgeURL: address,
    uncachedEdgeURL: address,
    siteID: "local",
    token: "local",
  });
  process.env.OWNER_HASH = createHash("sha256")
    .update("local-test")
    .digest("hex");
  return blobs;
}
if (process.argv[1].endsWith("local.mjs")) {
  await setup();
  createServer(
    {
      key: readFileSync(process.env.TEST_KEY),
      cert: readFileSync(process.env.TEST_CERT),
    },
    async (req, res) => {
      let path = req.url.split("?")[0];
      if (path === "/.netlify/functions/published") {
        let r = await published(new Request("https://localhost" + path));
        res.setHeader("content-type", "application/json");
        return res.end(await r.text());
      }
      if (path === "/.netlify/functions/research") {
        let body = "";
        for await (let c of req) body += c;
        let response = await handler(
          new Request("https://" + req.headers.host + path, {
            method: req.method,
            headers: req.headers,
            body,
          }),
          { ip: "localhost" },
        );
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
      } else {
        if (path === "/") path = "/index.html";
        if (!/^\/[a-zA-Z0-9._/-]+$/.test(path) || path.includes(".."))
          return res.end();
        try {
          res.setHeader(
            "content-type",
            {
              js: "text/javascript",
              html: "text/html",
              css: "text/css",
              svg: "image/svg+xml",
              png: "image/png",
              woff2: "font/woff2",
            }[path.split(".").at(-1)] || "application/json",
          );
          res.end(readFileSync("dist" + path));
        } catch {
          res.writeHead(404);
          res.end();
        }
      }
    },
  ).listen(4173, "127.0.0.1");
}
