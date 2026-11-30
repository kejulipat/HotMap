"use client";

import dynamic from "next/dynamic";

const CoordinatePickerMap = dynamic(() => import("./CoordinatePickerMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[340px] w-full rounded-xl border border-[#DCE0D5] bg-gradient-to-b from-[#F7F8F2] to-[#EEF2E4] flex flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="relative flex h-11 w-11 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-3 border-[#DCE0D5] border-t-[#557029] animate-spin" />
        <span
          className="h-6 w-6 rounded-full border-2 border-[#E5B8A7]/70 border-b-[#C85A28] animate-spin"
          style={{ animationDirection: "reverse", animationDuration: "1.1s" }}
        />
        <span className="h-2 w-2 rounded-full bg-[#C85A28]" />
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-semibold text-[#2C3325]">
          Memuat Peta Pemilih Koordinat...
        </p>
        <p className="text-[11px] text-[#6B7263]">
          Menyiapkan pin lokasi &amp; deteksi GPS / WiFi
        </p>
      </div>
    </div>
  ),
});

export default function CoordinatePicker(props) {
  return <CoordinatePickerMap {...props} />;
}
