import { KarneError, LIMITS, ReportPlanner, archivePaths, safeComponent, textItemsToLines, validateInput } from "./core.mjs";

const isNode = typeof process !== "undefined" && Boolean(process.versions?.node);
const pause = () => new Promise(resolve => setTimeout(resolve, 0));

export async function createEngine() {
  const pdfjs = await import("../vendor/pdfjs/pdf.mjs");
  let pdfLib = globalThis.PDFLib, JSZip = globalThis.JSZip;
  if (isNode) { pdfLib = await import("pdf-lib"); JSZip = (await import("jszip")).default; }
  if (!pdfLib?.PDFDocument || !JSZip) throw new KarneError("Gerekli uygulama dosyaları yüklenemedi. Sayfayı yenileyin.");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.mjs", import.meta.url).href;
  const assetPath = async folder => {
    const url = new URL(`../vendor/pdfjs/${folder}/`, import.meta.url);
    return isNode ? (await import("node:url")).fileURLToPath(url) : url.href;
  };
  const pdfOptions = { isEvalSupported: false, disableFontFace: true, useSystemFonts: false,
    enableXfa: false, stopAtErrors: true, cMapPacked: true,
    cMapUrl: await assetPath("cmaps"), standardFontDataUrl: await assetPath("standard_fonts"), wasmUrl: await assetPath("wasm") };
  const digest = async bytes => [...new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes))]
    .map(value => value.toString(16).padStart(2, "0")).join("");

  async function analyze(bytes, { onProgress = () => {} } = {}) {
    validateInput(bytes);
    // PDF.js çalışma işçisine aktarırken buffer'ı ayırabilir: kaynak veriyi kopyala.
    const task = pdfjs.getDocument({ ...pdfOptions, data: bytes.slice() });
    try {
      const document = await task.promise;
      const planner = new ReportPlanner(document.numPages);
      for (let index = 0; index < document.numPages; index++) {
        const page = await document.getPage(index + 1);
        const content = await page.getTextContent();
        planner.add(textItemsToLines(content.items), index);
        page.cleanup();
        onProgress((index + 1) / document.numPages * 100, `Sayfalar kontrol ediliyor: ${index + 1}/${document.numPages}`);
        if (index % 8 === 0) await pause();
      }
      return { ...planner.finish(), digest: await digest(bytes) };
    } catch (error) {
      if (error instanceof KarneError) throw error;
      if (error?.name === "PasswordException") throw new KarneError("PDF şifreli. Şifresiz bir kopyasını seçin.");
      throw new KarneError("PDF okunamadı. Dosyanın sağlam ve metin içeren bir PDF olduğundan emin olun.");
    } finally { await task.destroy(); }
  }

  async function buildArchive(bytes, analysis, { onProgress = () => {} } = {}) {
    validateInput(bytes);
    if (!analysis || analysis.digest !== await digest(bytes)) throw new KarneError("Kaynak dosya değişti. Öğrenci listesini yeniden oluşturun.");
    const { PDFDocument } = pdfLib;
    const zip = new JSZip(), paths = archivePaths(analysis);
    try {
      const source = await PDFDocument.load(bytes.slice(), { updateMetadata: false });
      if (source.getPageCount() !== analysis.pageCount) throw new KarneError("Kaynak PDF'nin sayfa sayısı değişmiş.");
      let totalBytes = 0;
      for (let index = 0; index < analysis.reports.length; index++) {
        const report = analysis.reports[index], output = await PDFDocument.create();
        const copied = await output.copyPages(source, report.pages);
        for (const page of copied) output.addPage(page);
        output.setTitle(`${report.student.name} - ${report.student.className} - Ara Karne`);
        output.setCreator("Ara Karne Ayırıcı / GitHub Pages");
        if (output.getPageCount() !== report.pages.length) throw new KarneError("Bir öğrenci dosyasının sayfa sayısı doğrulanamadı.");
        const pdf = await output.save();
        totalBytes += pdf.length;
        if (totalBytes > LIMITS.outputBytes) throw new KarneError("Çıktı boyutu çok büyük. Daha küçük bir toplu PDF seçin.");
        zip.file(paths[index], pdf, { binary: true, createFolders: false });
        onProgress((index + 1) / paths.length * 85, `Öğrenci PDF'leri hazırlanıyor: ${index + 1}/${paths.length}`);
        await pause();
      }
      const data = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } },
        metadata => onProgress(85 + metadata.percent * .15, "ZIP dosyası hazırlanıyor…"));
      if (data.length > LIMITS.zipBytes) throw new KarneError("ZIP boyutu çok büyük. Daha küçük bir toplu PDF seçin.");
      return { data, members: paths, filename: analysis.classes.length === 1 ?
        `${safeComponent(analysis.classes[0], 80)}_Karneler.zip` : "Ara_Karneler.zip" };
    } catch (error) {
      if (error instanceof KarneError) throw error;
      throw new KarneError("PDF'ler hazırlanamadı. Kaynak dosyayı kontrol edip yeniden deneyin.");
    }
  }

  async function createDemoPdf() {
    const { PDFDocument, StandardFonts, rgb } = pdfLib;
    const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica);
    for (const [name, number, className, total] of [
      ["Deniz Kaya", "101", "12-B", 2], ["Ece Demir", "102", "12-B", 1], ["Ali Cem Kaya", "201", "11-A", 3],
    ]) {
      for (let local = 1; local <= total; local++) {
        const page = doc.addPage([595.28, 841.89]);
        page.drawRectangle({ x: 30, y: 730, width: 535, height: 80, color: rgb(.07, .2, .3) });
        page.drawText("ARA KARNE / ORNEK", { x: 48, y: 777, size: 22, font, color: rgb(1, 1, 1) });
        page.drawText("Bu dosyadaki bilgiler tamamen kurgusaldir.", { x: 48, y: 750, size: 11, font, color: rgb(.85, .94, .94) });
        page.drawText(name, { x: 40, y: 680, size: 23, font });
        page.drawText(`Sinif: ${className}     Okul no: ${number}`, { x: 40, y: 650, size: 12, font });
        page.drawText(`Ogrencinin ${local}. sayfasi / Toplam ${total} sayfa`, { x: 40, y: 600, size: 13, font });
        page.drawText(`${name} · No ${number} · ${className} · Ara karne`, { x: 35, y: 35, size: 9, font });
        page.drawText(`Sayfa ${local} / ${total}`, { x: 480, y: 35, size: 9, font });
      }
    }
    return doc.save();
  }
  return { analyze, buildArchive, createDemoPdf };
}
