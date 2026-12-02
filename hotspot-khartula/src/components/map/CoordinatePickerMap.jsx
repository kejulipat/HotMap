"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import LocationPermissionModal from "@/components/map/LocationPermissionModal";
import {
  BASEMAP_LAYERS,
  INDONESIA_CENTER,
  INDONESIA_DEFAULT_ZOOM,
  isValidCoordinatePair,
  isWithinIndonesiaBounds,
} from "@/lib/gis";
import {
  checkGeolocationPermission,
  detectLocationProgressive,
} from "@/lib/location-detector";

const SOURCE_BADGE_STYLES = {
  gps: {
    shortLabel: "GPS",
    className: "bg-[#EAF5EE] text-[#1F6B41] border-[#B7DFC8]",
  },
  wifi: {
    shortLabel: "WiFi / Jaringan",
    className: "bg-[#EBF4FF] text-[#1E62B5] border-[#BBD7F6]",
  },
  ip: {
    shortLabel: "Estimasi IP",
    className: "bg-[#FEF5E7] text-[#B5651D] border-[#F2D3A2]",
  },
};

function createPickerIcon() {
  return L.divIcon({
    className: "hotmap-marker-icon",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<div style="width:30px;height:30px;border-radius:9999px;background:#ffffff;box-shadow:0 0 0 6px rgba(200,90,40,0.32),0 4px 10px rgba(18,36,27,0.32);display:flex;align-items:center;justify-content:center;"><span style="width:13px;height:13px;border-radius:9999px;background:#C85A28;display:block;"></span></div>`,
  });
}

export default function CoordinatePickerMap({
  latitude = null,
  longitude = null,
  wilayahCenter = null,
  wilayahBounds = null,
  onChange = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const tileRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const mountedRef = useRef(true);

  const [activeBasemap, setActiveBasemap] = useState("osm");
  const [gpsStatus, setGpsStatus] = useState("");
  const [gpsError, setGpsError] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [permissionState, setPermissionState] = useState("prompt");
  const [detectionInfo, setDetectionInfo] = useState(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const hasValidCoord = isValidCoordinatePair(latitude, longitude);
  const insideIndonesia = hasValidCoord
    ? isWithinIndonesiaBounds(latitude, longitude)
    : true;

  // Inisialisasi Leaflet Map untuk coordinate picker
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
    if (container._leaflet_id) {
      delete container._leaflet_id;
    }

    const startCenter = hasValidCoord
      ? [latitude, longitude]
      : wilayahCenter && isValidCoordinatePair(wilayahCenter.lat, wilayahCenter.lng)
      ? [wilayahCenter.lat, wilayahCenter.lng]
      : INDONESIA_CENTER;
    const startZoom = hasValidCoord
      ? 12
      : wilayahCenter && isValidCoordinatePair(wilayahCenter.lat, wilayahCenter.lng)
      ? 10
      : INDONESIA_DEFAULT_ZOOM;

    const map = L.map(container, {
      center: startCenter,
      zoom: startZoom,
      minZoom: 4,
      maxZoom: 18,
      scrollWheelZoom: true,
      wheelDebounceTime: 40,
      wheelPxPerZoomLevel: 90,
    });

    map.on("click", (e) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      if (typeof onChangeRef.current === "function") {
        onChangeRef.current(nextLat, nextLng);
      }
    });

    mapRef.current = map;

    let resizeFrame = 0;
    const scheduleInvalidate = () => {
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        if (mapRef.current) {
          mapRef.current.invalidateSize({ pan: false, animate: false });
        }
      });
    };

    // Sinkronkan ukuran kanvas Leaflet saat kontainer berubah ukuran
    scheduleInvalidate();
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleInvalidate)
        : null;
    resizeObserver?.observe(container);

    return () => {
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeObserver?.disconnect();
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Basemap switcher
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileRef.current) {
      map.removeLayer(tileRef.current);
      tileRef.current = null;
    }

    const cfg = BASEMAP_LAYERS[activeBasemap] ?? BASEMAP_LAYERS.osm;
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      maxNativeZoom: cfg.maxNativeZoom ?? cfg.maxZoom,
    });
    layer.addTo(map);
    tileRef.current = layer;
  }, [activeBasemap]);

  // Sinkronkan marker dengan props latitude/longitude
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasValidCoord) {
      if (markerRef.current) {
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    if (!markerRef.current) {
      const marker = L.marker([latitude, longitude], {
        draggable: true,
        icon: createPickerIcon(),
      });
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        if (typeof onChangeRef.current === "function") {
          onChangeRef.current(
            Number(pos.lat.toFixed(6)),
            Number(pos.lng.toFixed(6))
          );
        }
      });
      marker.addTo(map);
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([latitude, longitude]);
    }
  }, [hasValidCoord, latitude, longitude]);

  // Auto-fitBounds / flyTo saat pengguna memilih wilayah baru pada dropdown
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (Array.isArray(wilayahBounds) && wilayahBounds.length === 2) {
      map.fitBounds(wilayahBounds, { padding: [24, 24], maxZoom: 10 });
      return;
    }
    if (
      !wilayahCenter ||
      !isValidCoordinatePair(wilayahCenter.lat, wilayahCenter.lng)
    ) {
      return;
    }
    map.flyTo([wilayahCenter.lat, wilayahCenter.lng], 10, { duration: 0.6 });
  }, [wilayahBounds, wilayahCenter]);

  async function runLocationDetection(mode = "auto") {
    setGpsLoading(true);
    setGpsError("");
    setGpsStatus(
      mode === "ip"
        ? "Mengestimasi lokasi melalui IP & jaringan WiFi..."
        : "Mendeteksi lokasi perangkat (GPS / WiFi)..."
    );

    try {
      const result = await detectLocationProgressive({
        mode,
        onStageChange(_stage, message) {
          if (mountedRef.current) {
            setGpsStatus(message);
          }
        },
      });

      if (!mountedRef.current) return;

      setGpsLoading(false);
      setGpsError("");
      setDetectionInfo(result);
      setLocationModalOpen(false);
      setGpsStatus(`Lokasi diterapkan via ${result.label}.`);

      if (typeof onChangeRef.current === "function") {
        onChangeRef.current(result.lat, result.lng);
      }
      if (mapRef.current) {
        const targetZoom = result.source === "ip" ? 11 : 15;
        mapRef.current.flyTo([result.lat, result.lng], targetZoom, {
          duration: 0.7,
        });
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const perm = await checkGeolocationPermission();
      if (!mountedRef.current) return;
      setPermissionState(perm);
      setGpsLoading(false);
      setGpsStatus("");
      setGpsError(
        err?.message ||
          "Gagal mendeteksi lokasi otomatis. Silakan klik titik langsung pada peta."
      );
      setLocationModalOpen(true);
    }
  }

  async function handleOpenLocationDetector() {
    const perm = await checkGeolocationPermission();
    if (!mountedRef.current) return;
    setPermissionState(perm);
    setGpsError("");

    if (perm === "granted") {
      // Izin sudah diberikan sebelumnya -> langsung deteksi progresif (tetap ada fallback IP otomatis)
      await runLocationDetection("auto");
      return;
    }

    setLocationModalOpen(true);
  }

  const sourceBadge = detectionInfo
    ? SOURCE_BADGE_STYLES[detectionInfo.source] ?? SOURCE_BADGE_STYLES.ip
    : null;

  return (
    <div className="rounded-xl border border-[#DCE0D5] overflow-hidden bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE0D5] bg-[#F7F8F2] px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.values(BASEMAP_LAYERS).map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setActiveBasemap(layer.id)}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                activeBasemap === layer.id
                  ? "bg-[#557029] text-white"
                  : "bg-white text-[#4A5243] border border-[#8A947D] hover:bg-[#EEF2E4]"
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleOpenLocationDetector}
          disabled={gpsLoading}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#C85A28] hover:bg-[#B04B1D] px-3 py-1 font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer"
        >
          <svg
            className={`h-3.5 w-3.5 ${gpsLoading ? "animate-spin" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          <span>
            {gpsLoading
              ? "Mendeteksi Lokasi..."
              : "Gunakan Lokasi Saya (GPS/WiFi)"}
          </span>
        </button>
      </div>

      <div
        ref={containerRef}
        data-allow-wheel="true"
        className="h-[320px] sm:h-[360px] w-full"
        aria-label="Pemilih Titik Koordinat Lokasi Kejadian"
      />

      <div className="space-y-2 border-t border-[#DCE0D5] bg-[#F7F8F2] px-3 py-2.5 text-[11px] text-[#6B7263]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
          <span>
            Klik di peta untuk menempatkan pin, atau seret pin oranye untuk
            menyesuaikan posisi.
          </span>
          {hasValidCoord && !insideIndonesia && (
            <span className="font-semibold text-[#B83E1B]">
              Peringatan: Koordinat di luar wilayah Indonesia.
            </span>
          )}
          {gpsLoading && gpsStatus && (
            <span className="font-semibold text-[#557029]">{gpsStatus}</span>
          )}
        </div>

        {detectionInfo && sourceBadge && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${sourceBadge.className}`}
            >
              <span>Sumber: {sourceBadge.shortLabel}</span>
              {detectionInfo.city && (
                <span>
                  &bull; {detectionInfo.city}
                  {detectionInfo.region ? `, ${detectionInfo.region}` : ""}
                </span>
              )}
              {detectionInfo.accuracy && (
                <span>&bull; ±{detectionInfo.accuracy} m</span>
              )}
            </span>

            {detectionInfo.source === "ip" && (
              <span className="text-[11px] font-medium text-[#9A5210]">
                Estimasi IP bersifat perkiraan kota — geser pin oranye pada peta
                untuk presisi lokasi kejadian.
              </span>
            )}
          </div>
        )}
      </div>

      <LocationPermissionModal
        isOpen={locationModalOpen}
        permissionState={permissionState}
        isLoading={gpsLoading}
        statusText={gpsStatus}
        errorText={gpsError}
        onAllowGps={() => runLocationDetection("auto")}
        onUseIpFallback={() => runLocationDetection("ip")}
        onClose={() => setLocationModalOpen(false)}
      />
    </div>
  );
}
