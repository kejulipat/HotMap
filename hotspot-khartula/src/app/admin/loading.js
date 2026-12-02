import StepLoadingOverlay from "@/components/ui/StepLoadingOverlay";

export default function AdminLoading() {
  return (
    <StepLoadingOverlay
      title="Memuat Panel Admin..."
      minHeightClass="min-h-[60vh]"
    />
  );
}
