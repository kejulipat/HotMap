import test from "node:test";
import assert from "node:assert/strict";
import {
  computeStatusCounts,
  formatDate,
  isUuid,
  normalizeDate,
  normalizeStatusKey,
} from "../src/lib/formatters.js";

test("normalizeStatusKey maps workflow variants accurately", () => {
  assert.equal(normalizeStatusKey("menunggu_verifikasi"), "menunggu_verifikasi");
  assert.equal(normalizeStatusKey("pending"), "menunggu_verifikasi");
  assert.equal(normalizeStatusKey("terverifikasi"), "terverifikasi");
  assert.equal(normalizeStatusKey("ditangani"), "ditangani");
  assert.equal(normalizeStatusKey("selesai"), "selesai");
  assert.equal(normalizeStatusKey("ditolak"), "ditolak");
});

test("computeStatusCounts aggregates totals across all statuses", () => {
  const counts = computeStatusCounts([
    { statusKey: "menunggu_verifikasi" },
    { statusKey: "terverifikasi" },
    { statusKey: "terverifikasi" },
    { statusKey: "ditangani" },
    { statusKey: "selesai" },
  ]);
  assert.deepEqual(counts, {
    semua: 5,
    menunggu_verifikasi: 1,
    terverifikasi: 2,
    ditangani: 1,
    selesai: 1,
    ditolak: 0,
  });
});

test("normalizeDate and formatDate handle ISO dates and WIB timezone", () => {
  assert.equal(normalizeDate("2026-11-28"), "2026-11-28");
  assert.equal(normalizeDate("2026-11-28T18:00:00Z"), "2026-11-29");
  assert.equal(formatDate("", "long"), "-");
  assert.ok(formatDate("2026-11-28", "long").includes("2026"));
});

test("isUuid validates UUID v4 format strictly", () => {
  assert.equal(isUuid("db108da3-1086-451a-9e5d-337140b07556"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid(""), false);
});
