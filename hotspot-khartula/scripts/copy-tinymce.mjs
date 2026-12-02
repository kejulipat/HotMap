import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const srcDir = path.join(rootDir, "node_modules", "tinymce");
const destDir = path.join(rootDir, "public", "tinymce");

const REQUIRED_TINYMCE_PATHS = [
  "tinymce.min.js",
  "license.md",
  "models/dom",
  "themes/silver",
  "icons/default",
  "skins/ui/oxide",
  "skins/content/default",
  "plugins/lists",
  "plugins/link",
  "plugins/table",
  "plugins/wordcount",
  "plugins/autolink",
  "plugins/code",
];

if (!fs.existsSync(srcDir)) {
  console.warn("[copy-tinymce] node_modules/tinymce belum terpasang, dilewati.");
  process.exit(0);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });

for (const relPath of REQUIRED_TINYMCE_PATHS) {
  const srcPath = path.join(srcDir, relPath);
  const destPath = path.join(destDir, relPath);
  if (!fs.existsSync(srcPath)) {
    console.warn(`[copy-tinymce] Aset tidak ditemukan: ${relPath}`);
    continue;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.cpSync(srcPath, destPath, { recursive: true });
}

console.log(`[copy-tinymce] Aset inti TinyMCE berhasil disalin ke ${destDir}`);
