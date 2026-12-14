import { KarneError, LIMITS } from "./core.mjs";

const defaultEngineFactory = async () => (await import("./pdf-service.mjs")).createEngine();

export function mount(document, { engineFactory = defaultEngineFactory } = {}) {
  const $ = id => document.getElementById(id), view = document.defaultView;
  const state = { bytes: null, analysis: null, url: null, busy: false };
  let enginePromise = null;
  const engine = () => enginePromise ??= engineFactory().catch(error => { enginePromise = null; throw error; });
  const announce = (percent, text) => { $("progress").value = Math.max(0, Math.min(100, percent)); $("progress-text").textContent = text; };
  function revokeDownload() {
    if (state.url) view.URL.revokeObjectURL(state.url);
    state.url = null; $("download").removeAttribute("href"); $("download-result").hidden = true;
  }
  function clearAnalysis() {
    state.analysis = null; revokeDownload(); $("results").hidden = true; $("students").replaceChildren();
  }
  function controls() {
    for (const id of ["choose", "demo", "reset", "file"]) $(id).disabled = state.busy;
    $("analyze").disabled = state.busy || !state.bytes;
    $("build").disabled = state.busy || !state.analysis;
    $("progress-box").hidden = !state.busy;
    $("workspace").setAttribute("aria-busy", String(state.busy));
    $("dropzone").setAttribute("aria-disabled", String(state.busy));
  }
  function source(bytes, name) {
    clearAnalysis(); state.bytes = bytes;
    $("file-name").textContent = name;
    $("file-size").textContent = `${(bytes.length / 1024 ** 2).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} MB`;
    $("file-meta").hidden = false; $("drop-hint").hidden = true;
    $("error").hidden = true; $("demo-notice").hidden = true;
    controls();
  }
  async function operation(task) {
    if (state.busy) return;
    state.busy = true; $("error").hidden = true; announce(0, "Hazırlanıyor…"); controls();
    try { await task(); }
    catch (error) {
      $("error").textContent = error instanceof KarneError ? error.message :
        "İşlem tamamlanamadı. Sayfayı yenileyip yeniden deneyin. Uygulama dosyalarının tamamının yüklendiğini kontrol edin.";
      $("error").hidden = false; $("error").focus();
    } finally { state.busy = false; controls(); }
  }
  function renderAnalysis(analysis) {
    $("student-count").textContent = analysis.reports.length;
    $("page-count").textContent = analysis.pageCount;
    $("class-count").textContent = analysis.classes.length;
    $("class-list").textContent = `Sınıflar: ${analysis.classes.join(", ")}`;
    $("students").replaceChildren();
    for (const [index, report] of analysis.reports.entries()) {
      const row = document.createElement("tr");
      for (const value of [index + 1, report.student.name, report.student.className, report.student.number,
        report.pages.length, `${report.pages[0] + 1}–${report.pages.at(-1) + 1}`]) {
        const cell = document.createElement("td"); cell.textContent = value; row.append(cell);
      }
      $("students").append(row);
    }
    $("results").hidden = false;
  }
  async function analyzeCurrent() {
    if (!state.bytes) return;
    clearAnalysis();
    const analysis = await (await engine()).analyze(state.bytes, { onProgress: announce });
    state.analysis = analysis; renderAnalysis(analysis);
  }
  const analyze = () => operation(analyzeCurrent);
  const selectFile = file => operation(async () => {
    if (!file) return;
    clearAnalysis(); state.bytes = null; $("file-meta").hidden = true; $("drop-hint").hidden = false;
    $("demo-notice").hidden = true;
    if (!/\.pdf$/iu.test(file.name)) throw new KarneError("Lütfen PDF uzantılı bir dosya seçin.");
    if (file.size > LIMITS.inputBytes) throw new KarneError("PDF en fazla 25 MB olabilir.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!bytes.length) throw new KarneError("Seçilen dosya boş.");
    source(bytes, file.name);
  });
  const demo = () => operation(async () => {
    source(await (await engine()).createDemoPdf(), "Ornek_Ara_Karne.pdf");
    $("demo-notice").hidden = false;
    await analyzeCurrent();
  });
  const build = () => operation(async () => {
    if (!state.analysis) return;
    revokeDownload();
    const archive = await (await engine()).buildArchive(state.bytes, state.analysis, { onProgress: announce });
    state.url = view.URL.createObjectURL(new view.Blob([archive.data], { type: "application/zip" }));
    $("download").href = state.url; $("download").download = archive.filename;
    $("download-summary").textContent = `${archive.members.length} öğrenci PDF'si hazır. ZIP'i indirip klasöre çıkartın.`;
    $("download-result").hidden = false;
  });
  function reset() {
    if (state.busy) return;
    clearAnalysis(); state.bytes = null; $("file").value = "";
    $("file-meta").hidden = true; $("drop-hint").hidden = false;
    $("error").hidden = true; $("demo-notice").hidden = true; controls();
  }
  $("choose").addEventListener("click", () => $("file").click());
  $("file").addEventListener("change", () => { if ($("file").files[0]) void selectFile($("file").files[0]); });
  $("demo").addEventListener("click", demo); $("reset").addEventListener("click", reset);
  $("analyze").addEventListener("click", analyze); $("build").addEventListener("click", build);
  const zone = $("dropzone");
  zone.addEventListener("dragover", event => { event.preventDefault(); if (!state.busy) zone.classList.add("dragging"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("dragging"));
  zone.addEventListener("drop", event => {
    event.preventDefault(); zone.classList.remove("dragging");
    if (state.busy) return;
    if (event.dataTransfer.files.length !== 1) {
      void operation(async () => { clearAnalysis(); throw new KarneError("Her işlem için tek bir toplu PDF seçin."); });
    } else void selectFile(event.dataTransfer.files[0]);
  });
  view.addEventListener("beforeunload", revokeDownload);
  controls();
  return { selectFile, analyze, demo, build, reset };
}
