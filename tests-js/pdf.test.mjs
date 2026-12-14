import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PDFDocument, StandardFonts } from "pdf-lib";
import JSZip from "jszip";
import { createEngine } from "../src/pdf-service.mjs";
import { KarneError } from "../src/core.mjs";

const engine = await createEngine();
async function sample(rows) {
  const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica);
  for (const [name, number, current, total] of rows) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText(`${name} · No ${number} · 12-B · Ara karne`, { x: 30, y: 30, size: 9, font });
    page.drawText(`Sayfa ${current} / ${total}`, { x: 480, y: 30, size: 9, font });
  }
  return doc.save();
}
test("Örnek PDF gerçek okuma ve ZIP üretimi ile doğrulanır", async () => {
  const data = await engine.createDemoPdf();
  const preserved = data.slice();
  const analysis = await engine.analyze(data);
  assert.deepEqual(data, preserved, "PDF.js kaynak buffer'ı ayırmamalı");
  assert.equal(analysis.pageCount, 6);
  assert.deepEqual(analysis.reports.map(r => r.pages.length), [2, 1, 3]);
  const archive = await engine.buildArchive(data, analysis), zip = await JSZip.loadAsync(archive.data, { checkCRC32: true });
  assert.deepEqual(Object.keys(zip.files), ["12-B/Deniz Kaya.pdf", "12-B/Ece Demir.pdf", "11-A/Ali Cem Kaya.pdf"]);
  for (const [index, name] of archive.members.entries()) {
    const doc = await PDFDocument.load(await zip.file(name).async("uint8array"));
    assert.equal(doc.getPageCount(), analysis.reports[index].pages.length);
    assert.equal(doc.getTitle(), `${analysis.reports[index].student.name} - ${analysis.reports[index].student.className} - Ara Karne`);
  }
});
test("Gerçek PDF'deki eksik sayfa çıktı üretilmeden reddedilir", async () => {
  const data = await sample([["Ali Kaya", "1", 1, 2]]);
  await assert.rejects(engine.analyze(data), /Son karne eksik/u);
});
test("Şifreli PDF için anlaşılır hata verilir", async () => {
  const bytes = new Uint8Array(await readFile(new URL("./fixtures/encrypted.pdf", import.meta.url)));
  await assert.rejects(engine.analyze(bytes), /PDF şifreli/u);
});
test("Bozuk PDF reddedilir", async () => {
  await assert.rejects(engine.analyze(new TextEncoder().encode("%PDF-1.7\ncorrupt")), KarneError);
});
test("Aynı adlı iki öğrenci gerçek ZIP'te ayrı dosya kalır", async () => {
  const data = await sample([["Ali Kaya", "1", 1, 1], ["Ali Kaya", "2", 1, 1]]);
  const scan = await engine.analyze(data), archive = await engine.buildArchive(data, scan);
  assert.deepEqual(archive.members, ["12-B/Ali Kaya.pdf", "12-B/Ali Kaya (2).pdf"]);
  const zip = await JSZip.loadAsync(archive.data);
  const second = await zip.file(archive.members[1]).async("uint8array");
  const secondAnalysis = await engine.analyze(second);
  assert.equal(secondAnalysis.reports[0].student.number, "2");
});
test("İncelemeden sonra değişen PDF ile eski liste kullanılamaz", async () => {
  const first = await sample([["Ali Kaya", "1", 1, 1]]), second = await sample([["Ece Demir", "2", 1, 1]]);
  await assert.rejects(engine.buildArchive(second, await engine.analyze(first)), /Kaynak dosya değişti/u);
});
