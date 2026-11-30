"use client";

import { useEffect } from "react";

const PERMISSION_BADGE = {
  granted: {
    label: "Izin GPS Aktif",
    className: "bg-[#EAF5EE] text-[#1F6B41] border-[#B7DFC8]",
    dotClass: "bg-[#2E8555]",
  },
  denied: {
    label: "Izin GPS Diblokir Browser",
    className: "bg-[#FBE2E2] text-[#991B1B] border-[#F2B8B8]",
    dotClass: "bg-[#DC2626]",
  },
  unsupported: {
    label: "GPS Tidak Didukung",
    className: "bg-[#F0F2F0] text-[#525E58] border-[#D2D7D3]",
    dotClass: "bg-[#7A8680]",
  },
  prompt: {
    label: "Menunggu Izin Browser",
    className: "bg-[#FEF5E7] text-[#B5651D] border-[#F2D3A2]",
    dotClass: "bg-[#D9822B]",
  },
};

export default function LocationPermissionModal({
  isOpen = false,
  permissionState = "prompt",
  isLoading = false,
  statusText = "",
  errorText = "",
  onAllowGps = null,
  onUseIpFallback = null,
  onClose = null,
}) {
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === "Escape" && !isLoading && typeof onClose === "function") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const badge = PERMISSION_BADGE[permissionState] ?? PERMISSION_BADGE.prompt;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hm-gps-modal-title"
      onClick={() => {
        if (!isLoading && typeof onClose === "function") onClose();
      }}
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-[#161D11]/60 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hm-animate-scale-in relative w-full max-w-md rounded-2xl border border-[#DCE0D5] bg-white p-5 sm:p-6 shadow-2xl space-y-4"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EEF2E4] text-[#557029] border border-[#DCE0D5]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                <circle cx="12" cy="12" r="8" strokeDasharray="3 3" />
              </svg>
            </div>
            <div>
              <h3
                id="hm-gps-modal-title"
                className="font-serif text-lg font-bold text-[#2C3325] leading-snug"
              >
                Deteksi Lokasi Anda
              </h3>
              <span
                className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
                {badge.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Tutup dialog izin lokasi"
            className="rounded-lg p-1.5 text-[#6B7263] hover:bg-[#F7F8F2] hover:text-[#2C3325] disabled:opacity-40 cursor-pointer"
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

        {/* Penjelasan 3-Tahap */}
        <div className="space-y-2.5 text-xs sm:text-[13px] text-[#4A5243] leading-relaxed">
          <p>
            HotMap memerlukan akses lokasi untuk menandai koordinat secara akurat.
            Sistem kami menggunakan deteksi 3 tahap otomatis:
          </p>
          <ol className="rounded-xl border border-[#DCE0D5] bg-[#F7F8F2] px-3.5 py-2.5 space-y-1.5 text-xs text-[#2C3325]">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#557029] text-[10px] font-bold text-white">
                1
              </span>
              <span>
                <strong>GPS Perangkat</strong> untuk akurasi titik terbaik.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#6F8E3D] text-[10px] font-bold text-white">
                2
              </span>
              <span>
                <strong>Jaringan WiFi / OS</strong> bila sinyal satelit GPS lemah.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#C85A28] text-[10px] font-bold text-white">
                3
              </span>
              <span>
                <strong>Estimasi IP</strong> sebagai cadangan otomatis bila GPS tidak tersedia.
              </span>
            </li>
          </ol>

          {permissionState === "denied" && (
            <p className="rounded-lg border border-[#F2D3A2] bg-[#FEF5E7] px-3 py-2 text-[11px] text-[#9A5210]">
              Izin lokasi sedang diblokir di browser Anda. Anda dapat mengaktifkannya
              melalui ikon gembok di bilah alamat, atau langsung memilih{" "}
              <strong>Gunakan Estimasi IP</strong> di bawah.
            </p>
          )}
        </div>

        {/* Status Proses / Error */}
        {isLoading && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#DCE0D5] bg-[#EEF2E4] px-3.5 py-2.5 text-xs font-medium text-[#3F561E]">
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#557029]/30 border-t-[#557029]" />
            <span>{statusText || "Sedang mendeteksi posisi Anda..."}</span>
          </div>
        )}

        {!isLoading && errorText && (
          <div
            role="alert"
            className="rounded-xl border border-[#E5B8A7] bg-[#FDF2EA] px-3.5 py-2.5 text-xs font-medium text-[#9B3417]"
          >
            {errorText}
          </div>
        )}

        {/* 3 Tombol Aksi */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={onAllowGps}
            disabled={isLoading || permissionState === "unsupported"}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#557029] hover:bg-[#465D21] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
            <span>Izinkan GPS / WiFi</span>
          </button>

          <button
            type="button"
            onClick={onUseIpFallback}
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#C85A28] bg-[#FDF2EA] hover:bg-[#FBE4D5] px-4 py-2 text-xs sm:text-sm font-semibold text-[#9B3417] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span>Gunakan Estimasi IP</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="w-full rounded-full border border-[#DCE0D5] bg-white hover:bg-[#F7F8F2] px-4 py-2 text-xs font-semibold text-[#6B7263] hover:text-[#2C3325] transition-colors disabled:opacity-50 cursor-pointer"
          >
            Batal / Pilih Manual
          </button>
        </div>
      </div>
    </div>
  );
}
