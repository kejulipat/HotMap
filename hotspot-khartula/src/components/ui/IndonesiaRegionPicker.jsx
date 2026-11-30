"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  formatIndonesianAddress,
  getDistricts,
  getProvinces,
  getRegencies,
  getVillages,
} from "@/lib/indonesia-regions";

export default function IndonesiaRegionPicker({
  depth = 4,
  disabled = false,
  onSelectRegion,
  title = "Pemilih Wilayah Administratif Indonesia",
  description = "Pilih wilayah resmi untuk mengisi nama daerah/alamat secara otomatis dan akurat.",
}) {
  const effectiveDepth = Math.min(4, Math.max(1, Number(depth) || 4));
  const baseId = useId();

  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);

  const [selectedProvinceId, setSelectedProvinceId] = useState("");
  const [selectedRegencyId, setSelectedRegencyId] = useState("");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [selectedVillageId, setSelectedVillageId] = useState("");

  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingRegencies, setLoadingRegencies] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const regencyReqRef = useRef(0);
  const districtReqRef = useRef(0);
  const villageReqRef = useRef(0);

  useEffect(() => {
    let active = true;
    async function loadProvinces() {
      try {
        const list = await getProvinces();
        if (!active) return;
        setProvinces(list);
        setErrorMessage("");
      } catch (err) {
        if (!active) return;
        setErrorMessage(err?.message || "Gagal memuat daftar provinsi.");
      } finally {
        if (active) setLoadingProvinces(false);
      }
    }
    loadProvinces();
    return () => {
      active = false;
    };
  }, []);

  function emitSelection({ province = null, regency = null, district = null, village = null }) {
    if (typeof onSelectRegion !== "function") return;
    onSelectRegion({
      province,
      regency,
      district,
      village,
      formattedAddress: formatIndonesianAddress({
        province,
        regency,
        district,
        village,
      }),
    });
  }

  async function handleProvinceChange(nextId) {
    setSelectedProvinceId(nextId);
    setSelectedRegencyId("");
    setSelectedDistrictId("");
    setSelectedVillageId("");
    setRegencies([]);
    setDistricts([]);
    setVillages([]);
    setErrorMessage("");

    regencyReqRef.current += 1;
    districtReqRef.current += 1;
    villageReqRef.current += 1;
    const reqId = regencyReqRef.current;

    const provinceObj = provinces.find((item) => item.id === nextId) ?? null;
    emitSelection({ province: provinceObj });

    if (!nextId || effectiveDepth < 2) {
      setLoadingRegencies(false);
      return;
    }

    setLoadingRegencies(true);
    try {
      const list = await getRegencies(nextId);
      if (regencyReqRef.current !== reqId) return;
      setRegencies(list);
    } catch (err) {
      if (regencyReqRef.current !== reqId) return;
      setErrorMessage(err?.message || "Gagal memuat daftar kabupaten/kota.");
    } finally {
      if (regencyReqRef.current === reqId) {
        setLoadingRegencies(false);
      }
    }
  }

  async function handleRegencyChange(nextId) {
    setSelectedRegencyId(nextId);
    setSelectedDistrictId("");
    setSelectedVillageId("");
    setDistricts([]);
    setVillages([]);
    setErrorMessage("");

    districtReqRef.current += 1;
    villageReqRef.current += 1;
    const reqId = districtReqRef.current;

    const provinceObj =
      provinces.find((item) => item.id === selectedProvinceId) ?? null;
    const regencyObj = regencies.find((item) => item.id === nextId) ?? null;
    emitSelection({ province: provinceObj, regency: regencyObj });

    if (!nextId || effectiveDepth < 3) {
      setLoadingDistricts(false);
      return;
    }

    setLoadingDistricts(true);
    try {
      const list = await getDistricts(nextId);
      if (districtReqRef.current !== reqId) return;
      setDistricts(list);
    } catch (err) {
      if (districtReqRef.current !== reqId) return;
      setErrorMessage(err?.message || "Gagal memuat daftar kecamatan.");
    } finally {
      if (districtReqRef.current === reqId) {
        setLoadingDistricts(false);
      }
    }
  }

  async function handleDistrictChange(nextId) {
    setSelectedDistrictId(nextId);
    setSelectedVillageId("");
    setVillages([]);
    setErrorMessage("");

    villageReqRef.current += 1;
    const reqId = villageReqRef.current;

    const provinceObj =
      provinces.find((item) => item.id === selectedProvinceId) ?? null;
    const regencyObj =
      regencies.find((item) => item.id === selectedRegencyId) ?? null;
    const districtObj = districts.find((item) => item.id === nextId) ?? null;
    emitSelection({
      province: provinceObj,
      regency: regencyObj,
      district: districtObj,
    });

    if (!nextId || effectiveDepth < 4) {
      setLoadingVillages(false);
      return;
    }

    setLoadingVillages(true);
    try {
      const list = await getVillages(nextId);
      if (villageReqRef.current !== reqId) return;
      setVillages(list);
    } catch (err) {
      if (villageReqRef.current !== reqId) return;
      setErrorMessage(err?.message || "Gagal memuat daftar kelurahan/desa.");
    } finally {
      if (villageReqRef.current === reqId) {
        setLoadingVillages(false);
      }
    }
  }

  function handleVillageChange(nextId) {
    setSelectedVillageId(nextId);
    const provinceObj =
      provinces.find((item) => item.id === selectedProvinceId) ?? null;
    const regencyObj =
      regencies.find((item) => item.id === selectedRegencyId) ?? null;
    const districtObj =
      districts.find((item) => item.id === selectedDistrictId) ?? null;
    const villageObj = villages.find((item) => item.id === nextId) ?? null;

    emitSelection({
      province: provinceObj,
      regency: regencyObj,
      district: districtObj,
      village: villageObj,
    });
  }

  function handleReset() {
    regencyReqRef.current += 1;
    districtReqRef.current += 1;
    villageReqRef.current += 1;
    setSelectedProvinceId("");
    setSelectedRegencyId("");
    setSelectedDistrictId("");
    setSelectedVillageId("");
    setRegencies([]);
    setDistricts([]);
    setVillages([]);
    setLoadingRegencies(false);
    setLoadingDistricts(false);
    setLoadingVillages(false);
    setErrorMessage("");
    emitSelection({});
  }

  const hasSelection = Boolean(
    selectedProvinceId || selectedRegencyId || selectedDistrictId || selectedVillageId
  );

  const gridColsClass =
    effectiveDepth <= 2
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className="rounded-xl border border-[#DCE0D5] bg-[#F7F8F2]/80 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#2C3325]">{title}</p>
          <p className="text-[11px] text-[#6B7263]">{description}</p>
        </div>
        {hasSelection && (
          <button
            type="button"
            disabled={disabled}
            onClick={handleReset}
            className="rounded-md border border-[#8A947D] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4A5243] hover:bg-[#EEF2E4] disabled:opacity-50 cursor-pointer"
          >
            Reset Pilihan
          </button>
        )}
      </div>

      {errorMessage && (
        <p
          role="status"
          className="rounded-lg border border-[#E5B8A7] bg-[#FDF2EA] px-3 py-2 text-[11px] text-[#9B4017]"
        >
          {errorMessage}
        </p>
      )}

      <div className={`grid ${gridColsClass} gap-3`}>
        {/* Provinsi */}
        <div>
          <label
            htmlFor={`${baseId}-prov`}
            className="flex items-center justify-between text-[11px] font-semibold text-[#4A5243] mb-1"
          >
            <span>Provinsi</span>
            {loadingProvinces && (
              <span className="text-[10px] font-normal text-[#557029]">
                Memuat...
              </span>
            )}
          </label>
          <select
            id={`${baseId}-prov`}
            disabled={disabled || loadingProvinces}
            value={selectedProvinceId}
            onChange={(e) => handleProvinceChange(e.target.value)}
            className="w-full rounded-lg border border-[#8A947D] bg-white px-3 py-2 text-xs sm:text-sm text-[#2C3325] focus:border-[#557029] focus:outline-none disabled:opacity-60"
          >
            <option value="">
              {loadingProvinces ? "Memuat provinsi..." : "-- Pilih Provinsi --"}
            </option>
            {provinces.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {/* Kabupaten / Kota */}
        {effectiveDepth >= 2 && (
          <div>
            <label
              htmlFor={`${baseId}-reg`}
              className="flex items-center justify-between text-[11px] font-semibold text-[#4A5243] mb-1"
            >
              <span>Kabupaten / Kota</span>
              {loadingRegencies && (
                <span className="text-[10px] font-normal text-[#557029]">
                  Memuat...
                </span>
              )}
            </label>
            <select
              id={`${baseId}-reg`}
              disabled={disabled || !selectedProvinceId || loadingRegencies}
              value={selectedRegencyId}
              onChange={(e) => handleRegencyChange(e.target.value)}
              className="w-full rounded-lg border border-[#8A947D] bg-white px-3 py-2 text-xs sm:text-sm text-[#2C3325] focus:border-[#557029] focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {!selectedProvinceId
                  ? "Pilih provinsi dulu"
                  : loadingRegencies
                  ? "Memuat kab/kota..."
                  : "-- Pilih Kab/Kota --"}
              </option>
              {regencies.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Kecamatan */}
        {effectiveDepth >= 3 && (
          <div>
            <label
              htmlFor={`${baseId}-dist`}
              className="flex items-center justify-between text-[11px] font-semibold text-[#4A5243] mb-1"
            >
              <span>Kecamatan</span>
              {loadingDistricts && (
                <span className="text-[10px] font-normal text-[#557029]">
                  Memuat...
                </span>
              )}
            </label>
            <select
              id={`${baseId}-dist`}
              disabled={disabled || !selectedRegencyId || loadingDistricts}
              value={selectedDistrictId}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full rounded-lg border border-[#8A947D] bg-white px-3 py-2 text-xs sm:text-sm text-[#2C3325] focus:border-[#557029] focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {!selectedRegencyId
                  ? "Pilih kab/kota dulu"
                  : loadingDistricts
                  ? "Memuat kecamatan..."
                  : "-- Pilih Kecamatan --"}
              </option>
              {districts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Kelurahan / Desa */}
        {effectiveDepth >= 4 && (
          <div>
            <label
              htmlFor={`${baseId}-vill`}
              className="flex items-center justify-between text-[11px] font-semibold text-[#4A5243] mb-1"
            >
              <span>Kelurahan / Desa</span>
              {loadingVillages && (
                <span className="text-[10px] font-normal text-[#557029]">
                  Memuat...
                </span>
              )}
            </label>
            <select
              id={`${baseId}-vill`}
              disabled={disabled || !selectedDistrictId || loadingVillages}
              value={selectedVillageId}
              onChange={(e) => handleVillageChange(e.target.value)}
              className="w-full rounded-lg border border-[#8A947D] bg-white px-3 py-2 text-xs sm:text-sm text-[#2C3325] focus:border-[#557029] focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {!selectedDistrictId
                  ? "Pilih kecamatan dulu"
                  : loadingVillages
                  ? "Memuat desa/kel..."
                  : "-- Pilih Desa/Kel. --"}
              </option>
              {villages.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
