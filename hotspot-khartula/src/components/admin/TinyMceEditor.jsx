"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const TinyMceReactEditor = dynamic(
  () => import("@tinymce/tinymce-react").then((mod) => mod.Editor),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full flex-col justify-between rounded-lg border border-[#8A947D] bg-[#F7F8F2] p-4 animate-pulse">
        <div className="flex flex-wrap gap-2 border-b border-[#DCE0D5] pb-3">
          <div className="h-6 w-16 rounded bg-[#DCE0D5]" />
          <div className="h-6 w-24 rounded bg-[#DCE0D5]" />
          <div className="h-6 w-20 rounded bg-[#DCE0D5]" />
          <div className="h-6 w-28 rounded bg-[#DCE0D5]" />
        </div>
        <div className="flex flex-1 flex-col justify-center items-center gap-2 text-center">
          <span className="h-5 w-5 rounded-full border-2 border-[#557029] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-[#6B7263]">
            Memuat editor berita TinyMCE...
          </p>
        </div>
        <div className="h-4 w-32 rounded bg-[#DCE0D5]" />
      </div>
    ),
  }
);

const EDITOR_INIT_CONFIG = {
  height: 360,
  menubar: false,
  branding: false,
  promotion: false,
  plugins: ["lists", "link", "table", "wordcount", "autolink", "code"],
  toolbar:
    "undo redo | blocks | bold italic underline strikethrough | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | blockquote link table | removeformat",
  block_formats: "Paragraf=p; Judul Bagian=h2; Subjudul=h3; Sub-subjudul=h4",
  link_default_target: "_blank",
  link_assume_external_targets: "https",
  content_style: [
    "body { font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.7; color: #2C3325; background-color: #FFFFFF; margin: 12px 14px; }",
    "h2, h3, h4 { color: #1E2518; font-weight: 700; margin-top: 1.1em; margin-bottom: 0.45em; }",
    "p { margin: 0 0 0.75em; }",
    "a { color: #557029; text-decoration: underline; }",
    "blockquote { border-left: 3px solid #557029; margin: 0.85em 0; padding: 0.25em 0 0.25em 0.9em; color: #4A5243; background: #F7F8F2; }",
    "table { border-collapse: collapse; width: 100%; margin: 0.75em 0; }",
    "th, td { border: 1px solid #DCE0D5; padding: 6px 10px; text-align: left; }",
    "th { background-color: #EEF2E4; font-weight: 600; }",
  ].join(" "),
};

export default function TinyMceEditor({
  id = "berita-isi",
  name = "isi",
  initialValue = "",
  disabled = false,
  onChange,
}) {
  const [value, setValue] = useState(() => String(initialValue ?? ""));
  const [isReady, setIsReady] = useState(false);

  function handleEditorChange(nextHtml) {
    setValue(nextHtml);
    if (typeof onChange === "function") {
      onChange(nextHtml);
    }
  }

  return (
    <div className="relative min-h-[360px] rounded-lg overflow-hidden">
      <input type="hidden" name={name} value={value} />

      {!isReady && (
        <div
          aria-live="polite"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg border border-[#8A947D] bg-[#F7F8F2]/95 text-center"
        >
          <span className="h-5 w-5 rounded-full border-2 border-[#557029] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-[#6B7263]">
            Menyiapkan editor teks kaya TinyMCE...
          </p>
        </div>
      )}

      <div
        className={`rounded-lg border border-[#8A947D] overflow-hidden ${
          disabled ? "opacity-65 pointer-events-none" : ""
        }`}
      >
        <TinyMceReactEditor
          id={id}
          tinymceScriptSrc="/tinymce/tinymce.min.js"
          licenseKey="gpl"
          initialValue={String(initialValue ?? "")}
          disabled={disabled}
          onInit={() => setIsReady(true)}
          onEditorChange={handleEditorChange}
          init={EDITOR_INIT_CONFIG}
        />
      </div>
    </div>
  );
}
