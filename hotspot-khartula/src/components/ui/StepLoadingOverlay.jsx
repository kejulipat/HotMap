"use client";

import { useEffect, useState } from "react";

const DEFAULT_STEPS = [
  "Menghubungkan ke server...",
  "Memuat data laporan & peta GIS...",
  "Menyiapkan tampilan operasional...",
];

export default function StepLoadingOverlay({
  fullscreen = false,
  title = "Memuat HotMap",
  steps = DEFAULT_STEPS,
  minHeightClass = "min-h-[340px]",
}) {
  const safeSteps =
    Array.isArray(steps) && steps.length > 0 ? steps : DEFAULT_STEPS;
  const totalSteps = safeSteps.length;
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (totalSteps <= 1) return undefined;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev < totalSteps - 1 ? prev + 1 : prev));
    }, 550);
    return () => window.clearInterval(timer);
  }, [totalSteps]);

  const activeIndex = Math.min(stepIndex, totalSteps - 1);
  const progressPercent = Math.round(((activeIndex + 1) / totalSteps) * 100);

  const card = (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-[#DCE0D5] bg-white/96 p-6 sm:p-7 shadow-[0_20px_50px_-14px_rgba(24,33,18,0.28)] backdrop-blur-md"
    >
      {/* Aksen garis tipis gradien hutan-ke-bara di tepi atas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#557029] via-[#C85A28] to-[#EA580C]"
      />

      {/* Cincin Ganda Berputar Berlawanan Arah + Ikon Api di Tengah */}
      <div className="mx-auto mb-5 flex flex-col items-center">
        <div className="relative flex h-18 w-18 items-center justify-center">
          {/* Outer ring hijau-hutan */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-3 border-[#DCE0D5] border-t-[#557029] border-r-[#6F8E3D] animate-spin"
          />
          {/* Inner ring bara api counter-rotate */}
          <span
            aria-hidden="true"
            className="absolute inset-2.5 rounded-full border-3 border-[#F5DFD3] border-b-[#C85A28] border-l-[#EA580C] hm-spin-reverse"
          />
          {/* Ikon api kecil di tengah */}
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#FDF2EA] text-[#C85A28] shadow-inner">
            <svg
              className="h-4.5 w-4.5 hm-flame-flicker"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12.7 2.4c.3 2.5-.9 4.4-2.3 5.9-1.1 1.2-2.2 2.4-2.4 4.2-.2 1.8.8 3.5 2.4 4.2-.6-.9-.7-2.1-.1-3.1.5-.9 1.4-1.5 1.9-2.5.7 1.3 1.9 2.2 2 3.8.1 1.2-.5 2.3-1.5 2.9 2.4-.2 4.6-2 5.1-4.5.6-3-1.2-5.7-2.4-7.4-.6-.9-1.5-2.1-2.7-3.5z" />
              <path d="M12 21.5c-4.1 0-7.5-3.2-7.5-7.2 0-2.9 1.6-5.2 3.3-7.1.3-.3.8-.1.7.4-.2 1.2.1 2.2.8 2.9.2.2.5.1.6-.2.6-2.1 2.1-4.3 3-7 .1-.4.7-.5 1-.2 2.4 2.4 5.6 5.9 5.6 10.7 0 4.3-3.4 7.7-7.5 7.7z" opacity="0.24" />
            </svg>
          </span>
        </div>

        <h2 className="mt-4 text-center font-serif text-[19px] font-bold tracking-tight text-[#2C3325]">
          {title}
        </h2>
        <p className="mt-1 text-center text-[12px] text-[#6B7263]">
          Mohon tunggu sebentar, sistem sedang menyiapkan data.
        </p>
      </div>

      {/* Daftar Step Progresif */}
      <ol className="space-y-2.5">
        {safeSteps.map((stepText, idx) => {
          const isCompleted = idx < activeIndex;
          const isActive = idx === activeIndex;
          return (
            <li
              key={`${stepText}-${idx}`}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12.5px] transition-colors duration-300 ${
                isActive
                  ? "bg-[#F7F8F2] text-[#2C3325] font-semibold border border-[#DCE0D5]"
                  : isCompleted
                  ? "bg-transparent text-[#557029] font-medium"
                  : "bg-transparent text-[#8A947D]"
              }`}
            >
              <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center">
                {isCompleted ? (
                  <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#557029] text-white">
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 10.5l3.2 3.2L15 7" />
                    </svg>
                  </span>
                ) : isActive ? (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EA580C] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#C85A28]" />
                  </span>
                ) : (
                  <span className="h-2 w-2 rounded-full bg-[#DCE0D5]" />
                )}
              </span>
              <span className="leading-snug">{stepText}</span>
            </li>
          );
        })}
      </ol>

      {/* Progress Bar Halus */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#6B7263]">
          <span>
            Tahap {activeIndex + 1} dari {totalSteps}
          </span>
          <span className="font-mono text-[#557029]">{progressPercent}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2E4]">
          <div
            className="h-full rounded-full bg-linear-to-r from-[#557029] via-[#8CB04E] to-[#C85A28] transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-9999 flex items-center justify-center bg-[#151D10]/55 backdrop-blur-sm p-4 hm-animate-fade-fast">
        {card}
      </div>
    );
  }

  return (
    <div
      className={`w-full flex items-center justify-center p-4 sm:p-6 ${minHeightClass}`}
    >
      {card}
    </div>
  );
}
