import { NextResponse } from "next/server";
import {
  getDistricts,
  getProvinces,
  getRegencies,
  getVillages,
} from "idn-area-data";
import {
  INDONESIA_PROVINCES,
  canonicalizeProvinceName,
} from "@/lib/indonesia-provinces";

const ALLOWED_LEVELS = new Set([
  "provinces",
  "regencies",
  "districts",
  "villages",
]);

const PARENT_ID_PATTERN = /^[0-9.]+$/;
const FETCH_TIMEOUT_MS = 7000;

const WILAYAH_ID_BASE = "https://wilayah.id/api";

const OFFLINE_CACHE_HEADERS = {
  "Cache-Control":
    "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
};

/**
 * Fallback darurat 38 provinsi resmi Republik Indonesia jika `idn-area-data`
 * dan API eksternal sama-sama gagal diakses.
 */
const FALLBACK_PROVINCES = INDONESIA_PROVINCES.map((prov) => ({
  id: prov.code,
  name: prov.name,
}));

// Cache module-level malas (lazy) per server instance agar lookup berulang ~0ms
let provincesCachePromise = null;
let regenciesByProvPromise = null;
let districtsByRegPromise = null;
let villagesByDistPromise = null;

function normalizeParentCode(level, rawParentId) {
  const digits = String(rawParentId ?? "").replace(/\D/g, "");
  if (level === "regencies" && digits.length === 2) {
    return digits;
  }
  if (level === "districts" && digits.length === 4) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 4)}`;
  }
  if (level === "villages" && digits.length === 6) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4, 6)}`;
  }
  return "";
}

function appendToGroupMap(map, key, item) {
  if (!key) return;
  let bucket = map.get(key);
  if (!bucket) {
    bucket = [];
    map.set(key, bucket);
  }
  bucket.push(item);
}

function getCachedProvinces() {
  if (!provincesCachePromise) {
    provincesCachePromise = getProvinces()
      .then((rows) =>
        (Array.isArray(rows) ? rows : [])
          .map((item) => {
            const id = String(item?.code ?? "").trim();
            const name = canonicalizeProvinceName(item?.name ?? "");
            if (!id || !name) return null;
            return { id, name };
          })
          .filter(Boolean)
      )
      .catch((err) => {
        provincesCachePromise = null;
        throw err;
      });
  }
  return provincesCachePromise;
}

function getCachedRegenciesMap() {
  if (!regenciesByProvPromise) {
    regenciesByProvPromise = getRegencies()
      .then((rows) => {
        const map = new Map();
        for (const item of Array.isArray(rows) ? rows : []) {
          const id = String(item?.code ?? "").trim();
          const name = String(item?.name ?? "").trim();
          const parentKey = String(item?.province_code ?? "").trim();
          if (id && name && parentKey) {
            appendToGroupMap(map, parentKey, { id, name });
          }
        }
        return map;
      })
      .catch((err) => {
        regenciesByProvPromise = null;
        throw err;
      });
  }
  return regenciesByProvPromise;
}

function getCachedDistrictsMap() {
  if (!districtsByRegPromise) {
    districtsByRegPromise = getDistricts()
      .then((rows) => {
        const map = new Map();
        for (const item of Array.isArray(rows) ? rows : []) {
          const id = String(item?.code ?? "").trim();
          const name = String(item?.name ?? "").trim();
          const parentKey = String(item?.regency_code ?? "").trim();
          if (id && name && parentKey) {
            appendToGroupMap(map, parentKey, { id, name });
          }
        }
        return map;
      })
      .catch((err) => {
        districtsByRegPromise = null;
        throw err;
      });
  }
  return districtsByRegPromise;
}

function getCachedVillagesMap() {
  if (!villagesByDistPromise) {
    villagesByDistPromise = getVillages()
      .then((rows) => {
        const map = new Map();
        for (const item of Array.isArray(rows) ? rows : []) {
          const id = String(item?.code ?? "").trim();
          const name = String(item?.name ?? "").trim();
          const parentKey = String(item?.district_code ?? "").trim();
          if (id && name && parentKey) {
            appendToGroupMap(map, parentKey, { id, name });
          }
        }
        return map;
      })
      .catch((err) => {
        villagesByDistPromise = null;
        throw err;
      });
  }
  return villagesByDistPromise;
}

async function queryIdnAreaData(level, parentId) {
  if (level === "provinces") {
    const provinces = await getCachedProvinces();
    return provinces.length > 0 ? provinces : null;
  }

  const normalizedParent = normalizeParentCode(level, parentId);
  const map =
    level === "regencies"
      ? await getCachedRegenciesMap()
      : level === "districts"
      ? await getCachedDistrictsMap()
      : await getCachedVillagesMap();

  if (map.size === 0) return null;
  if (!normalizedParent) return [];
  return map.get(normalizedParent) ?? [];
}

function formatWilayahIdCode(level, rawParentId) {
  const normalized = normalizeParentCode(level, rawParentId);
  if (normalized) return normalized;
  if (!rawParentId) return "";
  if (rawParentId.includes(".")) return rawParentId;
  return String(rawParentId).replace(/\D/g, "");
}

function normalizeItems(rawPayload, isProvince = false) {
  const list = Array.isArray(rawPayload)
    ? rawPayload
    : Array.isArray(rawPayload?.data)
    ? rawPayload.data
    : [];

  return list
    .map((item) => {
      const id = String(item?.id ?? item?.code ?? "").trim();
      const rawName = String(item?.name ?? item?.nama ?? "").trim();
      const name = isProvince ? canonicalizeProvinceName(rawName) : rawName;
      if (!id || !name) return null;
      return { id, name };
    })
    .filter(Boolean);
}

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 86400 },
      headers: {
        Accept: "application/json",
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const level = String(searchParams.get("level") ?? "")
    .trim()
    .toLowerCase();
  const parentId = String(searchParams.get("parentId") ?? "").trim();

  if (!ALLOWED_LEVELS.has(level)) {
    return NextResponse.json(
      {
        error:
          "Parameter level tidak valid. Gunakan provinces, regencies, districts, atau villages.",
      },
      { status: 400 }
    );
  }

  if (level !== "provinces") {
    if (!parentId || parentId.length > 20 || !PARENT_ID_PATTERN.test(parentId)) {
      return NextResponse.json(
        { error: "Parameter parentId wajib berupa angka/titik yang valid." },
        { status: 400 }
      );
    }
  } else if (parentId && (!PARENT_ID_PATTERN.test(parentId) || parentId.length > 20)) {
    return NextResponse.json(
      { error: "Parameter parentId tidak valid." },
      { status: 400 }
    );
  }

  // Sumber primer offline-first: idn-area-data
  try {
    const localData = await queryIdnAreaData(level, parentId);
    if (Array.isArray(localData)) {
      return NextResponse.json(localData, {
        headers: {
          ...OFFLINE_CACHE_HEADERS,
          "X-Wilayah-Source": "idn-area-data",
        },
      });
    }
  } catch {
    // Lanjut ke fallback darurat wilayah.id
  }

  // Fallback darurat: wilayah.id
  const wilayahIdPath =
    level === "provinces"
      ? `${WILAYAH_ID_BASE}/provinces.json`
      : `${WILAYAH_ID_BASE}/${level}/${encodeURIComponent(
          formatWilayahIdCode(level, parentId)
        )}.json`;

  try {
    const secondaryData = await fetchJsonWithTimeout(wilayahIdPath);
    const normalized = normalizeItems(secondaryData, level === "provinces");
    if (normalized.length > 0) {
      return NextResponse.json(normalized, {
        headers: {
          ...OFFLINE_CACHE_HEADERS,
          "X-Wilayah-Source": "wilayah.id",
        },
      });
    }
  } catch {
    // Lanjut ke fallback statis jika level provinces
  }

  if (level === "provinces") {
    return NextResponse.json(FALLBACK_PROVINCES, {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "X-Wilayah-Source": "fallback-static",
      },
    });
  }

  return NextResponse.json(
    {
      error:
        "Layanan data wilayah Indonesia sedang tidak dapat dijangkau. Anda tetap dapat mengisi alamat secara manual.",
    },
    { status: 502 }
  );
}
