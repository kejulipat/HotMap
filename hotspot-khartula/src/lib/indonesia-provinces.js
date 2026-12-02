/**
 * Metadata resmi 38 Provinsi Indonesia (BPS / Kemendagri) beserta koordinat pusat ibu kota provinsi
 * dan bounding box (`[[south, west], [north, east]]`) yang diturunkan dari batas poligon TopoJSON.
 * 100% client-safe dan tanpa dependensi eksternal.
 */

export const INDONESIA_PROVINCES = [
  {
    code: "11",
    name: "Aceh",
    defaultKabupatenKota: "Kota Banda Aceh",
    centerLat: 5.5483,
    centerLng: 95.3238,
    bounds: [[2.0554, 95.1935], [5.9071, 98.2872]],
  },
  {
    code: "12",
    name: "Sumatera Utara",
    defaultKabupatenKota: "Kota Medan",
    centerLat: 3.5952,
    centerLng: 98.6722,
    bounds: [[-0.5465, 97.0589], [4.2899, 100.4345]],
  },
  {
    code: "13",
    name: "Sumatera Barat",
    defaultKabupatenKota: "Kota Padang",
    centerLat: -0.9471,
    centerLng: 100.4172,
    bounds: [[-3.3471, 98.5965], [0.8905, 101.8839]],
  },
  {
    code: "14",
    name: "Riau",
    defaultKabupatenKota: "Kota Pekanbaru",
    centerLat: 0.5071,
    centerLng: 101.4478,
    bounds: [[-1.1242, 100.0534], [2.5477, 103.809]],
  },
  {
    code: "15",
    name: "Jambi",
    defaultKabupatenKota: "Kota Jambi",
    centerLat: -1.6101,
    centerLng: 103.6131,
    bounds: [[-2.7685, 101.1345], [-0.7317, 104.491]],
  },
  {
    code: "16",
    name: "Sumatera Selatan",
    defaultKabupatenKota: "Kota Palembang",
    centerLat: -2.9761,
    centerLng: 104.7754,
    bounds: [[-4.9174, 102.0639], [-1.6293, 106.0967]],
  },
  {
    code: "17",
    name: "Bengkulu",
    defaultKabupatenKota: "Kota Bengkulu",
    centerLat: -3.7928,
    centerLng: 102.2608,
    bounds: [[-5.4855, 101.0224], [-2.2887, 103.7905]],
  },
  {
    code: "18",
    name: "Lampung",
    defaultKabupatenKota: "Kota Bandar Lampung",
    centerLat: -5.4292,
    centerLng: 105.261,
    bounds: [[-5.9431, 103.596], [-3.7326, 105.9128]],
  },
  {
    code: "19",
    name: "Kepulauan Bangka Belitung",
    defaultKabupatenKota: "Kota Pangkalpinang",
    centerLat: -2.1316,
    centerLng: 106.1169,
    bounds: [[-3.2714, 105.1087], [-1.5018, 108.2942]],
  },
  {
    code: "21",
    name: "Kepulauan Riau",
    defaultKabupatenKota: "Kota Tanjungpinang",
    centerLat: 0.9188,
    centerLng: 104.4666,
    bounds: [[-0.6839, 103.3277], [4.2305, 109.1166]],
  },
  {
    code: "31",
    name: "DKI Jakarta",
    defaultKabupatenKota: "Kota Jakarta Pusat",
    centerLat: -6.1862,
    centerLng: 106.8341,
    bounds: [[-6.3503, 106.6868], [-6.0896, 106.97]],
  },
  {
    code: "32",
    name: "Jawa Barat",
    defaultKabupatenKota: "Kota Bandung",
    centerLat: -6.9175,
    centerLng: 107.6191,
    bounds: [[-7.8183, 106.3706], [-5.9206, 108.8308]],
  },
  {
    code: "33",
    name: "Jawa Tengah",
    defaultKabupatenKota: "Kota Semarang",
    centerLat: -6.9667,
    centerLng: 110.4167,
    bounds: [[-8.2113, 108.5566], [-6.4044, 111.6914]],
  },
  {
    code: "34",
    name: "DI Yogyakarta",
    defaultKabupatenKota: "Kota Yogyakarta",
    centerLat: -7.7956,
    centerLng: 110.3695,
    bounds: [[-8.2031, 110.0035], [-7.5412, 110.8349]],
  },
  {
    code: "35",
    name: "Jawa Timur",
    defaultKabupatenKota: "Kota Surabaya",
    centerLat: -7.2575,
    centerLng: 112.7521,
    bounds: [[-8.7504, 110.9001], [-5.7371, 115.9018]],
  },
  {
    code: "36",
    name: "Banten",
    defaultKabupatenKota: "Kota Serang",
    centerLat: -6.12,
    centerLng: 106.1503,
    bounds: [[-6.9785, 105.1207], [-5.891, 106.7799]],
  },
  {
    code: "51",
    name: "Bali",
    defaultKabupatenKota: "Kota Denpasar",
    centerLat: -8.6705,
    centerLng: 115.2126,
    bounds: [[-8.8489, 114.4388], [-8.0616, 115.7104]],
  },
  {
    code: "52",
    name: "Nusa Tenggara Barat",
    defaultKabupatenKota: "Kota Mataram",
    centerLat: -8.5833,
    centerLng: 116.1167,
    bounds: [[-9.1042, 115.8235], [-8.0801, 119.1845]],
  },
  {
    code: "53",
    name: "Nusa Tenggara Timur",
    defaultKabupatenKota: "Kota Kupang",
    centerLat: -10.1772,
    centerLng: 123.607,
    bounds: [[-10.9302, 118.9273], [-8.0635, 125.1809]],
  },
  {
    code: "61",
    name: "Kalimantan Barat",
    defaultKabupatenKota: "Kota Pontianak",
    centerLat: -0.0263,
    centerLng: 109.3425,
    bounds: [[-3.0292, 108.7993], [2.065, 114.2055]],
  },
  {
    code: "62",
    name: "Kalimantan Tengah",
    defaultKabupatenKota: "Kota Palangka Raya",
    centerLat: -2.2136,
    centerLng: 113.9108,
    bounds: [[-3.539, 110.7332], [0.7317, 115.842]],
  },
  {
    code: "63",
    name: "Kalimantan Selatan",
    defaultKabupatenKota: "Kota Banjarbaru",
    centerLat: -3.4423,
    centerLng: 114.8326,
    bounds: [[-4.1747, 114.352], [-1.3126, 116.5553]],
  },
  {
    code: "64",
    name: "Kalimantan Timur",
    defaultKabupatenKota: "Kota Samarinda",
    centerLat: -0.5022,
    centerLng: 117.1536,
    bounds: [[-2.4088, 113.8418], [2.5647, 118.9865]],
  },
  {
    code: "65",
    name: "Kalimantan Utara",
    defaultKabupatenKota: "Kabupaten Bulungan",
    centerLat: 2.8375,
    centerLng: 117.3653,
    bounds: [[1.1179, 114.5652], [4.3915, 117.9882]],
  },
  {
    code: "71",
    name: "Sulawesi Utara",
    defaultKabupatenKota: "Kota Manado",
    centerLat: 1.4748,
    centerLng: 124.8421,
    bounds: [[0.3203, 123.1215], [4.5436, 126.9112]],
  },
  {
    code: "72",
    name: "Sulawesi Tengah",
    defaultKabupatenKota: "Kota Palu",
    centerLat: -0.8917,
    centerLng: 119.8707,
    bounds: [[-3.6116, 119.4275], [1.3557, 123.6125]],
  },
  {
    code: "73",
    name: "Sulawesi Selatan",
    defaultKabupatenKota: "Kota Makassar",
    centerLat: -5.1477,
    centerLng: 119.4327,
    bounds: [[-7.3974, 119.3542], [-1.948, 121.7841]],
  },
  {
    code: "74",
    name: "Sulawesi Tenggara",
    defaultKabupatenKota: "Kota Kendari",
    centerLat: -3.9985,
    centerLng: 122.5129,
    bounds: [[-5.7781, 120.8645], [-2.7733, 123.996]],
  },
  {
    code: "75",
    name: "Gorontalo",
    defaultKabupatenKota: "Kota Gorontalo",
    centerLat: 0.5435,
    centerLng: 123.0568,
    bounds: [[0.3203, 121.1657], [1.0386, 123.5332]],
  },
  {
    code: "76",
    name: "Sulawesi Barat",
    defaultKabupatenKota: "Kabupaten Mamuju",
    centerLat: -2.6775,
    centerLng: 118.887,
    bounds: [[-3.5631, 118.7572], [-0.8495, 119.872]],
  },
  {
    code: "81",
    name: "Maluku",
    defaultKabupatenKota: "Kota Ambon",
    centerLat: -3.6954,
    centerLng: 128.1814,
    bounds: [[-8.3447, 125.8074], [-2.7739, 134.8738]],
  },
  {
    code: "82",
    name: "Maluku Utara",
    defaultKabupatenKota: "Kota Sofifi",
    centerLat: 0.735,
    centerLng: 127.56,
    bounds: [[-2.4409, 124.3373], [2.6452, 128.8688]],
  },
  {
    code: "91",
    name: "Papua",
    defaultKabupatenKota: "Kota Jayapura",
    centerLat: -2.5916,
    centerLng: 140.669,
    bounds: [[-4.1142, 134.7944], [-0.6302, 141.0013]],
  },
  {
    code: "92",
    name: "Papua Barat",
    defaultKabupatenKota: "Kabupaten Manokwari",
    centerLat: -0.8615,
    centerLng: 134.062,
    bounds: [[-4.2525, 131.9514], [-0.7199, 135.1978]],
  },
  {
    code: "93",
    name: "Papua Selatan",
    defaultKabupatenKota: "Kabupaten Merauke",
    centerLat: -8.4932,
    centerLng: 140.4018,
    bounds: [[-9.1255, 137.6406], [-4.5668, 141.02]],
  },
  {
    code: "94",
    name: "Papua Tengah",
    defaultKabupatenKota: "Kabupaten Nabire",
    centerLat: -3.3667,
    centerLng: 135.5,
    bounds: [[-5.2177, 134.5855], [-2.7059, 138.3539]],
  },
  {
    code: "95",
    name: "Papua Pegunungan",
    defaultKabupatenKota: "Kabupaten Jayawijaya",
    centerLat: -4.0833,
    centerLng: 138.95,
    bounds: [[-5.3444, 137.7336], [-2.9374, 141.0012]],
  },
  {
    code: "96",
    name: "Papua Barat Daya",
    defaultKabupatenKota: "Kota Sorong",
    centerLat: -0.8762,
    centerLng: 131.2558,
    bounds: [[-2.2837, 129.7304], [-0.0061, 133.4858]],
  },
];

const ALIAS_TO_CANONICAL = new Map([
  ["daerah khusus ibukota jakarta", "DKI Jakarta"],
  ["dki jakarta", "DKI Jakarta"],
  ["jakarta", "DKI Jakarta"],
  ["daerah istimewa yogyakarta", "DI Yogyakarta"],
  ["di yogyakarta", "DI Yogyakarta"],
  ["diy", "DI Yogyakarta"],
  ["yogyakarta", "DI Yogyakarta"],
  ["nanggroe aceh darussalam", "Aceh"],
  ["nad", "Aceh"],
  ["bangka belitung", "Kepulauan Bangka Belitung"],
  ["kep bangka belitung", "Kepulauan Bangka Belitung"],
  ["kepri", "Kepulauan Riau"],
  ["kep riau", "Kepulauan Riau"],
  ["ntb", "Nusa Tenggara Barat"],
  ["ntt", "Nusa Tenggara Timur"],
]);

const PROVINCE_BY_CODE = new Map();
const PROVINCE_BY_LOWER_NAME = new Map();

for (const prov of INDONESIA_PROVINCES) {
  PROVINCE_BY_CODE.set(prov.code, prov);
  PROVINCE_BY_LOWER_NAME.set(prov.name.toLowerCase(), prov);
}

/**
 * Mengubah variasi penamaan provinsi (mis. "PROVINSI RIAU", "DAERAH ISTIMEWA YOGYAKARTA",
 * "Daerah Khusus Ibukota Jakarta") menjadi nama kanonik HotMap.
 */
export function canonicalizeProvinceName(rawName) {
  const cleaned = String(rawName ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^PROVINSI\s+/i, "")
    .replace(/^PROPINSI\s+/i, "");

  if (!cleaned) return "";

  const lower = cleaned.toLowerCase();
  if (ALIAS_TO_CANONICAL.has(lower)) {
    return ALIAS_TO_CANONICAL.get(lower);
  }

  const exact = PROVINCE_BY_LOWER_NAME.get(lower);
  if (exact) {
    return exact.name;
  }

  return cleaned;
}

/**
 * Mencari metadata provinsi (kode, nama kanonik, koordinat pusat, bounding box)
 * berdasarkan kode BPS (`"14"`) atau nama provinsi (`"Riau"`, `"DI Yogyakarta"`, dll.).
 */
export function findProvinceMeta(nameOrCode) {
  const raw = String(nameOrCode ?? "").trim();
  if (!raw) return null;

  if (PROVINCE_BY_CODE.has(raw)) {
    return PROVINCE_BY_CODE.get(raw);
  }

  const canonical = canonicalizeProvinceName(raw);
  return PROVINCE_BY_LOWER_NAME.get(canonical.toLowerCase()) ?? null;
}

export const INDONESIA_PROVINCE_NAMES = [...INDONESIA_PROVINCES]
  .map((p) => p.name)
  .sort((a, b) => a.localeCompare(b, "id"));
