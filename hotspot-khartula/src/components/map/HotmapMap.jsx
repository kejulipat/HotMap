"use client";

import dynamic from "next/dynamic";

const HotmapCanvas = dynamic(() => import("./HotmapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] lg:h-[500px] w-full rounded-xl border border-[#DCE0D5] bg-gradient-to-b from-[#F7F8F2] to-[#EEF2E4] flex flex-col items-center justify-center gap-3.5 px-4 text-center">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-3 border-[#DCE0D5] border-t-[#557029] animate-spin" />
        <span
          className="h-7 w-7 rounded-full border-2 border-[#E5B8A7]/70 border-b-[#C85A28] animate-spin"
          style={{ animationDirection: "reverse", animationDuration: "1.15s" }}
        />
        <span className="h-2 w-2 rounded-full bg-[#557029]" />
      </div>
      <div className="space-y-0.5">
        <p className="text-xs font-semibold text-[#2C3325]">
          Memuat Peta GIS Interaktif HotMap...
        </p>
        <p className="text-[11px] text-[#6B7263]">
          Menyiapkan lapisan wilayah, zona prioritas &amp; titik kejadian
        </p>
      </div>
    </div>
  ),
});

export default function HotmapMap(props) {
  return <HotmapCanvas {...props} />;
}
