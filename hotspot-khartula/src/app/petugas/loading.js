import StepLoadingOverlay from "@/components/ui/StepLoadingOverlay";

const PETUGAS_LOADING_STEPS = [
  "Memverifikasi sesi petugas...",
  "Memuat daftar penugasan & peta GIS...",
  "Menyiapkan tampilan penanganan...",
];

export default function PetugasLoading() {
  return (
    <StepLoadingOverlay
      title="Memuat Portal Petugas"
      steps={PETUGAS_LOADING_STEPS}
      minHeightClass="min-h-[60vh]"
    />
  );
}
