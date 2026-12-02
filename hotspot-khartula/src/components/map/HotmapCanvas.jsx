"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import { feature } from "topojson-client";
import LocationPermissionModal from "@/components/map/LocationPermissionModal";
import ReportPopOutModal from "@/components/ui/ReportPopOutModal";
import {
  BASEMAP_LAYERS,
  INDONESIA_CENTER,
  INDONESIA_DEFAULT_ZOOM,
  PRIORITY_ANIMATION_META,
  PRIORITY_LEVEL_ORDER,
  STATUS_PIN_COLORS,
  VERIFIED_MAP_STATUSES,
  computeRegionalPriorityZones,
  formatCoordinates,
  isValidCoordinatePair,
  isVerifiedMapStatus,
  normalizePriorityLevel,
} from "@/lib/gis";
import {
  checkGeolocationPermission,
  detectLocationProgressive,
} from "@/lib/location-detector";
import {
  UI_PREF_TTL_MS,
  readBrowserCache,
  writeBrowserCache,
} from "@/lib/client-cache";
import { STATUS_META, formatDate } from "@/lib/formatters";
import { canonicalizeProvinceName } from "@/lib/indonesia-provinces";
import { getKeparahanMeta } from "@/lib/workflow";

const PROVINCE_ATTRIBUTION =
  'Batas Provinsi: <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>';

let provinceGeoJsonPromise = null;

function loadIndonesiaProvincesGeoJson() {
  if (!provinceGeoJsonPromise) {
    provinceGeoJsonPromise = fetch("/geo/indonesia-38-provinces.topo.json")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((topology) => {
        const obj = topology?.objects?.["indonesia-38-prov-topo"];
        if (!obj) {
          throw new Error("Objek TopoJSON provinsi tidak ditemukan");
        }
        const geo = feature(topology, obj);
        if (Array.isArray(geo?.features)) {
          for (const feat of geo.features) {
            const rawName = feat?.properties?.PROVINSI ?? "";
            feat.properties = {
              ...feat.properties,
              canonicalName: canonicalizeProvinceName(rawName),
            };
          }
        }
        return geo;
      })
      .catch((err) => {
        provinceGeoJsonPromise = null;
        throw err;
      });
  }
  return provinceGeoJsonPromise;
}

const ACTIVE_PULSE_STATUSES = new Set([
  "menunggu_verifikasi",
  "terverifikasi",
  "ditangani",
]);

function createStatusMarkerIcon(
  statusKey,
  tingkatKeparahan = null,
  isSelected = false
) {
  const color =
    STATUS_PIN_COLORS[statusKey] ?? STATUS_PIN_COLORS.menunggu_verifikasi;
  const isActive = ACTIVE_PULSE_STATUSES.has(statusKey);
  const priorityLevel = normalizePriorityLevel(tingkatKeparahan);
  const priorityMeta = PRIORITY_ANIMATION_META[priorityLevel];

  const pinSize = isSelected ? 28 : 22;
  const inner = isSelected ? 12 : 10;

  if (!isActive) {
    return L.divIcon({
      className: "hotmap-marker-icon",
      iconSize: [pinSize, pinSize],
      iconAnchor: [pinSize / 2, pinSize / 2],
      popupAnchor: [0, -pinSize / 2],
      html: `<div style="width:${pinSize}px;height:${pinSize}px;border-radius:9999px;background:#ffffff;box-shadow:0 0 0 ${
        isSelected ? 6 : 4
      }px ${color.ring},0 3px 8px rgba(18,36,27,0.26);display:flex;align-items:center;justify-content:center;transition:transform 150ms ease;"><span style="width:${inner}px;height:${inner}px;border-radius:9999px;background:${
        color.fill
      };display:block;"></span></div>`,
    });
  }

  const boxSize = Math.max(priorityMeta.sizePx, isSelected ? 40 : 32);
  const secondRingHtml =
    priorityLevel === "kritis"
      ? `<span class="hm-priority-ring ${priorityMeta.ringClass}" style="position:absolute;inset:-4px;border-radius:9999px;border:2px solid ${priorityMeta.color};animation-delay:0.75s;pointer-events:none;"></span>`
      : "";

  return L.divIcon({
    className: "hotmap-marker-icon",
    iconSize: [boxSize, boxSize],
    iconAnchor: [boxSize / 2, boxSize / 2],
    popupAnchor: [0, -pinSize / 2 - 2],
    html: `<div style="position:relative;width:${boxSize}px;height:${boxSize}px;display:flex;align-items:center;justify-content:center;transition:transform 150ms ease;"><span class="hm-priority-ring ${priorityMeta.ringClass}" style="position:absolute;inset:0;border-radius:9999px;border:2px solid ${priorityMeta.color};pointer-events:none;"></span>${secondRingHtml}<div style="position:relative;z-index:2;width:${pinSize}px;height:${pinSize}px;border-radius:9999px;background:#ffffff;box-shadow:0 0 0 ${
      isSelected ? 5 : 3
    }px ${color.ring},0 3px 8px rgba(18,36,27,0.3);display:flex;align-items:center;justify-content:center;"><span style="width:${inner}px;height:${inner}px;border-radius:9999px;background:${
      color.fill
    };display:block;"></span></div></div>`,
  });
}

function createZoneCenterPulseIcon(priorityMeta) {
  const size = Math.max(24, Math.round(priorityMeta.sizePx * 0.72));
  const secondRing =
    priorityMeta.key === "kritis"
      ? `<span class="hm-priority-ring ${priorityMeta.ringClass}" style="position:absolute;inset:-5px;border-radius:9999px;border:2px solid ${priorityMeta.color};animation-delay:0.75s;pointer-events:none;"></span>`
      : "";

  return L.divIcon({
    className: "hotmap-marker-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;pointer-events:none;"><span class="hm-priority-ring ${priorityMeta.ringClass}" style="position:absolute;inset:0;border-radius:9999px;border:2px solid ${priorityMeta.color};pointer-events:none;"></span>${secondRing}<span style="width:8px;height:8px;border-radius:9999px;background:${priorityMeta.color};opacity:0.75;display:block;"></span></div>`,
  });
}

function createUserLocationIcon() {
  return L.divIcon({
    className: "hotmap-marker-icon",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;"><span class="hm-priority-ring hm-priority-pulse-sedang" style="position:absolute;inset:0;border-radius:9999px;border:2px solid #2563EB;background:rgba(37,99,235,0.18);pointer-events:none;"></span><span style="position:relative;z-index:2;width:15px;height:15px;border-radius:9999px;background:#2563EB;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.45);display:block;"></span></div>`,
  });
}

/**
 * Membangun konten tooltip zona prioritas secara aman melalui DOM API (textContent).
 */
function buildSafeZoneTooltipNode(zone) {
  const root = document.createElement("div");
  root.style.fontFamily = "inherit";
  root.style.fontSize = "11px";
  root.style.lineHeight = "1.4";

  const title = document.createElement("div");
  title.textContent = `Zona ${zone.wilayah}`;
  title.style.fontWeight = "700";
  title.style.color = "#2C3325";
  root.appendChild(title);

  const meta = document.createElement("div");
  meta.textContent = `Prioritas ${zone.priorityMeta.label} • ${zone.count} titik aktif`;
  meta.style.fontWeight = "600";
  meta.style.color = zone.priorityMeta.strokeColor;
  root.appendChild(meta);

  return root;
}

/**
 * Membangun konten tooltip batas provinsi secara aman melalui DOM API (textContent).
 */
function buildSafeProvinceTooltipNode(provinceName, reportCount) {
  const root = document.createElement("div");
  root.style.fontFamily = "inherit";
  root.style.fontSize = "11px";
  root.style.lineHeight = "1.4";

  const title = document.createElement("div");
  title.textContent = provinceName || "Provinsi";
  title.style.fontWeight = "700";
  title.style.color = "#2C3325";
  root.appendChild(title);

  const countLine = document.createElement("div");
  countLine.textContent = `${reportCount} laporan terverifikasi`;
  countLine.style.fontWeight = "600";
  countLine.style.color = reportCount > 0 ? "#B83E1B" : "#557029";
  root.appendChild(countLine);

  const hint = document.createElement("div");
  hint.textContent = "Klik untuk filter wilayah";
  hint.style.fontSize = "10px";
  hint.style.color = "#6B7263";
  root.appendChild(hint);

  return root;
}

/**
 * Membangun konten popup Leaflet secara aman melalui DOM API (textContent)
 * untuk mencegah kerentanan DOM XSS dari input judul/wilayah/alamat pengguna.
 */
function buildSafePopupNode(item, detailHrefPrefix, onTriggerPopOut) {
  const meta = STATUS_META[item.statusKey] ?? STATUS_META.menunggu_verifikasi;
  const kepMeta = getKeparahanMeta(item.tingkatKeparahan);
  const priorityMeta =
    PRIORITY_ANIMATION_META[normalizePriorityLevel(item.tingkatKeparahan)];

  const root = document.createElement("div");
  root.style.padding = "12px 14px";
  root.style.fontFamily = "inherit";
  root.style.maxWidth = "260px";

  const badgeRow = document.createElement("div");
  badgeRow.style.display = "flex";
  badgeRow.style.flexWrap = "wrap";
  badgeRow.style.alignItems = "center";
  badgeRow.style.gap = "6px";
  badgeRow.style.marginBottom = "6px";

  const badge = document.createElement("span");
  badge.textContent = meta.label;
  badge.style.display = "inline-block";
  badge.style.fontSize = "11px";
  badge.style.fontWeight = "700";
  badge.style.padding = "2px 8px";
  badge.style.borderRadius = "6px";
  badge.style.background = "#EEF2E4";
  badge.style.color = "#557029";
  badgeRow.appendChild(badge);

  if (kepMeta) {
    const prioBadge = document.createElement("span");
    prioBadge.textContent = priorityMeta.label;
    prioBadge.style.display = "inline-block";
    prioBadge.style.fontSize = "10px";
    prioBadge.style.fontWeight = "700";
    prioBadge.style.padding = "2px 7px";
    prioBadge.style.borderRadius = "6px";
    prioBadge.style.background = `${priorityMeta.color}1A`;
    prioBadge.style.color = priorityMeta.strokeColor;
    badgeRow.appendChild(prioBadge);
  }

  root.appendChild(badgeRow);

  const title = document.createElement("div");
  title.textContent = item.judul || "Laporan Karhutla";
  title.style.fontWeight = "700";
  title.style.fontSize = "13px";
  title.style.color = "#2C3325";
  title.style.lineHeight = "1.35";
  root.appendChild(title);

  const info = document.createElement("div");
  info.textContent = `${item.wilayah || "Indonesia"} • ${formatDate(
    item.tanggal,
    "short"
  )}`;
  info.style.fontSize = "11px";
  info.style.color = "#6B7263";
  info.style.marginTop = "4px";
  root.appendChild(info);

  const coords = document.createElement("div");
  coords.textContent = formatCoordinates(item.latitude, item.longitude, 5);
  coords.style.fontSize = "11px";
  coords.style.fontFamily = "monospace";
  coords.style.color = "#6B7263";
  coords.style.marginTop = "4px";
  root.appendChild(coords);

  const actionsRow = document.createElement("div");
  actionsRow.style.display = "flex";
  actionsRow.style.flexWrap = "wrap";
  actionsRow.style.alignItems = "center";
  actionsRow.style.gap = "8px";
  actionsRow.style.marginTop = "10px";

  if (typeof onTriggerPopOut === "function") {
    const popBtn = document.createElement("button");
    popBtn.type = "button";
    popBtn.textContent = "Pop-Out Detail";
    popBtn.style.padding = "4px 10px";
    popBtn.style.borderRadius = "9999px";
    popBtn.style.border = "1px solid #557029";
    popBtn.style.background = "#557029";
    popBtn.style.color = "#ffffff";
    popBtn.style.fontSize = "11px";
    popBtn.style.fontWeight = "700";
    popBtn.style.cursor = "pointer";
    popBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      onTriggerPopOut(item);
    });
    actionsRow.appendChild(popBtn);
  }

  if (detailHrefPrefix && item.id) {
    const link = document.createElement("a");
    link.href = `${detailHrefPrefix}/${encodeURIComponent(item.id)}`;
    link.textContent = "Buka Detail →";
    link.style.display = "inline-block";
    link.style.fontSize = "11px";
    link.style.fontWeight = "700";
    link.style.color = "#557029";
    link.style.textDecoration = "underline";
    actionsRow.appendChild(link);
  }

  if (actionsRow.childElementCount > 0) {
    root.appendChild(actionsRow);
  }

  return root;
}

export default function HotmapCanvas({
  laporan = [],
  selectedId = null,
  onSelectReport = null,
  onPopOutReport = null,
  fotoByLaporanId = null,
  detailHrefPrefix = null,
  focusTarget = null,
  heightClass = "h-[420px] lg:h-[500px]",
  singleMarkerMode = false,
  scrollWheelZoom = true,
  selectedProvince = "semua",
  onSelectProvince = null,
  showProvinceBoundariesDefault = !singleMarkerMode,
  showControls = true,
  showActionControls = true,
  allowedBasemaps = null,
  showLegend = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const provincesLayerRef = useRef(null);
  const provinceAttributionAddedRef = useRef(false);
  const markersLayerRef = useRef(null);
  const zonesLayerRef = useRef(null);
  const userLocationLayerRef = useRef(null);
  const markerMapRef = useRef(new Map());
  const prevSelectedIdRef = useRef(null);
  const resetTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const onPopOutRef = useRef(onPopOutReport);
  const onSelectReportRef = useRef(onSelectReport);
  const onSelectProvinceRef = useRef(onSelectProvince);

  const availableBasemaps = useMemo(() => {
    const all = Object.values(BASEMAP_LAYERS);
    if (Array.isArray(allowedBasemaps) && allowedBasemaps.length > 0) {
      const filtered = all.filter((layer) => allowedBasemaps.includes(layer.id));
      return filtered.length > 0 ? filtered : all;
    }
    return all;
  }, [allowedBasemaps]);

  // HotmapCanvas dimuat khusus client (`ssr: false`), sehingga preferensi basemap bisa dibaca langsung saat inisialisasi
  const [activeBasemap, setActiveBasemap] = useState(() => {
    const saved = readBrowserCache("pref:basemap");
    if (!saved || !BASEMAP_LAYERS[saved]) return "osm";
    if (Array.isArray(allowedBasemaps) && !allowedBasemaps.includes(saved)) {
      return "osm";
    }
    return saved;
  });
  const [clusterEnabled, setClusterEnabled] = useState(!singleMarkerMode);
  const [showPriorityZones, setShowPriorityZones] = useState(!singleMarkerMode);
  const [showProvinceBoundaries, setShowProvinceBoundaries] = useState(
    Boolean(showProvinceBoundariesDefault)
  );
  const [tileError, setTileError] = useState(false);
  const [isResettingCamera, setIsResettingCamera] = useState(false);
  const [internalPopOutReport, setInternalPopOutReport] = useState(null);

  // State untuk deteksi lokasi pengguna ("Lokasi Saya")
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [permissionState, setPermissionState] = useState("prompt");
  const [locating, setLocating] = useState(false);
  const [locStatusText, setLocStatusText] = useState("");
  const [locErrorText, setLocErrorText] = useState("");
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    onPopOutRef.current = onPopOutReport;
  }, [onPopOutReport]);

  useEffect(() => {
    onSelectReportRef.current = onSelectReport;
  }, [onSelectReport]);

  useEffect(() => {
    onSelectProvinceRef.current = onSelectProvince;
  }, [onSelectProvince]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const effectiveBasemap = availableBasemaps.some((l) => l.id === activeBasemap)
    ? activeBasemap
    : availableBasemaps[0]?.id ?? "osm";
  const activeBasemapIndex = Math.max(
    0,
    availableBasemaps.findIndex((layer) => layer.id === effectiveBasemap)
  );

  function handleSelectBasemap(layerId) {
    setActiveBasemap(layerId);
    writeBrowserCache("pref:basemap", layerId, UI_PREF_TTL_MS);
  }

  const scopedLaporan = useMemo(
    () =>
      singleMarkerMode
        ? laporan
        : laporan.filter((item) => isVerifiedMapStatus(item.statusKey)),
    [laporan, singleMarkerMode]
  );

  const validPoints = useMemo(
    () =>
      scopedLaporan.filter((item) =>
        isValidCoordinatePair(item.latitude, item.longitude)
      ),
    [scopedLaporan]
  );

  const priorityZones = useMemo(
    () => (singleMarkerMode ? [] : computeRegionalPriorityZones(validPoints)),
    [validPoints, singleMarkerMode]
  );

  const provinceReportCounts = useMemo(() => {
    const counts = new Map();
    for (const item of validPoints) {
      const prov = canonicalizeProvinceName(item.wilayah);
      if (!prov) continue;
      counts.set(prov, (counts.get(prov) ?? 0) + 1);
    }
    return counts;
  }, [validPoints]);

  const canonicalSelectedProvince = useMemo(() => {
    if (!selectedProvince || selectedProvince === "semua") return "";
    return canonicalizeProvinceName(selectedProvince);
  }, [selectedProvince]);

  const invalidCoordCount = scopedLaporan.length - validPoints.length;

  // Inisialisasi instance Leaflet sekali per mount dengan cleanup aman untuk React 19 Strict Mode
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

    const initialCenter =
      singleMarkerMode && validPoints.length === 1
        ? [validPoints[0].latitude, validPoints[0].longitude]
        : INDONESIA_CENTER;
    const initialZoom =
      singleMarkerMode && validPoints.length === 1
        ? 13
        : INDONESIA_DEFAULT_ZOOM;

    const map = L.map(container, {
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: true,
      scrollWheelZoom: Boolean(scrollWheelZoom),
      wheelDebounceTime: 40,
      wheelPxPerZoomLevel: 90,
    });

    if (!map.getPane("provincePane")) {
      const provincePane = map.createPane("provincePane");
      provincePane.style.zIndex = "350";
    }

    mapRef.current = map;
    const markerMap = markerMapRef.current;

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

    // Sinkronkan ukuran kanvas Leaflet saat kontainer berubah (mis. panel detail dibuka/ditutup)
    scheduleInvalidate();
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleInvalidate)
        : null;
    resizeObserver?.observe(container);

    return () => {
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      resizeObserver?.disconnect();
      if (provincesLayerRef.current) {
        provincesLayerRef.current.clearLayers();
        provincesLayerRef.current = null;
      }
      provinceAttributionAddedRef.current = false;
      if (zonesLayerRef.current) {
        zonesLayerRef.current.clearLayers();
        zonesLayerRef.current = null;
      }
      if (userLocationLayerRef.current) {
        userLocationLayerRef.current.clearLayers();
        userLocationLayerRef.current = null;
      }
      if (markersLayerRef.current) {
        markersLayerRef.current.clearLayers();
        markersLayerRef.current = null;
      }
      markerMap.clear();
      prevSelectedIdRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [singleMarkerMode]);

  // Sinkronkan mode scrollWheelZoom tanpa membuat ulang peta
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (scrollWheelZoom) {
      map.scrollWheelZoom?.enable();
    } else {
      map.scrollWheelZoom?.disable();
    }
  }, [scrollWheelZoom]);

  // Sinkronkan layer basemap
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }

    const cfg = BASEMAP_LAYERS[effectiveBasemap] ?? BASEMAP_LAYERS.osm;
    const tileLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      maxNativeZoom: cfg.maxNativeZoom ?? cfg.maxZoom,
    });

    tileLayer.on("tileerror", () => {
      setTileError(true);
    });
    tileLayer.on("load", () => {
      setTileError(false);
    });

    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;
  }, [effectiveBasemap]);

  // Render layer batas 38 provinsi Indonesia (di bawah zona prioritas dan marker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const cleanupLayer = () => {
      if (provincesLayerRef.current) {
        map.removeLayer(provincesLayerRef.current);
        provincesLayerRef.current = null;
      }
      if (provinceAttributionAddedRef.current && map.attributionControl) {
        map.attributionControl.removeAttribution(PROVINCE_ATTRIBUTION);
        provinceAttributionAddedRef.current = false;
      }
    };

    cleanupLayer();

    if (singleMarkerMode || !showProvinceBoundaries) {
      return;
    }

    let cancelled = false;

    loadIndonesiaProvincesGeoJson()
      .then((geoData) => {
        if (cancelled || !mapRef.current || mapRef.current !== map) return;

        const getFeatureStyle = (feat) => {
          const provName =
            feat?.properties?.canonicalName ||
            canonicalizeProvinceName(feat?.properties?.PROVINSI ?? "");
          const count = provinceReportCounts.get(provName) ?? 0;
          const isSelected =
            Boolean(canonicalSelectedProvince) &&
            provName === canonicalSelectedProvince;

          if (isSelected) {
            return {
              weight: 2.5,
              color: "#C85A28",
              opacity: 0.95,
              fillColor: "#C85A28",
              fillOpacity: 0.22,
            };
          }

          if (count >= 3) {
            return {
              weight: 1,
              color: "#557029",
              opacity: 0.55,
              fillColor: "#DC2626",
              fillOpacity: 0.22,
            };
          }
          if (count >= 1) {
            return {
              weight: 1,
              color: "#557029",
              opacity: 0.55,
              fillColor: "#D97706",
              fillOpacity: 0.14,
            };
          }
          return {
            weight: 1,
            color: "#557029",
            opacity: 0.55,
            fillColor: "#557029",
            fillOpacity: 0.03,
          };
        };

        const geoLayer = L.geoJSON(geoData, {
          pane: "provincePane",
          style: getFeatureStyle,
          onEachFeature(feat, layer) {
            const provName =
              feat?.properties?.canonicalName ||
              canonicalizeProvinceName(feat?.properties?.PROVINSI ?? "");
            const count = provinceReportCounts.get(provName) ?? 0;

            layer.bindTooltip(
              () => buildSafeProvinceTooltipNode(provName, count),
              {
                sticky: true,
                direction: "top",
                offset: [0, -8],
              }
            );

            layer.on("mouseover", () => {
              const base = getFeatureStyle(feat);
              layer.setStyle({
                weight: 2,
                color: "#C85A28",
                opacity: 0.9,
                fillOpacity: Math.min(base.fillOpacity + 0.08, 0.35),
              });
              layer.bringToFront();
            });

            layer.on("mouseout", () => {
              geoLayer.resetStyle(layer);
            });

            layer.on("click", () => {
              if (
                provName &&
                typeof onSelectProvinceRef.current === "function"
              ) {
                onSelectProvinceRef.current(provName);
              }
            });
          },
        });

        geoLayer.addTo(map);
        provincesLayerRef.current = geoLayer;
        if (map.attributionControl && !provinceAttributionAddedRef.current) {
          map.attributionControl.addAttribution(PROVINCE_ATTRIBUTION);
          provinceAttributionAddedRef.current = true;
        }
      })
      .catch(() => {
        // Abaikan kegagalan muat TopoJSON agar peta titik tetap berfungsi normal
      });

    return () => {
      cancelled = true;
      cleanupLayer();
    };
  }, [
    singleMarkerMode,
    showProvinceBoundaries,
    provinceReportCounts,
    canonicalSelectedProvince,
  ]);

  // Render layer Zona Prioritas Daerah (lingkaran area + tooltip + pulse pusat)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (zonesLayerRef.current) {
      map.removeLayer(zonesLayerRef.current);
      zonesLayerRef.current = null;
    }

    if (singleMarkerMode || !showPriorityZones || priorityZones.length === 0) {
      return;
    }

    const group = L.layerGroup();

    // Render prioritas rendah dulu agar zona kritis tampil di lapisan paling atas
    const ordered = [...priorityZones].reverse();
    for (const zone of ordered) {
      const fillOpacity =
        zone.priorityKey === "kritis"
          ? 0.18
          : zone.priorityKey === "tinggi"
          ? 0.14
          : zone.priorityKey === "sedang"
          ? 0.11
          : 0.09;

      const circle = L.circle([zone.lat, zone.lng], {
        radius: zone.radiusMeters,
        color: zone.priorityMeta.strokeColor,
        weight: zone.priorityKey === "kritis" ? 2 : 1.5,
        dashArray: zone.priorityKey === "kritis" ? undefined : "6 4",
        fillColor: zone.priorityMeta.color,
        fillOpacity,
      });

      circle.bindTooltip(() => buildSafeZoneTooltipNode(zone), {
        sticky: true,
        direction: "top",
        offset: [0, -8],
      });

      group.addLayer(circle);

      const centerPulse = L.marker([zone.lat, zone.lng], {
        icon: createZoneCenterPulseIcon(zone.priorityMeta),
        interactive: false,
        keyboard: false,
        zIndexOffset: -200,
      });
      group.addLayer(centerPulse);
    }

    group.addTo(map);
    zonesLayerRef.current = group;
  }, [priorityZones, showPriorityZones, singleMarkerMode]);

  // Render marker + clustering secara efisien (tanpa rebuild saat selectedId berubah agar popup tetap terbuka)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (markersLayerRef.current) {
      map.removeLayer(markersLayerRef.current);
      markersLayerRef.current = null;
    }
    markerMapRef.current.clear();
    prevSelectedIdRef.current = null;

    const triggerPopOut = (item) => {
      if (typeof onPopOutRef.current === "function") {
        onPopOutRef.current(item);
      } else {
        setInternalPopOutReport(item);
      }
    };

    const layerGroup =
      clusterEnabled &&
      !singleMarkerMode &&
      typeof L.markerClusterGroup === "function"
        ? L.markerClusterGroup({
            chunkedLoading: true,
            maxClusterRadius: 48,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            iconCreateFunction(cluster) {
              const count = cluster.getChildCount();
              const children = cluster.getAllChildMarkers();
              let hasKritisOrTinggi = false;
              let hasKritis = false;
              for (const child of children) {
                const lvl = child?.options?._priorityLevel;
                const active = child?.options?._isActive;
                if (active && lvl === "kritis") {
                  hasKritis = true;
                  hasKritisOrTinggi = true;
                  break;
                }
                if (active && lvl === "tinggi") {
                  hasKritisOrTinggi = true;
                }
              }

              const cls =
                count >= 25 || (hasKritis && count >= 3)
                  ? "hotmap-cluster-lg"
                  : count >= 8 || hasKritisOrTinggi
                  ? "hotmap-cluster-md"
                  : "hotmap-cluster-sm";
              const pulseCls =
                count >= 8 || hasKritisOrTinggi ? " hm-cluster-pulse" : "";

              return L.divIcon({
                html: `<div class="hotmap-cluster-badge ${cls}${pulseCls}">${count}</div>`,
                className: "hotmap-cluster-icon",
                iconSize: [38, 38],
              });
            },
          })
        : L.layerGroup();

    for (const item of validPoints) {
      const priorityLevel = normalizePriorityLevel(item.tingkatKeparahan);
      const isActive = ACTIVE_PULSE_STATUSES.has(item.statusKey);

      const marker = L.marker([item.latitude, item.longitude], {
        icon: createStatusMarkerIcon(
          item.statusKey,
          item.tingkatKeparahan,
          false
        ),
        title: item.judul || "Titik Laporan Karhutla",
        zIndexOffset: priorityLevel === "kritis" ? 200 : 0,
        _priorityLevel: priorityLevel,
        _isActive: isActive,
        _statusKey: item.statusKey,
        _tingkatKeparahan: item.tingkatKeparahan,
      });

      marker.bindPopup(
        () => buildSafePopupNode(item, detailHrefPrefix, triggerPopOut),
        {
          maxWidth: 270,
        }
      );

      marker.on("click", () => {
        if (typeof onSelectReportRef.current === "function") {
          onSelectReportRef.current(item.id);
        }
      });

      layerGroup.addLayer(marker);
      markerMapRef.current.set(item.id, marker);
    }

    layerGroup.addTo(map);
    markersLayerRef.current = layerGroup;

    if (singleMarkerMode && validPoints.length === 1) {
      map.setView([validPoints[0].latitude, validPoints[0].longitude], 13, {
        animate: false,
      });
    }
  }, [validPoints, clusterEnabled, singleMarkerMode, detailHrefPrefix]);

  // Perbarui hanya ikon & zIndex marker sebelumnya dan saat ini ketika selectedId berubah
  useEffect(() => {
    const markerMap = markerMapRef.current;
    const prevId = prevSelectedIdRef.current;

    if (prevId && prevId !== selectedId) {
      const prevMarker = markerMap.get(prevId);
      if (prevMarker) {
        const prevStatus = prevMarker.options?._statusKey;
        const prevKeparahan = prevMarker.options?._tingkatKeparahan;
        const prevPriority = normalizePriorityLevel(prevKeparahan);
        prevMarker.setIcon(
          createStatusMarkerIcon(prevStatus, prevKeparahan, false)
        );
        prevMarker.setZIndexOffset(prevPriority === "kritis" ? 200 : 0);
      }
    }

    if (selectedId) {
      const nextMarker = markerMap.get(selectedId);
      if (nextMarker) {
        const nextStatus = nextMarker.options?._statusKey;
        const nextKeparahan = nextMarker.options?._tingkatKeparahan;
        nextMarker.setIcon(
          createStatusMarkerIcon(nextStatus, nextKeparahan, true)
        );
        nextMarker.setZIndexOffset(500);
      }
    }

    prevSelectedIdRef.current = selectedId;
  }, [selectedId, validPoints, clusterEnabled]);

  // Render marker lokasi pengguna (biru pulsing) saat tersedia
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userLocationLayerRef.current) {
      map.removeLayer(userLocationLayerRef.current);
      userLocationLayerRef.current = null;
    }

    if (!userLocation || !isValidCoordinatePair(userLocation.lat, userLocation.lng)) {
      return;
    }

    const group = L.layerGroup();

    if (
      typeof userLocation.accuracy === "number" &&
      userLocation.accuracy > 15 &&
      userLocation.accuracy <= 10000
    ) {
      L.circle([userLocation.lat, userLocation.lng], {
        radius: userLocation.accuracy,
        color: "#2563EB",
        weight: 1,
        fillColor: "#3B82F6",
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(group);
    }

    const userMarker = L.marker([userLocation.lat, userLocation.lng], {
      icon: createUserLocationIcon(),
      title: `Lokasi Anda (${userLocation.label})`,
      zIndexOffset: 650,
    });

    const tooltipEl = document.createElement("div");
    tooltipEl.textContent = userLocation.city
      ? `Lokasi Anda • ${userLocation.label} (${userLocation.city})`
      : `Lokasi Anda • ${userLocation.label}`;
    tooltipEl.style.fontSize = "11px";
    tooltipEl.style.fontWeight = "600";
    userMarker.bindTooltip(tooltipEl, { direction: "top", offset: [0, -14] });
    userMarker.addTo(group);

    group.addTo(map);
    userLocationLayerRef.current = group;
  }, [userLocation]);

  // Terbang ke target fokus saat pengguna klik baris daftar atau pilih wilayah
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;

    let popupTimer = null;

    if (focusTarget.resetIndonesia === true) {
      map.flyTo(INDONESIA_CENTER, INDONESIA_DEFAULT_ZOOM, {
        duration: 0.65,
      });
      return;
    }

    if (
      Array.isArray(focusTarget.bounds) &&
      focusTarget.bounds.length === 2
    ) {
      map.fitBounds(focusTarget.bounds, {
        padding: [28, 28],
        maxZoom: 9,
      });
      return;
    }

    if (isValidCoordinatePair(focusTarget.lat, focusTarget.lng)) {
      const marker = focusTarget.reportId
        ? markerMapRef.current.get(focusTarget.reportId)
        : null;
      const layerGroup = markersLayerRef.current;

      if (
        marker &&
        layerGroup &&
        typeof layerGroup.zoomToShowLayer === "function"
      ) {
        layerGroup.zoomToShowLayer(marker, () => {
          if (mapRef.current && marker && typeof marker.openPopup === "function") {
            marker.openPopup();
          }
        });
        return;
      }

      const zoom = focusTarget.zoom ?? Math.max(map.getZoom(), 11);
      map.flyTo([focusTarget.lat, focusTarget.lng], zoom, {
        duration: 0.65,
      });

      if (marker && typeof marker.openPopup === "function") {
        popupTimer = window.setTimeout(() => {
          if (mapRef.current && marker) {
            marker.openPopup();
          }
        }, 350);
      }
    }

    return () => {
      if (popupTimer) {
        window.clearTimeout(popupTimer);
      }
    };
  }, [focusTarget]);

  function handleFitAllMarkers() {
    const map = mapRef.current;
    if (!map) return;
    if (validPoints.length === 0) {
      map.setView(INDONESIA_CENTER, INDONESIA_DEFAULT_ZOOM, { animate: true });
      return;
    }
    if (validPoints.length === 1) {
      map.flyTo([validPoints[0].latitude, validPoints[0].longitude], 12, {
        duration: 0.6,
      });
      return;
    }
    const bounds = L.latLngBounds(
      validPoints.map((p) => [p.latitude, p.longitude])
    );
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
  }

  function handleResetIndonesia() {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo(INDONESIA_CENTER, INDONESIA_DEFAULT_ZOOM, { duration: 0.7 });
    setIsResettingCamera(true);
    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setIsResettingCamera(false);
    }, 520);
  }

  async function handleOpenMyLocationModal() {
    const perm = await checkGeolocationPermission();
    if (!mountedRef.current) return;
    setPermissionState(perm);
    setLocErrorText("");
    setLocStatusText("");
    setLocationModalOpen(true);
  }

  async function handleDetectMyLocation(mode = "auto") {
    setLocating(true);
    setLocErrorText("");
    setLocStatusText(
      mode === "ip"
        ? "Mengestimasi lokasi melalui IP & jaringan WiFi..."
        : "Mendeteksi posisi perangkat Anda..."
    );

    try {
      const result = await detectLocationProgressive({
        mode,
        onStageChange(_stage, msg) {
          if (mountedRef.current) setLocStatusText(msg);
        },
      });

      if (!mountedRef.current) return;
      setLocating(false);
      setLocationModalOpen(false);
      setUserLocation(result);

      if (mapRef.current) {
        const targetZoom = result.source === "ip" ? 11 : 14;
        mapRef.current.flyTo([result.lat, result.lng], targetZoom, {
          duration: 0.75,
        });
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const perm = await checkGeolocationPermission();
      if (!mountedRef.current) return;
      setPermissionState(perm);
      setLocating(false);
      setLocErrorText(
        err?.message || "Gagal mendeteksi lokasi Anda. Silakan coba lagi."
      );
    }
  }

  const internalPopOutPhotos =
    internalPopOutReport?.id && fotoByLaporanId
      ? fotoByLaporanId[internalPopOutReport.id] ?? []
      : [];

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-[#DCE0D5] bg-[#EEF2E4]">
      {/* Toolbar Kontrol Peta */}
      {showControls && (
        <div
          className={`border-b border-[#DCE0D5] bg-white/95 px-3 py-2.5 text-xs ${
            showActionControls
              ? "flex flex-col gap-2"
              : "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          }`}
        >
          {/* Sistem Switch Basemap dengan Indikator Geser Halus */}
          <div
            className={`relative grid items-center rounded-full border border-[#DCE0D5] bg-[#F7F8F2] p-1 ${
              showActionControls ? "w-full" : "w-full sm:w-auto sm:inline-grid"
            }`}
            style={{
              gridTemplateColumns: `repeat(${availableBasemaps.length}, minmax(0, 1fr))`,
            }}
            role="radiogroup"
            aria-label="Switch pilihan basemap peta"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-full bg-[#557029] shadow-xs transition-transform duration-300 ease-out"
              style={{
                width: `calc((100% - 8px) / ${availableBasemaps.length})`,
                transform: `translateX(${activeBasemapIndex * 100}%)`,
              }}
            />
            {availableBasemaps.map((layer) => {
              const isActive = effectiveBasemap === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => handleSelectBasemap(layer.id)}
                  className={`relative z-10 inline-flex items-center justify-center whitespace-nowrap rounded-full px-2.5 sm:px-3.5 py-1.5 text-center text-[11px] sm:text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? "text-white"
                      : "text-[#4A5243] hover:text-[#2C3325]"
                  }`}
                >
                  {layer.label}
                </button>
              );
            })}
          </div>

          {/* Kontrol Aksi + Zona Prioritas + Lokasi Saya + Reset Kamera */}
          <div
            className={
              showActionControls
                ? "flex flex-wrap items-center gap-2 w-full"
                : "flex flex-wrap w-full sm:w-auto sm:ml-auto items-center justify-end gap-2"
            }
          >
            {!singleMarkerMode && (
              <button
                type="button"
                onClick={() => setShowProvinceBoundaries((prev) => !prev)}
                aria-pressed={showProvinceBoundaries}
                title="Tampilkan atau sembunyikan batas 38 provinsi Indonesia"
                className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  showActionControls ? "flex-1 sm:flex-none" : ""
                } ${
                  showProvinceBoundaries
                    ? "border-[#557029] bg-[#EEF2E4] text-[#3F561E]"
                    : "border-[#8A947D] bg-white text-[#6B7263] hover:bg-[#F7F8F2]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    showProvinceBoundaries ? "bg-[#557029]" : "bg-[#9CA3AF]"
                  }`}
                />
                <span>
                  Batas Provinsi: {showProvinceBoundaries ? "Aktif" : "Mati"}
                </span>
              </button>
            )}

            {!singleMarkerMode && (
              <button
                type="button"
                onClick={() => setShowPriorityZones((prev) => !prev)}
                aria-pressed={showPriorityZones}
                title="Tampilkan atau sembunyikan lingkaran zona prioritas daerah"
                className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  showActionControls ? "flex-1 sm:flex-none" : ""
                } ${
                  showPriorityZones
                    ? "border-[#C85A28] bg-[#FDF2EA] text-[#9B3417]"
                    : "border-[#8A947D] bg-white text-[#6B7263] hover:bg-[#F7F8F2]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    showPriorityZones ? "bg-[#DC2626]" : "bg-[#9CA3AF]"
                  }`}
                />
                <span>Zona Prioritas: {showPriorityZones ? "Aktif" : "Mati"}</span>
              </button>
            )}

            {showActionControls && !singleMarkerMode && (
              <button
                type="button"
                onClick={() => setClusterEnabled((prev) => !prev)}
                className={`inline-flex flex-1 sm:flex-none items-center justify-center rounded-full border px-3 py-1.5 font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  clusterEnabled
                    ? "border-[#557029] bg-[#EEF2E4] text-[#557029]"
                    : "border-[#8A947D] bg-white text-[#6B7263] hover:bg-[#F7F8F2]"
                }`}
              >
                Klaster: {clusterEnabled ? "Aktif" : "Mati"}
              </button>
            )}

            {showActionControls && (
              <button
                type="button"
                onClick={handleFitAllMarkers}
                className="inline-flex flex-1 sm:flex-none items-center justify-center rounded-full border border-[#8A947D] bg-white px-3 py-1.5 font-semibold text-[#2C3325] transition-all duration-200 hover:border-[#557029] hover:bg-[#EEF2E4] active:scale-[0.98] cursor-pointer"
              >
                Fokus Titik ({validPoints.length})
              </button>
            )}

            {showActionControls && (
              <button
                type="button"
                onClick={handleOpenMyLocationModal}
                title="Deteksi dan pusatkan peta ke lokasi saya (GPS / WiFi / IP)"
                className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                  userLocation
                    ? "border-[#2563EB] bg-[#EBF4FF] text-[#1E62B5]"
                    : "border-[#8A947D] bg-white text-[#2C3325] hover:border-[#2563EB] hover:bg-[#EBF4FF] hover:text-[#1E62B5]"
                }`}
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0"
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
                <span>Lokasi Saya</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleResetIndonesia}
              title="Reset kamera ke seluruh peta Indonesia"
              aria-label="Reset kamera ke peta Indonesia"
              className={`group inline-flex items-center justify-center gap-1.5 rounded-full border border-[#8A947D] bg-white px-3 py-1.5 font-semibold text-[#2C3325] transition-all duration-200 hover:border-[#557029] hover:bg-[#F7F8F2] hover:text-[#557029] active:scale-[0.98] cursor-pointer ${
                showActionControls ? "flex-1 sm:flex-none sm:ml-auto" : "w-full sm:w-auto"
              }`}
            >
              <svg
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-500 ease-out group-hover:-rotate-45 ${
                  isResettingCamera ? "-rotate-180" : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>Reset Peta Indonesia</span>
            </button>
          </div>
        </div>
      )}

      {/* Kanvas Leaflet */}
      <div className={`relative w-full ${heightClass}`}>
        <div
          ref={containerRef}
          data-allow-wheel="true"
          className="h-full w-full"
          aria-label="Peta Interaktif Sebaran Laporan Karhutla"
        />

        {/* Peringatan Tile Error */}
        {tileError && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-400 -translate-x-1/2 rounded-lg border border-[#E5B8A7] bg-[#FDF2EA]/95 px-3 py-1.5 text-[11px] font-medium text-[#9B4017] shadow-sm">
            Sebagian tile peta gagal dimuat. Anda dapat mengganti basemap pada tombol di atas.
          </div>
        )}

        {/* Indikator Lokasi Pengguna Aktif */}
        {userLocation && (
          <div className="absolute bottom-3 left-3 z-400 flex items-center gap-2 rounded-full border border-[#BBD7F6] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#1E62B5] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
            <span>
              {userLocation.label}
              {userLocation.city ? ` (${userLocation.city})` : ""}
              {userLocation.accuracy ? ` • ±${userLocation.accuracy} m` : ""}
            </span>
            <button
              type="button"
              onClick={() => setUserLocation(null)}
              aria-label="Hapus penanda lokasi saya"
              className="ml-0.5 rounded-full px-1 text-[#6B7263] hover:text-[#2C3325] cursor-pointer"
            >
              &times;
            </button>
          </div>
        )}

        {/* Indikator Empty State pada Peta */}
        {validPoints.length === 0 && !singleMarkerMode && (
          <div className="pointer-events-none absolute bottom-12 left-1/2 z-400 -translate-x-1/2 rounded-lg border border-[#8A947D] bg-white/95 px-3.5 py-2 text-xs font-medium text-[#4A5243] shadow-sm text-center">
            Belum ada titik laporan dengan koordinat valid untuk filter saat ini.
          </div>
        )}
      </div>

      {/* Footer Legenda Status + Skala Prioritas Daerah & Disclaimer GIS */}
      {showLegend && (
        <div className="space-y-2 border-t border-[#DCE0D5] bg-white/95 px-3.5 py-2.5 text-[11px] text-[#4A5243]">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
            {/* Legenda Status (khusus status yang sudah diverifikasi) */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-bold uppercase tracking-wider text-[10px] text-[#6B7263]">
                Status:
              </span>
              {VERIFIED_MAP_STATUSES.map((key) => {
                const meta = STATUS_META[key];
                if (!meta) return null;
                return (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 font-medium"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dotColor}`} />
                    {meta.label}
                  </span>
                );
              })}
            </div>

            {/* Legenda Skala Prioritas Daerah */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-bold uppercase tracking-wider text-[10px] text-[#6B7263]">
                Skala Prioritas Daerah:
              </span>
              {PRIORITY_LEVEL_ORDER.map((levelKey) => {
                const pMeta = PRIORITY_ANIMATION_META[levelKey];
                return (
                  <span
                    key={levelKey}
                    className="inline-flex items-center gap-1.5 font-medium"
                  >
                    <span
                      className="inline-flex h-3 w-3 items-center justify-center rounded-full border-2"
                      style={{
                        borderColor: pMeta.color,
                        backgroundColor: `${pMeta.color}24`,
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: pMeta.color }}
                      />
                    </span>
                    <span>{pMeta.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2E4] pt-2 text-[#6B7263]">
            <span>
              Titik menunjukkan <strong>laporan warga</strong>, bukan deteksi
              hotspot satelit.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {!singleMarkerMode && showPriorityZones && priorityZones.length > 0 && (
                <span className="rounded bg-[#FDF2EA] px-2 py-0.5 font-semibold text-[#9B3417]">
                  {priorityZones.length} zona prioritas aktif
                </span>
              )}
              {invalidCoordCount > 0 && (
                <span className="rounded bg-[#FEF5E7] px-2 py-0.5 font-semibold text-[#B5651D]">
                  {invalidCoordCount} laporan tanpa koordinat valid
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Izin GPS / WiFi / Estimasi IP */}
      <LocationPermissionModal
        isOpen={locationModalOpen}
        permissionState={permissionState}
        isLoading={locating}
        statusText={locStatusText}
        errorText={locErrorText}
        onAllowGps={() => handleDetectMyLocation("auto")}
        onUseIpFallback={() => handleDetectMyLocation("ip")}
        onClose={() => setLocationModalOpen(false)}
      />

      {/* Pop-Out Modal Built-In (aktif otomatis jika caller seperti Beranda tidak memasang onPopOutReport) */}
      {!onPopOutReport && internalPopOutReport && (
        <ReportPopOutModal
          report={internalPopOutReport}
          fotoList={internalPopOutPhotos}
          detailHrefPrefix={detailHrefPrefix}
          onClose={() => setInternalPopOutReport(null)}
        />
      )}
    </div>
  );
}
