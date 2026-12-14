import test from "node:test";
import assert from "node:assert/strict";
import { KarneError, ReportPlanner, archivePaths, parseFooter, safeComponent, textItemsToLines, validateInput } from "../src/core.mjs";

const footer = (name = "Ali Kaya", number = "1", cls = "12-B", current = 1, total = 1) =>
  `${name} · No ${number} · ${cls} · Ara karne\nSayfa ${current} / ${total}`;
const plan = rows => { const p = new ReportPlanner(rows.length); rows.forEach((row, i) => p.add(row, i)); return p.finish(); };

test("Türkçe ad ve çok isimli öğrenci korunur", () => {
  const parsed = parseFooter(footer("İbrahim Emin İmik", "217", "12 / b", 2, 4), 2);
  assert.deepEqual(parsed, { student: { name: "İbrahim Emin İmik", number: "217", className: "12-B" }, localPage: 2, total: 4 });
});
test("Farklı sayfa sayıları ve farklı sınıflar doğru gruplanır", () => {
  const result = plan([footer("Ali Kaya", "1", "12-B", 1, 2), footer("Ali Kaya", "1", "12-B", 2, 2), footer("Ece Demir", "2", "11-A")]);
  assert.deepEqual(result.reports.map(r => r.pages), [[0, 1], [2]]);
  assert.deepEqual(result.classes, ["12-B", "11-A"]);
});
test("Alt bilgisi olmayan sayfa atlanmaz", () => assert.throws(() => plan(["Sayfa 1 / 1"]), KarneError));
test("Sayfa sayacı olmayan belge reddedilir", () => assert.throws(() => parseFooter("Ali Kaya · No 1 · 12-B · Ara karne", 1), KarneError));
test("Bir sayfada birden fazla kimlik reddedilir", () => assert.throws(() => parseFooter(`${footer()}\n${footer("Ece Demir", "2")}`, 1), KarneError));
test("Eksik ilk sayfa reddedilir", () => assert.throws(() => plan([footer("Ali Kaya", "1", "12-B", 2, 2)]), /ilk sayfa eksik/u));
test("Eksik son sayfa reddedilir", () => assert.throws(() => plan([footer("Ali Kaya", "1", "12-B", 1, 2)]), /Son karne eksik/u));
test("Aradaki eksik sayfa reddedilir", () => assert.throws(() => plan([footer("Ali Kaya", "1", "12-B", 1, 3), footer("Ali Kaya", "1", "12-B", 3, 3)]), KarneError));
test("Yeni öğrenci öncekinin eksik sayfasını tamamlayamaz", () => assert.throws(() => plan([footer("Ali Kaya", "1", "12-B", 1, 2), footer("Ece Demir", "2")]), KarneError));
test("Karne içinde kimlik değişirse durur", () => assert.throws(() => plan([footer("Ali Kaya", "1", "12-B", 1, 2), footer("Ece Demir", "1", "12-B", 2, 2)]), KarneError));
test("Karne içinde toplam sayfa değişirse durur", () => assert.throws(() => plan([footer("Ali Kaya", "1", "12-B", 1, 3), footer("Ali Kaya", "1", "12-B", 2, 2)]), KarneError));
test("Aynı öğrenci tekrar başlamaz", () => assert.throws(() => plan([footer(), footer()]), /birden fazla/u));
test("Aynı adlı farklı öğrenciler ayrı PDF olur", () => {
  const result = plan([footer(), footer("Ali Kaya", "2")]);
  assert.deepEqual(archivePaths(result), ["12-B/Ali Kaya.pdf", "12-B/Ali Kaya (2).pdf"]);
});
test("Dosya adı büyük/küçük harf çakışması giderilir", () => {
  assert.deepEqual(archivePaths(plan([footer(), footer("ALI KAYA", "2")])), ["12-B/Ali Kaya.pdf", "12-B/ALI KAYA (2).pdf"]);
});
test("Windows'a uygun adlar Türkçe harfleri korur", () => {
  assert.equal(safeComponent("Ömer: Çelik/Can ."), "Ömer_ Çelik_Can");
  assert.equal(safeComponent("CON"), "_CON");
  assert.equal(safeComponent("LPT1.txt"), "_LPT1.txt");
  assert.throws(() => safeComponent(".."), KarneError);
});
test("Unicode NFC eşdeğer adlar aynı dosyayı ezmez", () => {
  const result = plan([footer("Şule Çelik", "1"), footer("S\u0327ule C\u0327elik", "2")]);
  assert.equal(archivePaths(result)[1], "12-B/Şule Çelik (2).pdf");
});
test("ZIP yolları klasör dışına çıkamaz", () => {
  const paths = archivePaths({ reports: [{ student: { name: "../../Ali", className: "../12-B" } }] });
  assert.equal(paths[0].split("/").length, 2);
  assert.ok(!paths[0].startsWith("/"));
  assert.ok(!paths[0].split("/").includes(".."));
});
test("Temizlendikten sonra çakışan sınıflar ayrılır", () => {
  const result = { reports: ["12:B", "12?B"].map(className => ({ student: { name: "Ali", className } })) };
  assert.deepEqual(archivePaths(result), ["12_B/Ali.pdf", "12_B (2)/Ali.pdf"]);
});
test("Tüm kaynak sayfalar okunmadan sonuç verilmez", () => {
  const p = new ReportPlanner(2); p.add(footer(), 0); assert.throws(() => p.finish(), KarneError);
});
test("Kaynak sayfa sırası korunur", () => {
  const p = new ReportPlanner(2); assert.throws(() => p.add(footer(), 1), KarneError);
});
test("Geçersiz sayaçlar reddedilir", () => {
  for (const [current, total] of [[0, 2], [2, 1], [1, 0], [1, Number.MAX_SAFE_INTEGER + 1]]) {
    assert.throws(() => parseFooter(footer("Ali", "1", "12-B", current, total), 1), KarneError);
  }
});
test("Sayfa sınırı uygulanır", () => {
  assert.throws(() => new ReportPlanner(1001), KarneError);
  assert.throws(() => new ReportPlanner(0), KarneError);
});
test("Öğrenci sayısı sınırı uygulanır", () => {
  const rows = Array.from({ length: 251 }, (_, i) => footer(`Ogrenci ${i}`, String(i)));
  assert.throws(() => plan(rows), /250 öğrenci/u);
});
test("Boş, PDF olmayan ve büyük dosyalar reddedilir", () => {
  for (const bytes of [new Uint8Array(), new TextEncoder().encode("not a pdf"), new Uint8Array(25 * 1024 ** 2 + 1)]) assert.throws(() => validateInput(bytes), KarneError);
  assert.doesNotThrow(() => validateInput(new TextEncoder().encode("%PDF-1.7\n")));
});
test("PDF metin parçalarında gerçek boşluklar ve satırlar korunur", () => {
  const item = (str, x, y, width) => ({ str, width, transform: [10, 0, 0, 10, x, y] });
  const text = textItemsToLines([item("Kaya", 50, 20, 20), item("Üst satır", 10, 40, 40), item("Ali", 10, 20, 15)]);
  assert.equal(text, "Üst satır\nAli Kaya");
});
test("Aynı sözcüğün bitişik parçalarına boşluk eklenmez", () => {
  const items = [{ str: "İbra", width: 20, transform: [10, 0, 0, 10, 0, 20] },
    { str: "him", width: 15, transform: [10, 0, 0, 10, 20, 20] }];
  assert.equal(textItemsToLines(items), "İbrahim");
});
