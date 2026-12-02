import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell from "@/components/layout/PublicShell";
import {
  Breadcrumb,
  EmptyState,
  ErrorBanner,
} from "@/components/ui/SharedUI";
import { getCurrentUserWithRole } from "@/lib/auth";
import { formatDate } from "@/lib/formatters";
import {
  hasHtmlMarkup,
  sanitizeBeritaHtml,
  stripHtmlToText,
} from "@/lib/html-sanitizer";
import { fetchBeritaById } from "@/lib/normalizers";

export const dynamic = "force-dynamic";

function safeDecodeId(rawId) {
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}

const getCachedBeritaDetail = cache(async (decodedId) => {
  const session = await getCurrentUserWithRole();
  const result = await fetchBeritaById(session.supabase, decodedId);
  return { session, ...result };
});

function canUseNextImage(url) {
  if (!url || typeof url !== "string") return false;
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co")
    );
  } catch {
    return false;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const decodedId = safeDecodeId(id);
  const { session, berita, tableReady, error } =
    await getCachedBeritaDetail(decodedId);

  const isAdmin = Boolean(session.user && session.role === "admin");
  const visibleBerita =
    berita && (berita.status === "published" || isAdmin) ? berita : null;

  if (!visibleBerita) {
    if (tableReady && !error) {
      notFound();
    }
    return {
      title: "Berita Tidak Ditemukan",
      description:
        "Artikel berita yang Anda cari tidak tersedia, belum dipublikasikan, atau sudah dihapus.",
    };
  }

  const rawSummary = String(visibleBerita.ringkasan ?? "").trim();
  const plainBody = stripHtmlToText(visibleBerita.isi ?? "");
  const excerpt =
    plainBody.length > 160
      ? `${plainBody.slice(0, 160).trimEnd()}…`
      : plainBody;
  const description =
    rawSummary ||
    excerpt ||
    "Informasi lengkap berita kebakaran hutan dan lahan.";

  return {
    title: visibleBerita.judul,
    description,
    openGraph: {
      title: visibleBerita.judul,
      description,
      type: "article",
      ...(visibleBerita.gambarUrl
        ? {
            images: [
              {
                url: visibleBerita.gambarUrl,
                alt: visibleBerita.judul,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function DetailBeritaPage({ params }) {
  const { id } = await params;
  const decodedId = safeDecodeId(id);

  const { session, berita, tableReady, error } =
    await getCachedBeritaDetail(decodedId);
  const { user, profile, role } = session;

  const isAdmin = Boolean(user && role === "admin");
  const visibleBerita =
    berita && (berita.status === "published" || isAdmin)
      ? berita
      : null;

  if (tableReady && !error && !visibleBerita) {
    notFound();
  }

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
      <Breadcrumb
        items={[
          { label: "Beranda", href: "/" },
          { label: "Berita", href: "/berita" },
          { label: visibleBerita ? visibleBerita.judul : "Detail Berita" },
        ]}
      />

      {error && (
        <ErrorBanner message="Terjadi kesalahan saat membaca detail berita." />
      )}

      {!tableReady ? (
        <EmptyState
          title="Tabel Berita Belum Tersedia"
          description="Artikel belum dapat dimuat karena tabel `berita` belum tersedia di database Supabase."
          actionLabel="Kembali ke Daftar Berita"
          actionHref="/berita"
        />
      ) : !visibleBerita ? (
        <EmptyState
          title="Berita tidak ditemukan"
          description={`Artikel dengan pengenal "${decodedId}" tidak tersedia, belum dipublikasikan, atau sudah dihapus.`}
          actionLabel="Lihat Semua Berita"
          actionHref="/berita"
        />
      ) : (
        <article className="mx-auto max-w-3xl rounded-2xl border border-[#DCE0D5] bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <header className="space-y-3 border-b border-[#DCE0D5] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-block rounded-md bg-[#EEF2E4] px-2.5 py-1 text-xs font-semibold capitalize text-[#557029]">
                {visibleBerita.kategori || "Informasi Karhutla"}
              </span>

              {isAdmin && (
                <Link
                  href={`/admin/berita?edit=${encodeURIComponent(visibleBerita.id)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#557029] hover:bg-[#465D21] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                  <span>Edit Berita</span>
                </Link>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#2C3325] leading-snug">
              {visibleBerita.judul}
            </h1>
            {visibleBerita.ringkasan && (
              <p className="text-sm text-[#6B7263]">{visibleBerita.ringkasan}</p>
            )}
            <p className="text-xs text-[#6B7263]">
              Dipublikasikan {formatDate(visibleBerita.tanggal, "long")} &bull; Oleh{" "}
              <span className="font-semibold text-[#2C3325]">
                {visibleBerita.penulis}
              </span>
            </p>
          </header>

          {visibleBerita.gambarUrl && (
            <div className="relative h-64 w-full overflow-hidden rounded-xl border border-[#DCE0D5] bg-[#EEF2E4]">
              {canUseNextImage(visibleBerita.gambarUrl) ? (
                <Image
                  src={visibleBerita.gambarUrl}
                  alt={visibleBerita.judul}
                  fill
                  sizes="(max-width: 768px) 100vw, 768px"
                  className="object-cover"
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={visibleBerita.gambarUrl}
                  alt={visibleBerita.judul}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          )}

          {!visibleBerita.isi ? (
            <p className="text-sm text-[#6B7263]">
              Konten artikel belum tersedia.
            </p>
          ) : hasHtmlMarkup(visibleBerita.isi) ? (
            <div
              className="hm-berita-prose"
              dangerouslySetInnerHTML={{
                __html: sanitizeBeritaHtml(visibleBerita.isi),
              }}
            />
          ) : (
            <div className="prose prose-sm max-w-none text-[#2B3B32] leading-relaxed whitespace-pre-line">
              {visibleBerita.isi}
            </div>
          )}

          <div className="pt-4 border-t border-[#DCE0D5]">
            <Link
              href="/berita"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#557029] hover:underline"
            >
              &larr; Kembali ke daftar berita
            </Link>
          </div>
        </article>
      )}
    </PublicShell>
  );
}
