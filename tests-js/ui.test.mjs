import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { mount } from "../src/app.mjs";
import { KarneError } from "../src/core.mjs";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const bytes = new TextEncoder().encode("%PDF-demo");
const analysis = { reports: [{ student: { name: "<img src=x onerror=alert(1)>", number: "1", className: "12-B" }, pages: [0, 1] }], pageCount: 2, classes: ["12-B"] };
function fixture() {
  const dom = new JSDOM(html, { url: "https://focalan.github.io/ara-karne-ayirici-web/" });
  const doc = dom.window.document, revoked = [];
  dom.window.URL.createObjectURL = () => "blob:demo";
  dom.window.URL.revokeObjectURL = url => revoked.push(url);
  const engine = { createDemoPdf: async () => bytes, analyze: async () => analysis,
    buildArchive: async () => ({ data: bytes, filename: "12-B_Karneler.zip", members: ["12-B/Example.pdf"] }) };
  const controller = mount(doc, { engineFactory: async () => engine });
  return { dom, doc, controller, engine, revoked };
}
test("Başlangıçta dosya olmadan işlem başlatılmaz", () => {
  const { doc } = fixture();
  assert.equal(doc.getElementById("analyze").disabled, true);
  assert.equal(doc.getElementById("results").hidden, true);
});
test("Liste ve ZIP indirme arayüzde hazırlanır; PDF metni HTML olarak çalışmaz", async () => {
  const { doc, controller } = fixture();
  await controller.demo();
  assert.equal(doc.getElementById("student-count").textContent, "1");
  assert.equal(doc.querySelectorAll("#students tr").length, 1);
  assert.equal(doc.querySelectorAll("#students img").length, 0);
  assert.equal(doc.getElementById("students").textContent.includes("<img"), true);
  await controller.build();
  assert.equal(doc.getElementById("download").getAttribute("href"), "blob:demo");
  assert.equal(doc.getElementById("download").download, "12-B_Karneler.zip");
  assert.equal(doc.getElementById("download-result").hidden, false);
});
test("Yeni işlem giriş, öğrenci listesi ve eski ZIP bağlantısını temizler", async () => {
  const { doc, controller, revoked } = fixture();
  await controller.demo(); await controller.build(); controller.reset();
  assert.deepEqual(revoked, ["blob:demo"]);
  assert.equal(doc.getElementById("results").hidden, true);
  assert.equal(doc.getElementById("download").hasAttribute("href"), false);
  assert.equal(doc.getElementById("analyze").disabled, true);
});
test("Farklı dosya seçimi eski sonuçları kaldırır", async () => {
  const { doc, controller } = fixture();
  await controller.demo(); await controller.build();
  await controller.selectFile({ name: "other.pdf", size: bytes.length, arrayBuffer: async () => bytes.buffer });
  assert.equal(doc.getElementById("results").hidden, true);
  assert.equal(doc.getElementById("download-result").hidden, true);
  assert.equal(doc.getElementById("file-name").textContent, "other.pdf");
  assert.equal(doc.getElementById("analyze").disabled, false);
});
test("Hatalı dosyada önceki ZIP indirilemez", async () => {
  const { doc, controller } = fixture();
  await controller.demo(); await controller.build();
  await controller.selectFile({ name: "invalid.txt", size: 5 });
  assert.equal(doc.getElementById("error").hidden, false);
  assert.equal(doc.getElementById("download").hasAttribute("href"), false);
  assert.equal(doc.getElementById("analyze").disabled, true);
});
test("Bozuk PDF okununca sonuç gösterilmez ve düğmeler yeniden açılır", async () => {
  const { doc, controller, engine } = fixture();
  engine.analyze = async () => { throw new KarneError("PDF okunamadı."); };
  await controller.demo();
  assert.equal(doc.getElementById("error").textContent, "PDF okunamadı.");
  assert.equal(doc.getElementById("results").hidden, true);
  assert.equal(doc.getElementById("choose").disabled, false);
});
test("Sayfanın çalışması için harici script, stil veya font servisi kullanılmaz", () => {
  const { doc } = fixture(), base = "https://focalan.github.io/ara-karne-ayirici-web/";
  for (const el of doc.querySelectorAll("script[src],link[rel=stylesheet],link[rel=icon]")) {
    const url = new URL(el.getAttribute("src") || el.getAttribute("href"), base);
    assert.equal(url.origin, "https://focalan.github.io");
    assert.ok(url.pathname.startsWith("/ara-karne-ayirici-web/"));
  }
  const csp = doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  assert.ok(csp.includes("connect-src 'self'"));
  assert.ok(!csp.includes("'unsafe-eval'"));
});
