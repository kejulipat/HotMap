import test from "node:test";
import assert from "node:assert/strict";
import {
  INDONESIA_PROVINCES,
  INDONESIA_PROVINCE_NAMES,
  canonicalizeProvinceName,
  findProvinceMeta,
} from "../src/lib/indonesia-provinces.js";
import {
  findMatchingWilayah,
  formatIndonesianAddress,
  getProvinces,
  normalizeRegionName,
} from "../src/lib/indonesia-regions.js";

test("INDONESIA_PROVINCES and getProvinces cover all 38 provinces including Papua pemekaran", async () => {
  assert.equal(INDONESIA_PROVINCES.length, 38);
  assert.equal(INDONESIA_PROVINCE_NAMES.length, 38);

  const list = await getProvinces();
  assert.equal(list.length, 38);

  const names = new Set(list.map((p) => p.name));
  for (const required of [
    "Aceh",
    "DKI Jakarta",
    "DI Yogyakarta",
    "Papua",
    "Papua Barat",
    "Papua Selatan",
    "Papua Tengah",
    "Papua Pegunungan",
    "Papua Barat Daya",
  ]) {
    assert.equal(names.has(required), true, `Missing province: ${required}`);
  }
});

test("canonicalizeProvinceName and findProvinceMeta normalize variants cleanly", () => {
  assert.equal(canonicalizeProvinceName("DAERAH ISTIMEWA YOGYAKARTA"), "DI Yogyakarta");
  assert.equal(canonicalizeProvinceName("Daerah Khusus Ibukota Jakarta"), "DKI Jakarta");
  assert.equal(canonicalizeProvinceName("PROVINSI RIAU"), "Riau");

  const meta = findProvinceMeta("34");
  assert.equal(meta?.name, "DI Yogyakarta");
  assert.ok(Array.isArray(meta?.bounds) && meta.bounds.length === 2);
});

test("normalizeRegionName formats Indonesian administrative names cleanly", () => {
  assert.equal(normalizeRegionName("PROVINSI RIAU"), "Riau");
  assert.equal(normalizeRegionName("KABUPATEN PELALAWAN"), "Kabupaten Pelalawan");
  assert.equal(normalizeRegionName("DKI JAKARTA"), "DKI Jakarta");
});

test("formatIndonesianAddress builds structured address string", () => {
  const addr = formatIndonesianAddress({
    province: { id: "14", name: "Riau" },
    regency: { id: "1404", name: "Kabupaten Pelalawan" },
    district: { id: "140401", name: "Langgam" },
    village: { id: "1404012001", name: "Desa Segati" },
  });
  assert.equal(addr.includes("Langgam"), true);
  assert.equal(addr.includes("Kabupaten Pelalawan"), true);
  assert.equal(addr.includes("Riau"), true);
});

test("findMatchingWilayah matches exact province + regency and rejects substring false-matches", () => {
  const master = [
    { id: "w-1", nama: "Riau", kabupatenKota: "Kabupaten Pelalawan" },
    { id: "w-2", nama: "Kalimantan Tengah", kabupatenKota: "Kota Palangka Raya" },
    { id: "w-3", nama: "Papua Selatan", kabupatenKota: "Kabupaten Merauke" },
    { id: "w-4", nama: "Maluku Utara", kabupatenKota: "Kota Sofifi" },
  ];

  const matched = findMatchingWilayah(master, {
    province: { id: "14", name: "Riau" },
    regency: { id: "1404", name: "Kabupaten Pelalawan" },
  });
  assert.equal(matched?.id, "w-1");

  // Pastikan "Papua" tidak salah cocok dengan "Papua Selatan"
  assert.equal(
    findMatchingWilayah(master, { province: { id: "91", name: "Papua" } }),
    null
  );

  // Pastikan "Maluku" tidak salah cocok dengan "Maluku Utara"
  assert.equal(
    findMatchingWilayah(master, { province: { id: "81", name: "Maluku" } }),
    null
  );
});
