import test from "node:test";
import assert from "node:assert/strict";
import {
  BASEMAP_LAYERS,
  PRIORITY_ANIMATION_META,
  VERIFIED_MAP_STATUSES,
  computeRegionalPriorityZones,
  formatCoordinates,
  getGoogleMapsUrl,
  getOsmUrl,
  isSentinelZeroCoordinate,
  isValidCoordinatePair,
  isVerifiedMapStatus,
  isWithinIndonesiaBounds,
} from "../src/lib/gis.js";

test("isValidCoordinatePair validates finite lat/lng bounds", () => {
  assert.equal(isValidCoordinatePair(-2.2136, 113.9108), true);
  assert.equal(isValidCoordinatePair(90, 180), true);
  assert.equal(isValidCoordinatePair(-90, -180), true);
  assert.equal(isValidCoordinatePair(91, 110), false);
  assert.equal(isValidCoordinatePair(-2, 181), false);
  assert.equal(isValidCoordinatePair(NaN, 110), false);
  assert.equal(isValidCoordinatePair("-2.2", "113.9"), false);
  assert.equal(isValidCoordinatePair(null, null), false);
});

test("isSentinelZeroCoordinate detects (0,0)", () => {
  assert.equal(isSentinelZeroCoordinate(0, 0), true);
  assert.equal(isSentinelZeroCoordinate(0.0001, 0), false);
  assert.equal(isSentinelZeroCoordinate(-2.2, 113.9), false);
});

test("isWithinIndonesiaBounds accepts Indonesian points and rejects foreign points", () => {
  // Riau, Palangka Raya, Merauke
  assert.equal(isWithinIndonesiaBounds(0.2082, 102.1654), true);
  assert.equal(isWithinIndonesiaBounds(-2.2136, 113.9108), true);
  assert.equal(isWithinIndonesiaBounds(-8.4932, 140.4018), true);
  // Tokyo, London, Sydney, (0,0)
  assert.equal(isWithinIndonesiaBounds(35.6762, 139.6503), false);
  assert.equal(isWithinIndonesiaBounds(51.5072, -0.1276), false);
  assert.equal(isWithinIndonesiaBounds(-33.8688, 151.2093), false);
  assert.equal(isWithinIndonesiaBounds(0, 0), false);
});

test("formatCoordinates and external map URLs work safely", () => {
  assert.equal(formatCoordinates(-2.2136123, 113.9108456, 4), "-2.2136, 113.9108");
  assert.equal(formatCoordinates(null, 113.9), "-");
  assert.match(getGoogleMapsUrl(-2.2136, 113.9108), /^https:\/\/www\.google\.com\/maps\?q=/);
  assert.match(getOsmUrl(-2.2136, 113.9108), /^https:\/\/www\.openstreetmap\.org\/\?mlat=/);
  assert.equal(getGoogleMapsUrl(999, 113.9), null);
  assert.equal(Object.keys(BASEMAP_LAYERS).length, 3);
});

test("computeRegionalPriorityZones aggregates active points by wilayah and priority", () => {
  assert.ok(PRIORITY_ANIMATION_META.kritis);
  assert.ok(PRIORITY_ANIMATION_META.tinggi);
  const zones = computeRegionalPriorityZones([
    {
      id: "1",
      wilayah: "Riau",
      latitude: 0.2,
      longitude: 102.1,
      statusKey: "ditangani",
      tingkatKeparahan: "kritis",
    },
    {
      id: "2",
      wilayah: "Riau",
      latitude: 0.4,
      longitude: 102.3,
      statusKey: "terverifikasi",
      tingkatKeparahan: "sedang",
    },
    {
      id: "3",
      wilayah: "Jambi",
      latitude: -1.6,
      longitude: 103.6,
      statusKey: "selesai",
      tingkatKeparahan: "kritis",
    },
  ]);

  assert.equal(zones.length, 1);
  assert.equal(zones[0].wilayah, "Riau");
  assert.equal(zones[0].priorityKey, "kritis");
  assert.equal(zones[0].count, 2);
});

test("isVerifiedMapStatus only allows terverifikasi, ditangani, and selesai", () => {
  assert.deepEqual(VERIFIED_MAP_STATUSES, ["terverifikasi", "ditangani", "selesai"]);
  assert.equal(isVerifiedMapStatus("terverifikasi"), true);
  assert.equal(isVerifiedMapStatus("ditangani"), true);
  assert.equal(isVerifiedMapStatus("selesai"), true);
  assert.equal(isVerifiedMapStatus("menunggu_verifikasi"), false);
  assert.equal(isVerifiedMapStatus("ditolak"), false);
});
