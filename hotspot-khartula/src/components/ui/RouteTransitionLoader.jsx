"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import StepLoadingOverlay from "@/components/ui/StepLoadingOverlay";

const TRANSITION_STEPS = [
  "Memproses navigasi halaman...",
  "Memuat data laporan & peta GIS...",
  "Menyiapkan tampilan operasional...",
];

const SAFETY_TIMEOUT_MS = 6000;

export default function RouteTransitionLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams ? searchParams.toString() : "";
  const routeKey = `${pathname || ""}${searchString ? `?${searchString}` : ""}`;

  // Simpan routeKey saat klik terjadi; overlay otomatis hilang begitu routeKey berubah
  const [pendingFromKey, setPendingFromKey] = useState(null);
  const isNavigating = pendingFromKey !== null && pendingFromKey === routeKey;

  useEffect(() => {
    function handleDocumentClick(event) {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a[href]");
      if (!anchor) return;

      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr.toLowerCase() !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.getAttribute("rel")?.includes("external")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref) return;
      if (
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      let targetUrl;
      try {
        targetUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (targetUrl.origin !== window.location.origin) return;
      if (!targetUrl.pathname.startsWith("/")) return;

      const currentUrl = new URL(window.location.href);
      if (
        targetUrl.pathname === currentUrl.pathname &&
        targetUrl.search === currentUrl.search
      ) {
        return;
      }

      setPendingFromKey(routeKey);
    }

    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [routeKey]);

  useEffect(() => {
    if (!isNavigating) return undefined;
    const timeoutId = window.setTimeout(() => {
      setPendingFromKey(null);
    }, SAFETY_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [isNavigating]);

  if (!isNavigating) return null;

  return (
    <StepLoadingOverlay
      fullscreen
      title="Memuat HotMap"
      steps={TRANSITION_STEPS}
    />
  );
}
