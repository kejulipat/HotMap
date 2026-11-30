import test from "node:test";
import assert from "node:assert/strict";
import {
  hasHtmlMarkup,
  sanitizeBeritaHtml,
  stripHtmlToText,
} from "../src/lib/html-sanitizer.js";

test("sanitizeBeritaHtml removes script tags and javascript: links while keeping safe formatting", () => {
  const dirty =
    '<h2>Judul Berita</h2><p>Isi <strong>penting</strong> <script>alert(1)</script><a href="javascript:alert(2)">klik</a> <a href="https://hotmap.id" target="_blank">situs</a></p>';
  const clean = sanitizeBeritaHtml(dirty);

  assert.equal(clean.includes("<script>"), false);
  assert.equal(clean.includes("javascript:"), false);
  assert.equal(clean.includes("<h2>Judul Berita</h2>"), true);
  assert.equal(clean.includes("<strong>penting</strong>"), true);
  assert.equal(clean.includes('href="https://hotmap.id"'), true);
  assert.equal(clean.includes('rel="noopener noreferrer"'), true);
});

test("sanitizeBeritaHtml wraps plain text paragraphs safely", () => {
  const plain = "Paragraf pertama.\n\nParagraf kedua.";
  assert.equal(hasHtmlMarkup(plain), false);
  const html = sanitizeBeritaHtml(plain);
  assert.equal(hasHtmlMarkup(html), true);
  assert.equal(html.includes("<p>Paragraf pertama.</p>"), true);
});

test("stripHtmlToText extracts clean text for validation and excerpts", () => {
  const html = "<p>Halo <strong>Karhutla</strong>&nbsp;<em>Indonesia</em>!</p>";
  const text = stripHtmlToText(html);
  assert.equal(text, "Halo Karhutla Indonesia!");
});
