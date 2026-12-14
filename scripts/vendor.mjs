import { cp, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const target = path.join(root, "vendor");
await mkdir(path.join(target, "pdfjs"), { recursive: true });
const pdfjs = path.join(root, "node_modules/pdfjs-dist");
// Legacy derlemesi, modern derlemeye göre daha geniş tarayıcı uyumluluğu sağlar.
for (const name of ["pdf.mjs", "pdf.worker.mjs"]) {
  const source = await readFile(path.join(pdfjs, "legacy/build", name), "utf8");
  await writeFile(path.join(target, "pdfjs", name), source.replace(/^\/\/# sourceMappingURL=.*$/gmu, ""));
}
for (const name of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  await cp(path.join(pdfjs, name), path.join(target, "pdfjs", name), { recursive: true });
}
await copyFile(path.join(pdfjs, "LICENSE"), path.join(target, "pdfjs/LICENSE"));
await copyFile(path.join(root, "node_modules/pdf-lib/dist/pdf-lib.min.js"), path.join(target, "pdf-lib.min.js"));
await copyFile(path.join(root, "node_modules/pdf-lib/LICENSE.md"), path.join(target, "PDF-LIB-LICENSE.md"));
await copyFile(path.join(root, "node_modules/jszip/dist/jszip.min.js"), path.join(target, "jszip.min.js"));
await copyFile(path.join(root, "node_modules/jszip/LICENSE.markdown"), path.join(target, "JSZIP-LICENSE.md"));
const versions = {};
for (const name of ["pdfjs-dist", "pdf-lib", "jszip"]) {
  versions[name] = JSON.parse(await readFile(path.join(root, "node_modules", name, "package.json"), "utf8")).version;
}
await writeFile(path.join(target, "versions.json"), JSON.stringify(versions, null, 2) + "\n");
console.log("Yerel kütüphaneler hazır:", versions);
