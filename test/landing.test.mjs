import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, resolveFile, PUBLIC_ROOT } from "../server.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function rawGet(base, rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(base + rawPath, { method: "GET" }, (res) => {
      res.resume();
      res.on("end", () => resolve(res.statusCode));
    });
    req.on("error", reject);
    req.end();
  });
}

test("Landingpage liefert 200, korrekte Typen und Security-Header", async () => {
  const server = createServer();
  const base = await listen(server);
  try {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /text\/html/);
    assert.match(res.headers.get("content-security-policy"), /script-src 'self'/);
    const html = await res.text();
    assert.match(html, /salon·bot/);
    assert.match(html, /29\s*€\/Monat/);
    assert.match(html, /studiolution/);

    for (const asset of ["/styles.css", "/app.js", "/favicon.svg", "/healthz"]) {
      const r = await fetch(base + asset);
      assert.equal(r.status, 200, `${asset} sollte 200 liefern`);
    }
  } finally {
    await close(server);
  }
});

test("Schützt vor Path-Traversal, Dotfiles, Serverdateien und unsicheren Methoden", async () => {
  const server = createServer();
  const base = await listen(server);
  try {
    const notFoundPaths = [
      "/server.mjs",
      "/package.json",
      "/README.md",
      "/test/landing.test.mjs",
      "/.git/config",
      "/nicht-da.html",
      "/%2e%2e%2fpackage.json",
      "/%2e%2e%2fserver.mjs",
      "/sub/..%2f..%2fserver.mjs",
    ];
    for (const p of notFoundPaths) {
      const r = await fetch(base + p);
      assert.equal(r.status, 404, `${p} sollte 404 liefern`);
    }
    // Roh ohne Client-Normalisierung
    assert.equal(await rawGet(base, "/../package.json"), 404);
    assert.equal(await rawGet(base, "/../../server.mjs"), 404);

    const post = await fetch(base + "/", { method: "POST" });
    assert.equal(post.status, 405);
  } finally {
    await close(server);
  }
});

test("HTML hat valide interne Anker und korrekte Pilot-Links", () => {
  const html = fs.readFileSync(path.join(PUBLIC_ROOT, "index.html"), "utf8");
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(anchors.length >= 5);
  for (const a of anchors) {
    assert.ok(ids.has(a), `Anker #${a} existiert nicht`);
  }
  const pilotLinks = [...html.matchAll(/href="(https:\/\/ankas-virtual-machine\.tail96422a\.ts\.net\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(pilotLinks.length >= 4, "CTAs sollten auf den Live-Piloten zeigen");
  assert.equal(resolveFile("/../server.mjs", PUBLIC_ROOT), null);
});
