import { NextResponse } from "next/server";

const ALLOWED_LEVELS = new Set([
  "provinces",
  "regencies",
  "districts",
  "villages",
]);

const PARENT_ID_PATTERN = /^[0-9.]+$/;
const FETCH_TIMEOUT_MS = 7000;

const EMSIFA_BASE = "https://www.emsifa.com/api-wilayah-indonesia/api";
const WILAYAH_ID_BASE = "https://wilayah.id/api";

/**
 * Fallback 38 provinsi resmi Republik Indonesia jika API eksternal sedang tidak dapat dijangkau
 * agar formulir pelaporan dan manajemen wilayah tetap dapat digunakan saat demo/offline.
 */
const FALLBACK_PROVINCES = [
  { id: "11", name: "ACEH" },
  { id: "12", name: "SUMATERA UTARA" },
  { id: "13", name: "SUMATERA BARAT" },
  { id: "14", name: "RIAU" },
  { id: "15", name: "JAMBI" },
  { id: "16", name: "SUMATERA SELATAN" },
  { id: "17", name: "BENGKULU" },
  { id: "18", name: "LAMPUNG" },
  { id: "19", name: "KEPULAUAN BANGKA BELITUNG" },
  { id: "21", name: "KEPULAUAN RIAU" },
  { id: "31", name: "DKI JAKARTA" },
  { id: "32", name: "JAWA BARAT" },
  { id: "33", name: "JAWA TENGAH" },
  { id: "34", name: "DI YOGYAKARTA" },
  { id: "35", name: "JAWA TIMUR" },
  { id: "36", name: "BANTEN" },
  { id: "51", name: "BALI" },
  { id: "52", name: "NUSA TENGGARA BARAT" },
  { id: "53", name: "NUSA TENGGARA TIMUR" },
  { id: "61", name: "KALIMANTAN BARAT" },
  { id: "62", name: "KALIMANTAN TENGAH" },
  { id: "63", name: "KALIMANTAN SELATAN" },
  { id: "64", name: "KALIMANTAN TIMUR" },
  { id: "65", name: "KALIMANTAN UTARA" },
  { id: "71", name: "SULAWESI UTARA" },
  { id: "72", name: "SULAWESI TENGAH" },
  { id: "73", name: "SULAWESI SELATAN" },
  { id: "74", name: "SULAWESI TENGGARA" },
  { id: "75", name: "GORONTALO" },
  { id: "76", name: "SULAWESI BARAT" },
  { id: "81", name: "MALUKU" },
  { id: "82", name: "MALUKU UTARA" },
  { id: "91", name: "PAPUA" },
  { id: "92", name: "PAPUA BARAT" },
  { id: "93", name: "PAPUA SELATAN" },
  { id: "94", name: "PAPUA TENGAH" },
  { id: "95", name: "PAPUA PEGUNUNGAN" },
  { id: "96", name: "PAPUA BARAT DAYA" },
];

function formatWilayahIdCode(level, rawParentId) {
  if (!rawParentId) return "";
  if (rawParentId.includes(".")) return rawParentId;
  const digits = rawParentId.replace(/\D/g, "");
  if (level === "regencies") return digits.slice(0, 2);
  if (level === "districts" && digits.length >= 4) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 4)}`;
  }
  if (level === "villages" && digits.length >= 6) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4, 6)}`;
  }
  return digits;
}

function formatEmsifaParentId(rawParentId) {
  return String(rawParentId ?? "").replace(/\./g, "");
}

function normalizeItems(rawPayload) {
  const list = Array.isArray(rawPayload)
    ? rawPayload
    : Array.isArray(rawPayload?.data)
    ? rawPayload.data
    : [];

  return list
    .map((item) => {
      const id = String(item?.id ?? item?.code ?? "").trim();
      const name = String(item?.name ?? item?.nama ?? "").trim();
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

  const emsifaPath =
    level === "provinces"
      ? `${EMSIFA_BASE}/provinces.json`
      : `${EMSIFA_BASE}/${level}/${encodeURIComponent(
          formatEmsifaParentId(parentId)
        )}.json`;

  const wilayahIdPath =
    level === "provinces"
      ? `${WILAYAH_ID_BASE}/provinces.json`
      : `${WILAYAH_ID_BASE}/${level}/${encodeURIComponent(
          formatWilayahIdCode(level, parentId)
        )}.json`;

  const cacheHeaders = {
    "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
  };

  // Sumber primer: emsifa api-wilayah-indonesia
  try {
    const primaryData = await fetchJsonWithTimeout(emsifaPath);
    const normalized = normalizeItems(primaryData);
    if (normalized.length > 0) {
      return NextResponse.json(normalized, {
        headers: { ...cacheHeaders, "X-Wilayah-Source": "emsifa" },
      });
    }
  } catch {
    // Lanjut ke sumber sekunder
  }

  // Sumber sekunder: wilayah.id
  try {
    const secondaryData = await fetchJsonWithTimeout(wilayahIdPath);
    const normalized = normalizeItems(secondaryData);
    if (normalized.length > 0) {
      return NextResponse.json(normalized, {
        headers: { ...cacheHeaders, "X-Wilayah-Source": "wilayah.id" },
      });
    }
  } catch {
    // Lanjut ke fallback offline bila level provinces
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
