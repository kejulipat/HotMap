import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcDir = path.join(rootDir, "node_modules", "tinymce");
const destDir = path.join(rootDir, "public", "tinymce");

if (!fs.existsSync(srcDir)) {
  console.warn("[copy-tinymce] node_modules/tinymce belum terpasang, dilewati.");
  process.exit(0);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(srcDir, destDir, { recursive: true });

console.log(`[copy-tinymce] Aset TinyMCE berhasil disalin ke ${destDir}`);
