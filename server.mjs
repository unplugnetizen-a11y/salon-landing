#!/usr/bin/env node
/**
 * Kleiner statischer Webserver ohne externe Abhängigkeiten für salon-landing.
 * Liefert ausschließlich Dateien aus `public/` aus (wie salon-bot/scripts/web-server.mjs).
 * Bindet standardmäßig auf 127.0.0.1:4178; Tailscale Funnel proxied Port 10000 hierhin.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const PUBLIC_ROOT = path.join(ROOT, "public");

export const MIME = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
});

export function securityHeaders() {
  return {
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  };
}

export function resolveFile(requestUrl, root = PUBLIC_ROOT) {
  const rawTarget = String(requestUrl || "/");
  const rawPath = rawTarget.split("?")[0].split("#")[0];

  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }

  // Sowohl rohe als auch decodierte Segmente auf Traversal/Dotfiles prüfen.
  for (const candidate of [rawPath, decoded]) {
    const segments = candidate.split("/");
    if (segments.some((seg) => seg === ".." || seg.startsWith(".") && seg !== "")) {
      return null;
    }
    if (candidate.includes("\0") || candidate.includes("\\")) return null;
  }

  let pathname = decoded;
  if (pathname.endsWith("/")) pathname += "index.html";

  const ext = path.extname(pathname).toLowerCase();
  if (!MIME[ext]) return null;

  const resolved = path.resolve(root, "." + pathname);
  if (!resolved.startsWith(root + path.sep)) return null;

  try {
    const stat = fs.statSync(resolved);
    return stat.isFile() ? resolved : null;
  } catch {
    return null;
  }
}

export function createServer({ root = PUBLIC_ROOT } = {}) {
  return http.createServer((req, res) => {
    const headers = securityHeaders();
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
      res.end("Method Not Allowed");
      return;
    }

    if (req.url === "/healthz") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(req.method === "HEAD" ? undefined : JSON.stringify({ ok: true, service: "salon-landing" }));
      return;
    }

    const file = resolveFile(req.url || "/", root);
    if (!file) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(file).toLowerCase();
    const body = fs.readFileSync(file);
    res.writeHead(200, {
      "Content-Type": MIME[ext],
      "Content-Length": body.length,
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=300",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || 4178);
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`salon-landing läuft auf http://${host}:${port}`);
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
