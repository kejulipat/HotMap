-- =============================================================================
-- Seed 002 (Fase 2+): Data Master Wilayah Pemantauan Karhutla Indonesia (38 Provinsi)
-- =============================================================================
-- STATUS: IDEMPOTEN (`ON CONFLICT DO NOTHING`)
-- Catatan:
--   - Mempertahankan 12 wilayah operasional awal beserta UUID-nya.
--   - Melengkapi seluruh 38 provinsi resmi Republik Indonesia agar pelaporan dan
--     pemetaan wilayah mencakup seluruh Indonesia tanpa celah provinsi.
--   - Seluruh koordinat `center_lat`, `center_lng` berada dalam batas geografis
--     wilayah Indonesia (lat: -11.5..6.5, lng: 94.5..142.0).
-- =============================================================================

INSERT INTO public.wilayah (nama_wilayah, kabupaten_kota, center_lat, center_lng)
VALUES
  ('Riau', 'Kabupaten Pelalawan', 0.2082, 102.1654),
  ('Riau', 'Kota Dumai', 1.6671, 101.4432),
  ('Jambi', 'Kabupaten Muaro Jambi', -1.5523, 103.8216),
  ('Sumatera Selatan', 'Kabupaten Ogan Komering Ilir', -3.3667, 105.0500),
  ('Kalimantan Barat', 'Kabupaten Kubu Raya', -0.2564, 109.4063),
  ('Kalimantan Tengah', 'Kota Palangka Raya', -2.2136, 113.9108),
  ('Kalimantan Tengah', 'Kabupaten Pulang Pisau', -2.7591, 114.2520),
  ('Kalimantan Selatan', 'Kota Banjarbaru', -3.4423, 114.8326),
  ('Kalimantan Timur', 'Kabupaten Kutai Kartanegara', -0.4402, 116.9814),
  ('Sulawesi Selatan', 'Kabupaten Gowa', -5.3167, 119.7500),
  ('Nusa Tenggara Timur', 'Kabupaten Sumba Timur', -9.8833, 120.2667),
  ('Papua Selatan', 'Kabupaten Merauke', -8.4932, 140.4018),
  ('Aceh', 'Kota Banda Aceh', 5.5483, 95.3238),
  ('Sumatera Utara', 'Kota Medan', 3.5952, 98.6722),
  ('Sumatera Barat', 'Kota Padang', -0.9471, 100.4172),
  ('Bengkulu', 'Kota Bengkulu', -3.7928, 102.2608),
  ('Lampung', 'Kota Bandar Lampung', -5.4292, 105.2610),
  ('Kepulauan Bangka Belitung', 'Kota Pangkalpinang', -2.1316, 106.1169),
  ('Kepulauan Riau', 'Kota Tanjungpinang', 0.9188, 104.4666),
  ('DKI Jakarta', 'Kota Jakarta Pusat', -6.1862, 106.8341),
  ('Jawa Barat', 'Kota Bandung', -6.9175, 107.6191),
  ('Jawa Tengah', 'Kota Semarang', -6.9667, 110.4167),
  ('DI Yogyakarta', 'Kota Yogyakarta', -7.7956, 110.3695),
  ('Jawa Timur', 'Kota Surabaya', -7.2575, 112.7521),
  ('Banten', 'Kota Serang', -6.1200, 106.1503),
  ('Bali', 'Kota Denpasar', -8.6705, 115.2126),
  ('Nusa Tenggara Barat', 'Kota Mataram', -8.5833, 116.1167),
  ('Kalimantan Utara', 'Kabupaten Bulungan', 2.8375, 117.3653),
  ('Sulawesi Utara', 'Kota Manado', 1.4748, 124.8421),
  ('Sulawesi Tengah', 'Kota Palu', -0.8917, 119.8707),
  ('Sulawesi Tenggara', 'Kota Kendari', -3.9985, 122.5129),
  ('Gorontalo', 'Kota Gorontalo', 0.5435, 123.0568),
  ('Sulawesi Barat', 'Kabupaten Mamuju', -2.6775, 118.8870),
  ('Maluku', 'Kota Ambon', -3.6954, 128.1814),
  ('Maluku Utara', 'Kota Sofifi', 0.7350, 127.5600),
  ('Papua', 'Kota Jayapura', -2.5916, 140.6690),
  ('Papua Barat', 'Kabupaten Manokwari', -0.8615, 134.0620),
  ('Papua Tengah', 'Kabupaten Nabire', -3.3667, 135.5000),
  ('Papua Pegunungan', 'Kabupaten Jayawijaya', -4.0833, 138.9500),
  ('Papua Barat Daya', 'Kota Sorong', -0.8762, 131.2558)
ON CONFLICT (nama_wilayah, kabupaten_kota) DO NOTHING;
