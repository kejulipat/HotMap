/**
 * Utilitas pemformatan & konstanta status yang 100% aman untuk Client & Server Components
 * (tanpa import Supabase, Storage, atau Next.js server cache).
 */

export const STATUS_META = {
  menunggu_verifikasi: {
    label: "Menunggu verifikasi",
    dotColor: "bg-[#D9822B]",
    badgeBg: "bg-[#FEF5E7]",
    badgeText: "text-[#B5651D]",
    pinRing: "ring-[#D9822B]/30",
    pinBg: "bg-[#D9822B]",
  },
  terverifikasi: {
    label: "Terverifikasi",
    dotColor: "bg-[#2B7FD9]",
    badgeBg: "bg-[#EBF4FF]",
    badgeText: "text-[#1E62B5]",
    pinRing: "ring-[#2B7FD9]/30",
    pinBg: "bg-[#2B7FD9]",
  },
  ditangani: {
    label: "Ditangani",
    dotColor: "bg-[#D9532B]",
    badgeBg: "bg-[#FDEEE9]",
    badgeText: "text-[#B83E1B]",
    pinRing: "ring-[#D9532B]/30",
    pinBg: "bg-[#D9532B]",
  },
  selesai: {
    label: "Selesai",
    dotColor: "bg-[#2E8555]",
    badgeBg: "bg-[#EAF5EE]",
    badgeText: "text-[#1F6B41]",
    pinRing: "ring-[#2E8555]/30",
    pinBg: "bg-[#2E8555]",
  },
  ditolak: {
    label: "Ditolak",
    dotColor: "bg-[#7A8680]",
    badgeBg: "bg-[#F0F2F0]",
    badgeText: "text-[#525E58]",
    pinRing: "ring-[#7A8680]/30",
    pinBg: "bg-[#7A8680]",
  },
};

export const SUMMARY_CARDS = [
  { key: "semua", label: "Total laporan", dotColor: "bg-[#52D19C]" },
  {
    key: "menunggu_verifikasi",
    label: "Menunggu verifikasi",
    dotColor: "bg-[#D9822B]",
  },
  { key: "terverifikasi", label: "Terverifikasi", dotColor: "bg-[#2B7FD9]" },
  { key: "ditangani", label: "Ditangani", dotColor: "bg-[#D9532B]" },
  { key: "selesai", label: "Selesai", dotColor: "bg-[#2E8555]" },
  { key: "ditolak", label: "Ditolak", dotColor: "bg-[#7A8680]" },
];

const JAKARTA_DATE_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function normalizeStatusKey(rawStatus) {
  if (!rawStatus) return "menunggu_verifikasi";
  const s = String(rawStatus).toLowerCase().trim().replace(/[\s-]+/g, "_");
  if (
    s.includes("belum") ||
    s.includes("tidak_terverifikasi") ||
    s === "unverified" ||
    s.includes("menunggu") ||
    s.includes("pending") ||
    s === "baru"
  ) {
    return "menunggu_verifikasi";
  }
  if (s.includes("terverifikasi") || s === "verified" || s === "valid") {
    return "terverifikasi";
  }
  if (s.includes("ditangani") || s.includes("proses") || s === "in_progress") {
    return "ditangani";
  }
  if (s.includes("selesai") || s === "done" || s === "resolved") {
    return "selesai";
  }
  if (s.includes("ditolak") || s === "rejected") {
    return "ditolak";
  }
  return "menunggu_verifikasi";
}

export function normalizeDate(rawDate) {
  if (!rawDate) return "";
  const str = String(rawDate).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  return Number.isNaN(d.getTime())
    ? str.slice(0, 10)
    : JAKARTA_DATE_FORMAT.format(d);
}

export function parseCoord(val) {
  if (val === null || val === undefined || typeof val === "boolean") {
    return null;
  }
  if (typeof val === "string" && val.trim() === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(val) {
  return typeof val === "string" && UUID_REGEX.test(val.trim());
}

export function normalizeLuas(row) {
  const val = row?.estimasi_luas ?? row?.luas ?? null;
  if (val === null || val === undefined || val === "") return "-";
  const str = String(val).trim();
  return str.toLowerCase().includes("ha") ? str : `${str} ha`;
}

export function formatDate(dateStr, month = "long") {
  if (!dateStr) return "-";
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const date = new Date(isDateOnly ? `${dateStr}T00:00:00+07:00` : dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month,
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function computeStatusCounts(laporanList = []) {
  const counts = {
    semua: laporanList.length,
    menunggu_verifikasi: 0,
    terverifikasi: 0,
    ditangani: 0,
    selesai: 0,
    ditolak: 0,
  };
  for (const item of laporanList) {
    if (counts[item.statusKey] !== undefined) {
      counts[item.statusKey] += 1;
    }
  }
  return counts;
}
