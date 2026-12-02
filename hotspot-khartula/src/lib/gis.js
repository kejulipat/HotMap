/**
 * Utilitas GIS & spasial untuk HotMap (tanpa ketergantungan window/DOM agar aman di SSR & unit test).
 */

export const INDONESIA_CENTER = [-2.5, 118.0];
export const INDONESIA_DEFAULT_ZOOM = 5;

export const INDONESIA_BOUNDS = {
  minLat: -11.5,
  maxLat: 6.5,
  minLng: 94.5,
  maxLng: 142.0,
};

export const STATUS_PIN_COLORS = {
  menunggu_verifikasi: { fill: "#D9822B", ring: "rgba(217, 130, 43, 0.28)" },
  terverifikasi: { fill: "#2B7FD9", ring: "rgba(43, 127, 217, 0.28)" },
  ditangani: { fill: "#D9532B", ring: "rgba(217, 83, 43, 0.30)" },
  selesai: { fill: "#2E8555", ring: "rgba(46, 133, 85, 0.28)" },
  ditolak: { fill: "#7A8680", ring: "rgba(122, 134, 128, 0.28)" },
};

/** Status laporan yang sudah melalui tahap verifikasi untuk ditampilkan pada peta sebaran. */
export const VERIFIED_MAP_STATUSES = ["terverifikasi", "ditangani", "selesai"];

export function isVerifiedMapStatus(statusKey) {
  return VERIFIED_MAP_STATUSES.includes(statusKey);
}

export const PRIORITY_ANIMATION_META = {
  kritis: {
    key: "kritis",
    label: "Kritis",
    color: "#DC2626",
    strokeColor: "#B91C1C",
    ringClass: "hm-priority-pulse-kritis",
    sizePx: 44,
    weight: 4,
    zoneRadiusMeters: 18000,
  },
  tinggi: {
    key: "tinggi",
    label: "Tinggi",
    color: "#EA580C",
    strokeColor: "#C2410C",
    ringClass: "hm-priority-pulse-tinggi",
    sizePx: 38,
    weight: 3,
    zoneRadiusMeters: 12000,
  },
  sedang: {
    key: "sedang",
    label: "Sedang",
    color: "#D97706",
    strokeColor: "#B45309",
    ringClass: "hm-priority-pulse-sedang",
    sizePx: 32,
    weight: 2,
    zoneRadiusMeters: 7500,
  },
  rendah: {
    key: "rendah",
    label: "Rendah",
    color: "#2E8555",
    strokeColor: "#1F6B41",
    ringClass: "hm-priority-pulse-rendah",
    sizePx: 26,
    weight: 1,
    zoneRadiusMeters: 4000,
  },
};

export const PRIORITY_LEVEL_ORDER = ["kritis", "tinggi", "sedang", "rendah"];

export function normalizePriorityLevel(tingkatKeparahan) {
  if (!tingkatKeparahan) return "rendah";
  const key = String(tingkatKeparahan).toLowerCase().trim();
  return PRIORITY_ANIMATION_META[key] ? key : "rendah";
}

export function getPriorityAnimationMeta(tingkatKeparahan) {
  return PRIORITY_ANIMATION_META[normalizePriorityLevel(tingkatKeparahan)];
}

export const BASEMAP_LAYERS = {
  osm: {
    id: "osm",
    label: "Peta Jalan (OSM)",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    maxZoom: 19,
    maxNativeZoom: 19,
  },
  satellite: {
    id: "satellite",
    label: "Citra Satelit",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
    maxNativeZoom: 18,
  },
  topo: {
    id: "topo",
    label: "Topografi",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution:
      'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap (CC-BY-SA)',
    maxZoom: 17,
    maxNativeZoom: 17,
  },
};

export function isValidCoordinatePair(lat, lng) {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function isSentinelZeroCoordinate(lat, lng) {
  return Math.abs(lat) < 1e-9 && Math.abs(lng) < 1e-9;
}

export function isWithinIndonesiaBounds(lat, lng) {
  if (!isValidCoordinatePair(lat, lng)) return false;
  return (
    lat >= INDONESIA_BOUNDS.minLat &&
    lat <= INDONESIA_BOUNDS.maxLat &&
    lng >= INDONESIA_BOUNDS.minLng &&
    lng <= INDONESIA_BOUNDS.maxLng
  );
}

export function formatCoordinates(lat, lng, precision = 5) {
  if (!isValidCoordinatePair(lat, lng)) return "-";
  return `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`;
}

export function getGoogleMapsUrl(lat, lng) {
  if (!isValidCoordinatePair(lat, lng)) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function getOsmUrl(lat, lng, zoom = 14) {
  if (!isValidCoordinatePair(lat, lng)) return null;
  return `https://www.openstreetmap.org/?mlat=${encodeURIComponent(
    lat
  )}&mlon=${encodeURIComponent(lng)}#map=${zoom}/${lat}/${lng}`;
}

/**
 * Mengelompokkan laporan berkoordinat valid berdasarkan `wilayah` untuk
 * menghasilkan zona skala prioritas daerah (murni tanpa DOM/window agar aman di SSR & unit test).
 * Secara default hanya menghitung laporan aktif (bukan `selesai` dan bukan `ditolak`).
 */
export function computeRegionalPriorityZones(
  laporanList = [],
  { includeCompleted = false } = {}
) {
  if (!Array.isArray(laporanList) || laporanList.length === 0) return [];

  const groups = new Map();

  for (const item of laporanList) {
    if (!item || !isValidCoordinatePair(item.latitude, item.longitude)) {
      continue;
    }

    const status = item.statusKey;
    if (status === "ditolak") continue;
    if (!includeCompleted && status === "selesai") continue;

    const wilayahName =
      typeof item.wilayah === "string" && item.wilayah.trim()
        ? item.wilayah.trim()
        : "Indonesia";

    const isCompleted = status === "selesai";
    const level = isCompleted
      ? "rendah"
      : normalizePriorityLevel(item.tingkatKeparahan);
    const meta = PRIORITY_ANIMATION_META[level];

    let entry = groups.get(wilayahName);
    if (!entry) {
      entry = {
        wilayah: wilayahName,
        latSum: 0,
        lngSum: 0,
        count: 0,
        activeCount: 0,
        totalWeight: 0,
        maxWeight: 0,
        criticalCount: 0,
        highCount: 0,
      };
      groups.set(wilayahName, entry);
    }

    entry.latSum += item.latitude;
    entry.lngSum += item.longitude;
    entry.count += 1;
    if (!isCompleted) {
      entry.activeCount += 1;
      entry.totalWeight += meta.weight;
      if (meta.weight > entry.maxWeight) {
        entry.maxWeight = meta.weight;
      }
      if (level === "kritis") entry.criticalCount += 1;
      if (level === "tinggi") entry.highCount += 1;
    }
  }

  const zones = [];

  for (const entry of groups.values()) {
    let priorityKey = "rendah";
    if (
      entry.maxWeight >= 4 ||
      entry.totalWeight >= 10 ||
      entry.activeCount >= 5
    ) {
      priorityKey = "kritis";
    } else if (
      entry.maxWeight >= 3 ||
      entry.totalWeight >= 6 ||
      entry.activeCount >= 3
    ) {
      priorityKey = "tinggi";
    } else if (entry.maxWeight >= 2 || entry.activeCount >= 2) {
      priorityKey = "sedang";
    }

    const priorityMeta = PRIORITY_ANIMATION_META[priorityKey];
    const scaleFactor = 1 + Math.min(Math.max(entry.count - 1, 0), 5) * 0.14;
    const radiusMeters = Math.round(
      Math.min(priorityMeta.zoneRadiusMeters * scaleFactor, 32000)
    );

    zones.push({
      wilayah: entry.wilayah,
      lat: Number((entry.latSum / entry.count).toFixed(6)),
      lng: Number((entry.lngSum / entry.count).toFixed(6)),
      count: entry.count,
      activeCount: entry.activeCount,
      priorityKey,
      priorityMeta,
      weight: priorityMeta.weight,
      totalWeight: entry.totalWeight,
      radiusMeters,
      criticalCount: entry.criticalCount,
      highCount: entry.highCount,
    });
  }

  return zones.sort((a, b) => {
    if (b.weight !== a.weight) return b.weight - a.weight;
    if (b.count !== a.count) return b.count - a.count;
    return a.wilayah.localeCompare(b.wilayah);
  });
}
