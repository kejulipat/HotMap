import PublicBeritaExplorer from "@/components/berita/PublicBeritaExplorer";
import PublicShell from "@/components/layout/PublicShell";
import {
  Breadcrumb,
  EmptyState,
  ErrorBanner,
} from "@/components/ui/SharedUI";
import { getCurrentUserWithRole } from "@/lib/auth";
import {
  hasHtmlMarkup,
  sanitizeBeritaHtml,
  stripHtmlToText,
} from "@/lib/html-sanitizer";
import { fetchBeritaList } from "@/lib/normalizers";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Berita",
  description: "Daftar berita dan informasi terkini terkait kebakaran hutan dan lahan.",
};

function buildBeritaExcerpt(berita, plainText, maxLength = 160) {
  const summary = String(berita?.ringkasan ?? "").trim();
  if (summary) return summary;
  if (!plainText) return "";
  if (plainText.length <= maxLength) return plainText;
  return `${plainText.slice(0, maxLength).trimEnd()}…`;
}

export default async function BeritaPage({ searchParams }) {
  const [{ supabase, user, profile, role }, resolvedParams] = await Promise.all([
    getCurrentUserWithRole(),
    searchParams,
  ]);
  const initialQuery =
    typeof resolvedParams?.q === "string" ? resolvedParams.q.trim() : "";

  const { beritaList, tableReady, error } = await fetchBeritaList(supabase, 50);

  const preparedBeritaList = beritaList.map((berita) => {
    const rawContent = berita.isi ?? "";
    const hasHtml = hasHtmlMarkup(rawContent);
    const safeHtml = hasHtml ? sanitizeBeritaHtml(rawContent) : "";
    const plainText = stripHtmlToText(rawContent);
    const excerpt = buildBeritaExcerpt(berita, plainText);
    return {
      ...berita,
      isi: hasHtml ? "" : rawContent,
      hasHtml,
      safeHtml,
      plainText,
      excerpt,
    };
  });

  const currentUser = user
    ? {
        id: user.id,
        email: user.email ?? "",
        fullName: profile?.full_name ?? "",
        role,
      }
    : null;

  return (
    <PublicShell currentUser={currentUser}>
      <div className="space-y-2">
        <Breadcrumb
          items={[{ label: "Beranda", href: "/" }, { label: "Berita" }]}
        />
        <h1 className="font-serif text-[30px] sm:text-[36px] font-bold text-[#2C3325] leading-tight">
          Berita &amp; Informasi Karhutla
        </h1>
        <p className="text-[14px] text-[#6B7263]">
          Informasi resmi, peringatan dini, dan laporan penanganan kebakaran
          hutan dan lahan.
        </p>
      </div>

      {error && (
        <ErrorBanner message="Gagal memuat daftar berita dari database." />
      )}

      {!tableReady ? (
        <EmptyState
          title="Modul Berita Menunggu Inisialisasi Tabel"
          description="Tabel publik `berita` belum tersedia di database Supabase."
          actionLabel="Kembali ke Beranda"
          actionHref="/"
        />
      ) : (
        <PublicBeritaExplorer
          beritaList={preparedBeritaList}
          initialSearch={initialQuery}
        />
      )}
    </PublicShell>
  );
}
