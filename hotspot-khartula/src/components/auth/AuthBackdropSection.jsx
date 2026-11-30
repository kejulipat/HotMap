import Image from "next/image";

const AUTH_EMBERS = [
  { x: "9%", size: "5px", duration: "7.2s", delay: "-1.2s", drift: "18px", opacity: "0.78" },
  { x: "21%", size: "7px", duration: "6.1s", delay: "-3.4s", drift: "-20px", opacity: "0.85" },
  { x: "34%", size: "4px", duration: "8.0s", delay: "-0.8s", drift: "24px", opacity: "0.7" },
  { x: "48%", size: "6px", duration: "6.7s", delay: "-4.6s", drift: "-14px", opacity: "0.76" },
  { x: "62%", size: "5px", duration: "7.5s", delay: "-2.1s", drift: "22px", opacity: "0.82" },
  { x: "74%", size: "7px", duration: "5.9s", delay: "-5.0s", drift: "-24px", opacity: "0.86" },
  { x: "86%", size: "4px", duration: "7.8s", delay: "-2.9s", drift: "16px", opacity: "0.72" },
  { x: "93%", size: "6px", duration: "6.4s", delay: "-1.5s", drift: "-18px", opacity: "0.8" },
];

/**
 * Latar foto penuh WebP bernuansa organik-editorial untuk halaman Masuk & Daftar
 * dengan animasi drift halus, pendaran bara api hangat, dan overlay gelap agar kartu form tetap nyaman dibaca.
 */
export default function AuthBackdropSection({ children }) {
  return (
    <section className="relative flex-1 w-full min-h-[calc(100dvh-72px)] flex items-center justify-center overflow-hidden bg-[#1D2716] px-4 sm:px-6 py-10 sm:py-14">
      <Image
        src="/images/auth-forest-fire.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center hm-animate-bg-drift"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-br from-[#172111]/78 via-[#212E18]/62 to-[#2B2014]/70"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-[#131B0E]/68 via-transparent to-[#131B0E]/45"
      />
      <div aria-hidden="true" className="hm-fire-glow-overlay" />
      <div aria-hidden="true" className="hm-ember-layer">
        {AUTH_EMBERS.map((ember, idx) => (
          <span
            key={idx}
            className="hm-ember-dot"
            style={{
              "--ember-x": ember.x,
              "--ember-size": ember.size,
              "--ember-duration": ember.duration,
              "--ember-delay": ember.delay,
              "--ember-drift": ember.drift,
              "--ember-opacity": ember.opacity,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full hm-animate-scale-in">
        {children}
      </div>
    </section>
  );
}
