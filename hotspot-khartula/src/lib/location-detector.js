"use client";

import { isSentinelZeroCoordinate, isValidCoordinatePair } from "@/lib/gis";

const IP_PROVIDERS = [
  {
    name: "ipwho.is",
    url: "https://ipwho.is/",
    parse(data) {
      if (!data || data.success === false) return null;
      const lat = Number(data.latitude);
      const lng = Number(data.longitude);
      if (!isValidCoordinatePair(lat, lng) || isSentinelZeroCoordinate(lat, lng)) {
        return null;
      }
      return {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        city: typeof data.city === "string" && data.city.trim() ? data.city.trim() : null,
        region:
          typeof data.region === "string" && data.region.trim()
            ? data.region.trim()
            : null,
      };
    },
  },
  {
    name: "geojs.io",
    url: "https://get.geojs.io/v1/ip/geo.json",
    parse(data) {
      if (!data) return null;
      const lat = Number(data.latitude);
      const lng = Number(data.longitude);
      if (!isValidCoordinatePair(lat, lng) || isSentinelZeroCoordinate(lat, lng)) {
        return null;
      }
      return {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        city: typeof data.city === "string" && data.city.trim() ? data.city.trim() : null,
        region:
          typeof data.region === "string" && data.region.trim()
            ? data.region.trim()
            : null,
      };
    },
  },
];

/**
 * Memeriksa status izin geolocation browser secara aman.
 * Mengembalikan "granted" | "denied" | "prompt" | "unsupported".
 */
export async function checkGeolocationPermission() {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return "unsupported";
  }

  try {
    if (navigator.permissions && typeof navigator.permissions.query === "function") {
      const status = await navigator.permissions.query({ name: "geolocation" });
      if (
        status?.state === "granted" ||
        status?.state === "denied" ||
        status?.state === "prompt"
      ) {
        return status.state;
      }
    }
  } catch {
    // Beberapa browser (mis. Safari lama / mode privasi) tidak mendukung query geolocation
  }

  return "prompt";
}

function getBrowserPosition(options) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      const err = new Error("Browser tidak mendukung Geolocation.");
      err.code = 0;
      reject(err);
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

async function fetchWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function detectViaIpFallback(timeoutMs = 6000, fallbackReason = null) {
  let lastError = null;

  for (const provider of IP_PROVIDERS) {
    try {
      const raw = await fetchWithTimeout(provider.url, timeoutMs);
      const parsed = provider.parse(raw);
      if (parsed) {
        return {
          lat: parsed.lat,
          lng: parsed.lng,
          accuracy: null,
          city: parsed.city,
          region: parsed.region,
          source: "ip",
          label: "Estimasi IP & WiFi",
          provider: provider.name,
          fallbackReason,
        };
      }
    } catch (err) {
      lastError = err;
    }
  }

  const error = new Error(
    "Gagal mendeteksi lokasi dari GPS, WiFi, maupun layanan estimasi IP. Silakan klik titik langsung pada peta."
  );
  error.cause = lastError;
  throw error;
}

/**
 * Deteksi lokasi progresif 3-tahap:
 * 1. GPS Perangkat (enableHighAccuracy: true, timeout 7.5 detik)
 * 2. Jaringan WiFi / OS (enableHighAccuracy: false, timeout 6.5 detik)
 * 3. Estimasi IP & WiFi (ipwho.is -> geojs.io, timeout 6 detik)
 */
export async function detectLocationProgressive({
  mode = "auto",
  onStageChange = null,
} = {}) {
  if (mode === "ip") {
    onStageChange?.("ip", "Mengestimasi lokasi melalui IP & jaringan WiFi...");
    return detectViaIpFallback(6000, "manual_ip");
  }

  let fallbackReason = "gps_unavailable";

  if (typeof navigator !== "undefined" && navigator.geolocation) {
    // Tahap 1: GPS akurasi tinggi
    try {
      onStageChange?.("gps", "Tahap 1/3: Mencari sinyal GPS perangkat...");
      const pos = await getBrowserPosition({
        enableHighAccuracy: true,
        timeout: 7500,
        maximumAge: 15000,
      });
      const lat = Number(pos.coords.latitude);
      const lng = Number(pos.coords.longitude);
      if (isValidCoordinatePair(lat, lng) && !isSentinelZeroCoordinate(lat, lng)) {
        const rawAcc = Number(pos.coords.accuracy);
        return {
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          accuracy: Number.isFinite(rawAcc) && rawAcc > 0 ? Math.round(rawAcc) : null,
          city: null,
          region: null,
          source: "gps",
          label: "GPS Perangkat",
          fallbackReason: null,
        };
      }
    } catch (err) {
      if (err?.code === 1) {
        // Pengguna menolak izin GPS browser -> langsung lanjut ke IP fallback
        fallbackReason = "permission_denied";
        onStageChange?.(
          "ip",
          "Izin GPS ditolak. Beralih ke estimasi lokasi berbasis IP..."
        );
        return detectViaIpFallback(6000, fallbackReason);
      }

      // Tahap 2: Jaringan WiFi / OS (tanpa high accuracy)
      try {
        onStageChange?.(
          "wifi",
          "Tahap 2/3: Sinyal GPS lemah, mencoba lokasi via Jaringan WiFi / OS..."
        );
        const pos = await getBrowserPosition({
          enableHighAccuracy: false,
          timeout: 6500,
          maximumAge: 60000,
        });
        const lat = Number(pos.coords.latitude);
        const lng = Number(pos.coords.longitude);
        if (isValidCoordinatePair(lat, lng) && !isSentinelZeroCoordinate(lat, lng)) {
          const rawAcc = Number(pos.coords.accuracy);
          return {
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
            accuracy: Number.isFinite(rawAcc) && rawAcc > 0 ? Math.round(rawAcc) : null,
            city: null,
            region: null,
            source: "wifi",
            label: "Jaringan WiFi / OS",
            fallbackReason: null,
          };
        }
      } catch (wifiErr) {
        if (wifiErr?.code === 1) {
          fallbackReason = "permission_denied";
        }
      }
    }
  } else {
    fallbackReason = "unsupported";
  }

  // Tahap 3: IP Geolocation Fallback
  onStageChange?.(
    "ip",
    "Tahap 3/3: Menggunakan estimasi lokasi berbasis IP & WiFi..."
  );
  return detectViaIpFallback(6000, fallbackReason);
}
