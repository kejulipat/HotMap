import { readBrowserCache, writeBrowserCache } from "./client-cache.js";
import {
  INDONESIA_PROVINCES,
  canonicalizeProvinceName,
  findProvinceMeta,
} from "./indonesia-provinces.js";

const REGION_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari
const memoryCache = new Map();
const inflightRequests = new Map();

const STATIC_PROVINCE_LIST = INDONESIA_PROVINCES.map((prov) => ({
  id: prov.code,
  name: prov.name,
  rawName: prov.name,
  centerLat: prov.centerLat,
  centerLng: prov.centerLng,
  bounds: prov.bounds,
})).sort((a, b) => a.name.localeCompare(b.name, "id"));

const UPPERCASE_ACRONYMS = new Set([
  "DKI",
  "DI",
  "NAD",
  "NTB",
  "NTT",
  "DIY",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
]);

const LOWERCASE_CONNECTORS = new Set(["dan", "di", "ke", "dari", "yang"]);

/**
 * Menormalkan nama wilayah Indonesia dari huruf kapital penuh API publik
 * menjadi format Title Case yang rapi, mis:
 * - "KABUPATEN PELALAWAN" -> "Kabupaten Pelalawan"
 * - "KAB. PELALAWAN" -> "Kabupaten Pelalawan"
 * - "PROVINSI RIAU" -> "Riau"
 * - "DKI JAKARTA" -> "DKI Jakarta"
 */
export function normalizeRegionName(name) {
  const raw = String(name ?? "").trim().replace(/\s+/g, " ");
  if (!raw) return "";

  const withoutProvincePrefix = raw.replace(/^PROVINSI\s+/i, "");
  const expandedPrefix = withoutProvincePrefix.replace(/^KAB\.\s+/i, "KABUPATEN ");

  if (/^DAERAH\s+ISTIMEWA\s+YOGYAKARTA$/i.test(expandedPrefix)) {
    return "DI Yogyakarta";
  }

  return expandedPrefix
    .split(" ")
    .map((word, index) => {
      const upper = word.toUpperCase();
      if (UPPERCASE_ACRONYMS.has(upper)) {
        return upper;
      }
      const lower = word.toLowerCase();
      if (index > 0 && LOWERCASE_CONNECTORS.has(lower)) {
        return lower;
      }
      // Tangani kata berpenghubung tanda hubung atau garis miring
      return lower.replace(/(^|[-/])([a-z])/g, (_, sep, ch) => `${sep}${ch.toUpperCase()}`);
    })
    .join(" ");
}

/**
 * Menyusun alamat wilayah ringkas yang siap dipakai pada input alamat kejadian.
 */
export function formatIndonesianAddress({ province, regency, district, village } = {}) {
  const parts = [];
  if (village?.name) {
    const cleanVillage = village.name.replace(/^(?:Desa|Kelurahan|Kel\.)\s+/i, "");
    parts.push(`Desa/Kel. ${cleanVillage}`);
  }
  if (district?.name) {
    const cleanDistrict = district.name.replace(/^(?:Kecamatan|Kec\.)\s+/i, "");
    parts.push(`Kec. ${cleanDistrict}`);
  }
  if (regency?.name) {
    parts.push(regency.name);
  }
  if (province?.name) {
    parts.push(province.name);
  }
  return parts.join(", ");
}

function normalizeMatchToken(str) {
  return String(str ?? "")
    .toLowerCase()
    .replace(/^(?:provinsi|kabupaten|kab\.?|kota|daerah istimewa|dki|di)\s+/i, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Mencocokkan pilihan Provinsi / Kabupaten-Kota Indonesia dengan daftar master
 * wilayah pemantauan HotMap dari database Supabase.
 */
export function findMatchingWilayah(wilayahList = [], { province, regency } = {}) {
  if (!Array.isArray(wilayahList) || wilayahList.length === 0) return null;

  const rawProv = province?.name ?? province?.rawName ?? "";
  const metaProv = !rawProv && province?.id ? findProvinceMeta(province.id) : null;
  const canonicalProv = canonicalizeProvinceName(rawProv || metaProv?.name || "");
  const provLower = canonicalProv.toLowerCase();

  const rawReg = String(regency?.name ?? regency?.rawName ?? "").trim();
  const regToken = normalizeMatchToken(rawReg);
  if (!provLower && !regToken) return null;

  let bestMatch = null;
  let bestScore = 0;

  for (const wilayah of wilayahList) {
    const canonicalWilayahProv = canonicalizeProvinceName(
      wilayah?.nama ?? wilayah?.nama_wilayah ?? ""
    );
    const wNamaLower = canonicalWilayahProv.toLowerCase();
    const wNamaToken = normalizeMatchToken(
      wilayah?.nama ?? wilayah?.nama_wilayah ?? ""
    );
    const rawWKab = String(
      wilayah?.kabupatenKota ?? wilayah?.kabupaten_kota ?? ""
    ).trim();
    const wKab = normalizeMatchToken(rawWKab);

    let score = 0;
    const provinceMatched = Boolean(
      provLower && wNamaLower && wNamaLower === provLower
    );

    if (provinceMatched) {
      score += 40;
    }

    if (regToken && (!provLower || provinceMatched)) {
      if (wKab) {
        if (wKab === regToken) {
          score += 100;
          if (rawWKab.toLowerCase() === rawReg.toLowerCase()) {
            score += 5;
          }
        } else if (wKab.includes(regToken) || regToken.includes(wKab)) {
          score += 70;
        }
      } else if (!provLower && wNamaToken) {
        if (wNamaToken === regToken) score += 80;
        else if (wNamaToken.includes(regToken) || regToken.includes(wNamaToken)) {
          score += 50;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = wilayah;
    }
  }

  return bestScore >= 40 ? bestMatch : null;
}

async function fetchRegionLevel(level, parentId = "") {
  const cleanParent = String(parentId ?? "").trim();
  const cacheKey = cleanParent
    ? `id_region:${level}:${cleanParent}`
    : `id_region:${level}`;

  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }

  const cached = readBrowserCache(cacheKey);
  if (Array.isArray(cached) && cached.length > 0) {
    memoryCache.set(cacheKey, cached);
    return cached;
  }

  if (inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey);
  }

  const params = new URLSearchParams({ level });
  if (cleanParent) {
    params.set("parentId", cleanParent);
  }

  const promise = (async () => {
    const res = await fetch(`/api/wilayah-indonesia?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      let message = "Gagal memuat data wilayah Indonesia.";
      try {
        const errBody = await res.json();
        if (errBody?.error) message = errBody.error;
      } catch {
        // Gunakan pesan default
      }
      throw new Error(message);
    }

    const raw = await res.json();
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.data)
      ? raw.data
      : [];

    const normalized = list
      .map((item) => {
        const id = String(item?.id ?? "").trim();
        const rawName = String(item?.name ?? "").trim();
        if (!id || !rawName) return null;
        return {
          id,
          name: normalizeRegionName(rawName),
          rawName,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name, "id"));

    if (normalized.length > 0) {
      memoryCache.set(cacheKey, normalized);
      writeBrowserCache(cacheKey, normalized, REGION_CACHE_TTL_MS);
    }

    return normalized;
  })();

  inflightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

export async function getProvinces() {
  return STATIC_PROVINCE_LIST;
}

export async function getRegencies(provinceId) {
  if (!provinceId) return [];
  return fetchRegionLevel("regencies", provinceId);
}

export async function getDistricts(regencyId) {
  if (!regencyId) return [];
  return fetchRegionLevel("districts", regencyId);
}

export async function getVillages(districtId) {
  if (!districtId) return [];
  return fetchRegionLevel("villages", districtId);
}
