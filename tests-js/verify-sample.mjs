/** İsteğe bağlı: npm run test:sample -- /dosya/toplu.pdf /dosya/sonuc.zip */
import { readFile, writeFile } from "node:fs/promises";
import { createEngine } from "../src/pdf-service.mjs";
const [source, destination] = process.argv.slice(2);
if (!source || !destination) { console.error("Kullanım: npm run test:sample -- kaynak.pdf sonuc.zip"); process.exit(1); }
const data = new Uint8Array(await readFile(source)), engine = await createEngine();
const analysis = await engine.analyze(data), archive = await engine.buildArchive(data, analysis);
await writeFile(destination, archive.data);
console.log(JSON.stringify({ pages: analysis.pageCount, students: analysis.reports.length,
  classes: analysis.classes, files: archive.members }, null, 2));
