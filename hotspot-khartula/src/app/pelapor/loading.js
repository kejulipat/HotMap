import StepLoadingOverlay from "@/components/ui/StepLoadingOverlay";

const PELAPOR_LOADING_STEPS = [
  "Memverifikasi akun pelapor...",
  "Memuat riwayat laporan Anda...",
  "Menyiapkan tampilan pelaporan...",
];

export default function PelaporLoading() {
  return (
    <StepLoadingOverlay
      title="Memuat Portal Pelapor"
      steps={PELAPOR_LOADING_STEPS}
      minHeightClass="min-h-[60vh]"
    />
  );
}
