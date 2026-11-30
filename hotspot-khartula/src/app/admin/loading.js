import StepLoadingOverlay from "@/components/ui/StepLoadingOverlay";

const ADMIN_LOADING_STEPS = [
  "Memverifikasi sesi admin...",
  "Memuat laporan, wilayah & penugasan...",
  "Menyiapkan dashboard operasional...",
];

export default function AdminLoading() {
  return (
    <StepLoadingOverlay
      title="Memuat Panel Admin"
      steps={ADMIN_LOADING_STEPS}
      minHeightClass="min-h-[60vh]"
    />
  );
}
