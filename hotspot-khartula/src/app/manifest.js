export default function manifest() {
  return {
    name: "HotMap | SIPKARHUTLA — Sistem Informasi Karhutla",
    short_name: "HotMap",
    description:
      "Aplikasi Web GIS operasional pemantauan dan penanganan kebakaran hutan dan lahan (karhutla).",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#557029",
    lang: "id",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
