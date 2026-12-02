"use client";

import { useEffect, useState } from "react";

const DEFAULT_DELAY_MS = 250;

export default function StepLoadingOverlay({
  fullscreen = false,
  title = "Memuat HotMap...",
  minHeightClass = "min-h-[340px]",
  delayMs = DEFAULT_DELAY_MS,
}) {
  const [delayElapsed, setDelayElapsed] = useState(false);
  const isVisible = delayMs <= 0 || delayElapsed;

  useEffect(() => {
    if (delayMs <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setDelayElapsed(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!isVisible) {
    if (fullscreen) return null;
    return <div className={`w-full ${minHeightClass}`} aria-hidden="true" />;
  }

  const pill = (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="inline-flex items-center gap-3 rounded-full border border-[#DCE0D5] bg-white/95 px-5 py-2.5 shadow-[0_14px_34px_-12px_rgba(24,33,18,0.22)] backdrop-blur-md"
    >
      <svg
        className="h-5 w-5 shrink-0 animate-spin"
        style={{ animationDuration: "0.9s" }}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="#E4E9DA"
          strokeWidth="2.5"
        />
        <path
          d="M12 3a9 9 0 0 1 9 9"
          stroke="#557029"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="18.36" cy="5.64" r="1.75" fill="#C85A28" />
      </svg>
      <span className="whitespace-nowrap text-[13.5px] font-medium tracking-[-0.01em] text-[#2C3325]">
        {title}
      </span>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-9999 flex items-center justify-center bg-[#F7F8F2]/60 backdrop-blur-[2px] p-4 hm-animate-fade-fast">
        {pill}
      </div>
    );
  }

  return (
    <div
      className={`w-full flex items-center justify-center p-4 ${minHeightClass}`}
    >
      {pill}
    </div>
  );
}
