/** PDF kütüphanesinden bağımsız öğrenci ve sayfa bütünlüğü kuralları. */
export const LIMITS = Object.freeze({ inputBytes: 25 * 1024 ** 2, pages: 1000,
  students: 250, outputBytes: 250 * 1024 ** 2, zipBytes: 150 * 1024 ** 2 });

export class KarneError extends Error {
  constructor(message) { super(message); this.name = "KarneError"; }
}

export function cleanText(value) { return String(value).normalize("NFC").replace(/\s+/gu, " ").trim(); }

export function safeComponent(value, limit = 120) {
  let result = cleanText(value).replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/gu, "_")
    .replace(/^[ .]+|[ .]+$/gu, "");
  // UTF-16 uzunluğu Windows'un dosya adı sınırını da gözetir.
  result = result.slice(0, limit).replace(/[ .]+$/gu, "");
  if (/[\uD800-\uDBFF]$/u.test(result)) result = result.slice(0, -1);
  if (!result) throw new KarneError("Boş veya geçersiz bir dosya/klasör adı bulundu.");
  if (/^(CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/iu.test(result)) result = `_${result}`;
  return result;
}

export function validateInput(bytes) {
  if (!(bytes instanceof Uint8Array) || !bytes.length) throw new KarneError("Seçilen dosya boş.");
  if (bytes.length > LIMITS.inputBytes) throw new KarneError("PDF en fazla 25 MB olabilir.");
  if (!new TextDecoder("latin1").decode(bytes.subarray(0, 1024)).includes("%PDF-")) {
    throw new KarneError("Seçilen dosya geçerli bir PDF değil.");
  }
}

export function parseFooter(text, sourcePage) {
  const identities = [...text.matchAll(/(?:^|\n)[ \t]*([^\n·•∙]+?)[ \t]*[·•∙]\s*No\.?\s*:?\s*(\d+)\s*[·•∙]\s*([^\n·•∙]+?)\s*[·•∙]\s*Ara\s+karne\b/giu)];
  const counters = [...text.matchAll(/\bSayfa\s+(\d+)\s*\/\s*(\d+)\b/giu)];
  if (identities.length !== 1 || counters.length !== 1) {
    throw new KarneError(`${sourcePage}. kaynak sayfada öğrenci alt bilgisi veya Sayfa X / Y bilgisi okunamadı. ` +
      "Beklenen düzen: Ad Soyad · No 123 · 12-B · Ara karne. Metin içermeyen taramalar için önce OCR gerekir. Hiçbir sayfa atlanmadı; çıktı üretilmedi.");
  }
  const [, rawName, number, rawClass] = identities[0];
  const student = { name: cleanText(rawName), number,
    className: cleanText(rawClass).replace(/\s*[-/‐‑‒–—]\s*/gu, "-").toUpperCase() };
  const localPage = Number(counters[0][1]), total = Number(counters[0][2]);
  if (!student.name || !student.className || !Number.isSafeInteger(localPage) ||
      !Number.isSafeInteger(total) || localPage < 1 || localPage > total) {
    throw new KarneError(`${sourcePage}. kaynak sayfada öğrenci veya sayfa bilgisi geçersiz.`);
  }
  safeComponent(student.name); safeComponent(student.className, 80);
  return { student, localPage, total };
}

/** PDF.js metin parçalarını, koordinatları ve gerçek boşluklarını koruyarak satırlara dizer. */
export function textItemsToLines(items) {
  const lines = [];
  for (const item of items) {
    if (typeof item.str !== "string" || !item.str.trim() || !item.transform) continue;
    const x = item.transform[4], y = item.transform[5];
    const height = Math.hypot(item.transform[2], item.transform[3]) || 8;
    let line = lines.find(row => Math.abs(row.y - y) <= Math.max(1, Math.min(row.height, height) * .18));
    if (!line) { line = { y, height, parts: [] }; lines.push(line); }
    line.parts.push({ text: item.str, x, width: item.width || 0, height });
  }
  return lines.sort((a, b) => b.y - a.y).map(line => {
    const parts = line.parts.sort((a, b) => a.x - b.x);
    let text = "", previous = null;
    for (const part of parts) {
      if (previous && !/\s$/u.test(text) && !/^\s/u.test(part.text) &&
          part.x - (previous.x + previous.width) > Math.min(previous.height, part.height) * .12) text += " ";
      text += part.text;
      previous = part;
    }
    return text;
  }).join("\n");
}

export class ReportPlanner {
  constructor(pageCount) {
    if (!Number.isSafeInteger(pageCount) || pageCount < 1) throw new KarneError("PDF'de sayfa bulunamadı.");
    if (pageCount > LIMITS.pages) throw new KarneError("Bir işlemde en fazla 1000 kaynak sayfa işlenebilir.");
    this.pageCount = pageCount; this.reports = []; this.seen = new Set();
    this.active = null; this.nextIndex = 0;
  }
  add(text, index) {
    if (index !== this.nextIndex || index >= this.pageCount) throw new KarneError("Kaynak sayfa sırası tutarsız.");
    const { student, localPage, total } = parseFooter(text, index + 1);
    if (!this.active) {
      if (localPage !== 1) throw new KarneError(`${index + 1}. kaynak sayfada ${student.name} için ilk sayfa eksik (${localPage}/${total}).`);
      const key = JSON.stringify([student.className, student.number]);
      if (this.seen.has(key)) throw new KarneError(`${student.className} / ${student.number} numaralı öğrenci PDF'de birden fazla kez başlıyor.`);
      if (this.seen.size >= LIMITS.students) throw new KarneError("Bir işlemde en fazla 250 öğrenci işlenebilir.");
      this.seen.add(key); this.active = { student, total, pages: [] };
    }
    const active = this.active;
    if (student.name !== active.student.name || student.number !== active.student.number ||
        student.className !== active.student.className || total !== active.total || localPage !== active.pages.length + 1) {
      throw new KarneError(`${index + 1}. kaynak sayfada öğrenci veya sayfa sırası tutarsız. ` +
        `Beklenen: ${active.student.name}, sayfa ${active.pages.length + 1}/${active.total}. ` +
        `Okunan: ${student.name}, sayfa ${localPage}/${total}. Eksik veya karışmış sayfaları kontrol edin.`);
    }
    active.pages.push(index); this.nextIndex += 1;
    if (active.pages.length === total) {
      this.reports.push({ student: active.student, pages: active.pages }); this.active = null;
    }
  }
  finish() {
    if (this.active) throw new KarneError(`${this.active.student.name} için ${this.active.total} sayfa beklenirken ` +
      `${this.active.pages.length} sayfa bulundu. Son karne eksik.`);
    if (this.nextIndex !== this.pageCount) throw new KarneError("Kaynak PDF'nin bütün sayfaları kontrol edilemedi.");
    return { pageCount: this.pageCount, reports: this.reports,
      classes: [...new Set(this.reports.map(report => report.student.className))] };
  }
}

const filenameKey = value => value.normalize("NFC").toUpperCase();
export function archivePaths(analysis) {
  const folders = new Map(), usedFolders = new Set(), usedFiles = new Set();
  return analysis.reports.map(({ student }) => {
    if (!folders.has(student.className)) {
      const stem = safeComponent(student.className, 80);
      let folder = stem, suffix = 2;
      while (usedFolders.has(filenameKey(folder))) folder = `${stem} (${suffix++})`;
      folders.set(student.className, folder); usedFolders.add(filenameKey(folder));
    }
    const folder = folders.get(student.className), stem = safeComponent(student.name);
    let member = `${folder}/${stem}.pdf`, suffix = 2;
    while (usedFiles.has(filenameKey(member))) member = `${folder}/${stem} (${suffix++}).pdf`;
    usedFiles.add(filenameKey(member)); return member;
  });
}
