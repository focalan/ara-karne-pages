import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const html = await readFile(path.join(root, "index.html"), "utf8");
for (const item of [".nojekyll", "src/app.mjs", "src/core.mjs", "src/pdf-service.mjs", "vendor/pdfjs/pdf.mjs", "vendor/pdfjs/pdf.worker.mjs"]) {
  await access(path.join(root, item));
}
const base = "https://example.github.io/ara-karne-ayirici-web/";
for (const match of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/gu)) {
  const url = new URL(match[1], base);
  assert.equal(url.origin, "https://example.github.io");
  assert.ok(url.pathname.startsWith("/ara-karne-ayirici-web/"));
  await access(path.resolve(root, match[1]));
}
const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const versions = JSON.parse(await readFile(path.join(root, "vendor/versions.json"), "utf8"));
for (const [name, version] of Object.entries(versions)) assert.equal(pkg.dependencies[name], version);
assert.ok(html.includes("connect-src 'self'"));
assert.ok(!/<script[^>]+src="https?:/iu.test(html));
// Klasik script etiketleri, tarayıcıda beklenen global adları sağlamalıdır.
const context = vm.createContext({ setTimeout, clearTimeout, console, TextEncoder, TextDecoder });
context.window = context; context.self = context;
for (const script of ["pdf-lib.min.js", "jszip.min.js"]) {
  vm.runInContext(await readFile(path.join(root, "vendor", script), "utf8"), context);
}
assert.equal(typeof context.PDFLib.PDFDocument.create, "function");
assert.equal(typeof context.JSZip, "function");
console.log("Statik dosyalar, göreli yollar, yerel kütüphane sürümleri ve Pages giriş dosyası doğrulandı.");
