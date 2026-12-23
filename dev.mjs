import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

const env = await readFile(join(root, ".env"), "utf8").catch(() => "");
for (const line of env.split("\n")) {
  const m = line.match(/^(\w+)=(.+)$/);
  if (m) process.env[m[1]] = m[2];
}

const MIME = {
  ".html": "text/html", ".css": "text/css", ".js": "application/javascript",
  ".mjs": "application/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".png": "image/png", ".jpg": "image/jpeg",
};

const fn = await import("./netlify/functions/rsvp.mjs");
const guestsFn = await import("./netlify/functions/guests.mjs");
const lookupFn = await import("./netlify/functions/lookup.mjs");

createServer(async (req, res) => {
  if (req.method === "GET" && req.url.startsWith("/api/lookup")) {
    try {
      const request = new Request("http://localhost" + req.url);
      const response = await lookupFn.default(request);
      res.writeHead(response.status, { "content-type": "application/json" });
      res.end(await response.text());
    } catch (e) {
      console.error(e);
      res.writeHead(500);
      res.end("Server error");
    }
    return;
  }

  if (req.method === "GET" && req.url.startsWith("/api/guests")) {
    try {
      const request = new Request("http://localhost/api/guests");
      const response = await guestsFn.default(request);
      res.writeHead(response.status, { "content-type": "application/json" });
      res.end(await response.text());
    } catch (e) {
      console.error(e);
      res.writeHead(500);
      res.end("Server error");
    }
    return;
  }

  if (req.method === "POST" && req.url === "/api/rsvp") {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const request = new Request("http://localhost/api/rsvp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: Buffer.concat(chunks),
    });
    try {
      const response = await fn.default(request);
      res.writeHead(response.status, { "content-type": "application/json" });
      res.end(await response.text());
    } catch (e) {
      console.error(e);
      res.writeHead(500);
      res.end("Server error");
    }
    return;
  }

  const raw = req.url.split("?")[0];
  const path = raw === "/" ? "/index.html" : raw;
  try {
    const data = await readFile(join(root, "public", path));
    res.writeHead(200, { "content-type": MIME[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(8888, () => console.log("Local dev server: http://localhost:8888"));
