"use client";

import { useEffect } from "react";
import Link from "next/link";
import FotoGalleryLightbox from "@/components/laporan/FotoGalleryLightbox";
import { StatusBadge } from "@/components/ui/SharedUI";
import {
  formatCoordinates,
  getGoogleMapsUrl,
  getOsmUrl,
} from "@/lib/gis";
import { formatDate } from "@/lib/normalizers";
import { getJenisKejadianLabel, getKeparahanMeta } from "@/lib/workflow";

export default function ReportPopOutModal({
  report = null,
  fotoList = [],
  detailHrefPrefix = null,
  isAuthenticated = false,
  onClose = null,
}) {
  useEffect(() => {
    if (!report) return;

    function handleKeyDown(e) {
      if (e.key !== "Escape") return;
      // Jika FotoGalleryLightbox sedang membuka dialog kedua di atas modal ini, biarkan lightbox menutup terlebih dahulu
      if (document.querySelectorAll('[role="dialog"]').length > 1) return;
      if (typeof onClose === "function") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [report, onClose]);

  if (!report) return null;

  const keparahan = getKeparahanMeta(report.tingkatKeparahan);
  const isKritis =
    String(report.tingkatKeparahan ?? "").toLowerCase().trim() === "kritis";
  const googleMapsUrl = getGoogleMapsUrl(report.latitude, report.longitude);
  const osmUrl = getOsmUrl(report.latitude, report.longitude);
  const photos = Array.isArray(fotoList) ? fotoList : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hm-report-popout-title"
      onClick={() => {
        if (typeof onClose === "function") onClose();
      }}
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-[#161D11]/65 backdrop-blur-xs p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`hm-animate-scale-in relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl ${
          isKritis
            ? "border-[#FCA5A5] hm-fire-card-glow"
            : "border-[#DCE0D5]"
        }`}
      >
        {/* Header Modal */}
        <div
          className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${
            isKritis
              ? "border-[#F5C2C2] bg-[#FEF2F2]/80"
              : "border-[#DCE0D5] bg-[#F7F8F2]"
          }`}
        >
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge statusKey={report.statusKey} />
              {keparahan && (
                <span
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-bold ${keparahan.badgeBg} ${keparahan.badgeText}`}
                >
                  {isKritis && (
                    <svg
                      className="h-3.5 w-3.5 shrink-0 hm-flame-flicker text-[#DC2626]"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12.5 2.2c.2 2.4-1.3 4.1-2.6 5.6-1.4 1.6-2.9 3.3-2.9 6.1A5 5 0 0 0 12 19a5 5 0 0 0 5-5c0-3.1-2.1-5.2-3.4-7.2-.5-.8-.9-1.7-1.1-4.6zM12 17a2.5 2.5 0 0 1-2.5-2.5c0-1.3.7-2.2 1.6-3.1.5-.5 1-.9 1.2-1.7.4 1.1 1.1 1.9 1.6 2.8.4.7.6 1.3.6 2A2.5 2.5 0 0 1 12 17z" />
                    </svg>
                  )}
                  <span>Prioritas {keparahan.label}</span>
                </span>
              )}
            </div>

            <h3
              id="hm-report-popout-title"
              className="font-serif text-lg sm:text-xl font-bold text-[#2C3325] leading-snug"
            >
              {report.judul || "Laporan Kejadian Karhutla"}
            </h3>

            <p className="text-xs text-[#6B7263]">
              {report.wilayah || "Indonesia"} &bull;{" "}
              {formatDate(report.tanggal, "long")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pop-out laporan"
            className="shrink-0 rounded-lg border border-[#DCE0D5] bg-white p-1.5 text-[#4A5243] hover:bg-[#EEF2E4] hover:text-[#2C3325] transition-colors cursor-pointer"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Konten Scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {report.deskripsi && (
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6B7263]">
                Ringkasan Kejadian
              </h4>
              <p className="text-xs sm:text-sm text-[#2C3325] leading-relaxed whitespace-pre-line">
                {report.deskripsi}
              </p>
            </div>
          )}

          {/* Grid Informasi Detail */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#DCE0D5] bg-[#F7F8F2] p-3.5 text-xs">
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">Wilayah</dt>
              <dd className="font-semibold text-[#2C3325]">
                {report.wilayah || "Indonesia"}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">
                Alamat / Lokasi
              </dt>
              <dd className="font-semibold text-[#2C3325]">
                {report.alamatLokasi || "-"}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">
                Jenis Kejadian
              </dt>
              <dd className="font-semibold text-[#2C3325]">
                {getJenisKejadianLabel(report.jenisKejadian)}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">
                Estimasi Luas
              </dt>
              <dd className="font-semibold text-[#2C3325]">
                {report.estimasiLuas || "-"}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">
                Koordinat
              </dt>
              <dd className="font-mono font-semibold text-[#2C3325]">
                {formatCoordinates(report.latitude, report.longitude, 5)}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">Tanggal</dt>
              <dd className="font-semibold text-[#2C3325]">
                {formatDate(report.tanggal, "long")}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">Pelapor</dt>
              <dd className="font-semibold text-[#2C3325]">
                {report.pelapor || "Warga Pelapor"}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[11px] font-semibold text-[#6B7263]">
                Petugas Penanganan
              </dt>
              <dd className="font-semibold text-[#2C3325]">
                {report.petugas || "Belum ditugaskan"}
              </dd>
            </div>
          </dl>

          {report.catatanVerifikasi && (
            <div className="rounded-xl border border-[#DCE0D5] bg-[#EEF2E4]/65 px-3.5 py-2.5 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A5243]">
                Catatan Verifikasi
              </span>
              <p className="text-xs text-[#2C3325] leading-relaxed">
                {report.catatanVerifikasi}
              </p>
            </div>
          )}

          {/* Galeri Foto jika tersedia */}
          {photos.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6B7263]">
                  Dokumentasi Foto Laporan
                </h4>
                <span className="rounded-full bg-[#EEF2E4] px-2 py-0.5 text-[11px] font-semibold text-[#3F561E]">
                  {photos.length} foto
                </span>
              </div>
              <FotoGalleryLightbox
                fotoList={photos}
                compact
                emptyMessage={
                  isAuthenticated
                    ? "Belum ada foto laporan yang diunggah."
                    : "Belum ada foto laporan publik untuk titik ini."
                }
              />
            </div>
          )}
        </div>

        {/* Footer Tombol Aksi Cepat */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE0D5] bg-[#F7F8F2] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A947D] bg-white px-3 py-1.5 text-xs font-semibold text-[#2C3325] hover:border-[#557029] hover:bg-[#EEF2E4] transition-colors"
              >
                Google Maps
              </a>
            )}
            {osmUrl && (
              <a
                href={osmUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A947D] bg-white px-3 py-1.5 text-xs font-semibold text-[#4A5243] hover:border-[#557029] hover:bg-[#EEF2E4] transition-colors"
              >
                OpenStreetMap
              </a>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#DCE0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B7263] hover:bg-[#EEF2E4] hover:text-[#2C3325] transition-colors cursor-pointer"
            >
              Tutup
            </button>
            {detailHrefPrefix && report.id && (
              <Link
                href={`${detailHrefPrefix}/${report.id}`}
                onClick={() => {
                  if (typeof onClose === "function") onClose();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#557029] hover:bg-[#465D21] px-4 py-1.5 text-xs font-semibold text-white transition-colors"
              >
                Buka Detail &amp; Aksi &rarr;
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
