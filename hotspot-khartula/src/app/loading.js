import StepLoadingOverlay from "@/components/ui/StepLoadingOverlay";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-[#F7F8F2] text-[#2C3325] flex items-center justify-center font-sans">
      <StepLoadingOverlay
        title="Memuat HotMap..."
        minHeightClass="min-h-screen"
      />
    </div>
  );
}
