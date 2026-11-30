import test from "node:test";
import assert from "node:assert/strict";
import {
  findMatchingWilayah,
  formatIndonesianAddress,
  normalizeRegionName,
} from "../src/lib/indonesia-regions.js";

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

test("findMatchingWilayah matches existing master wilayah list", () => {
  const master = [
    { id: "w-1", nama: "Riau", kabupatenKota: "Kabupaten Pelalawan" },
    { id: "w-2", nama: "Kalimantan Tengah", kabupatenKota: "Kota Palangka Raya" },
  ];
  const matched = findMatchingWilayah(master, {
    province: { id: "14", name: "Riau" },
    regency: { id: "1404", name: "Kabupaten Pelalawan" },
  });
  assert.equal(matched?.id, "w-1");
});
