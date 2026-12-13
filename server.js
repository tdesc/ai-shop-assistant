import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { request, agent, buildShop } from "./shop.js";
const shop = buildShop(agent);
const files = {
  "/": "index.html",
  "/app.js": "app.js",
  "/catalog.js": "catalog.js",
  "/style.css": "style.css",
};
export const server = createServer(async (req, res) => {
  function send(status, data, type = "application/json") {
    res.writeHead(status, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(typeof data === "string" ? data : JSON.stringify(data));
  }
  try {
    if (req.method === "GET" && Object.hasOwn(files, req.url)) {
      const name = files[req.url];
      return send(
        200,
        await readFile(new URL("./public/" + name, import.meta.url), "utf8"),
        name.endsWith("html")
          ? "text/html"
          : name.endsWith("css")
            ? "text/css"
            : "text/javascript",
      );
    }
    if (req.method === "GET" && req.url === "/mode")
      return send(200, { ai: !!agent });
    if (req.method !== "POST" || req.url !== "/ask")
      return send(404, { error: "Not found" });
    if (req.headers["content-type"] !== "application/json")
      return send(415, { error: "JSON required" });
    let raw = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      raw += part;
      if (raw.length > 4096) return send(413, { error: "Too long" });
    }
    let input;
    try {
      input = request.parse(JSON.parse(raw));
    } catch {
      return send(400, { error: "Invalid request" });
    }
    send(200, await shop(input));
  } catch {
    send(503, { error: "Assistant unavailable" });
  }
});
if (import.meta.main)
  server.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
    console.log("http://127.0.0.1:" + server.address().port),
  );
