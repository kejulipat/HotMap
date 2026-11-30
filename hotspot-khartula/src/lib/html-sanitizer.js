import sanitizeHtml from "sanitize-html";

export const ALLOWED_BERITA_TAGS = [
  "p",
  "br",
  "h2",
  "h3",
  "h4",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "hr",
  "span",
  "div",
];

const SAFE_COLOR_RE =
  /^(?:#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(?:0|1|0?\.\d+)\s*\)|[a-z]{3,20})$/i;

const HTML_MARKUP_RE =
  /<\/?(?:p|br|h[1-6]|strong|b|em|i|u|s|ul|ol|li|blockquote|a|table|thead|tbody|tr|th|td|hr|span|div)(?:\s[^>]*)?\/?>/i;

const BLOCK_HTML_TAG_RE =
  /<\/?(?:p|h[1-6]|ul|ol|li|blockquote|table|div|hr)(?:\s[^>]*)?\/?>/i;

const BERITA_SANITIZE_OPTIONS = {
  allowedTags: ALLOWED_BERITA_TAGS,
  allowedAttributes: {
    a: ["href", "target", "rel", "title"],
    span: ["style"],
    p: ["style"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan"],
  },
  allowedStyles: {
    p: {
      "text-align": [/^(?:left|right|center|justify)$/i],
      "padding-left": [/^\d{1,3}(?:px|em|rem)$/i],
    },
    span: {
      color: [SAFE_COLOR_RE],
      "background-color": [SAFE_COLOR_RE],
      "text-decoration": [/^(?:underline|line-through|none)$/i],
      "font-weight": [/^(?:bold|normal|[1-9]00)$/i],
      "font-style": [/^(?:italic|normal)$/i],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: {
    a: ["http", "https", "mailto"],
  },
  allowProtocolRelative: false,
  disallowedTagsMode: "discard",
  transformTags: {
    a: (tagName, attribs) => {
      const nextAttribs = { ...attribs };

      if (nextAttribs.target === "_blank") {
        const existingRel = String(nextAttribs.rel ?? "")
          .split(/\s+/)
          .map((token) => token.trim().toLowerCase())
          .filter(Boolean);
        const relSet = new Set(existingRel);
        relSet.add("noopener");
        relSet.add("noreferrer");
        nextAttribs.rel = Array.from(relSet).join(" ");
      } else if (nextAttribs.target && nextAttribs.target !== "_self") {
        delete nextAttribs.target;
      }

      return {
        tagName,
        attribs: nextAttribs,
      };
    },
  },
};

/**
 * Memeriksa apakah string mengandung tag markup HTML berita (hasil editor rich-text).
 */
export function hasHtmlMarkup(str) {
  return HTML_MARKUP_RE.test(String(str ?? ""));
}

/**
 * Membersihkan HTML konten berita menggunakan whitelist ketat untuk mencegah XSS.
 * Jika input adalah plain text lama tanpa tag blok HTML, paragrafnya dibungkus
 * menjadi `<p>` secara aman.
 */
export function sanitizeBeritaHtml(rawHtml) {
  const input = String(rawHtml ?? "").trim();
  if (!input) return "";

  const cleaned = sanitizeHtml(input, BERITA_SANITIZE_OPTIONS).trim();
  if (!cleaned) return "";

  if (!BLOCK_HTML_TAG_RE.test(cleaned)) {
    const paragraphs = cleaned
      .split(/\r?\n\s*\r?\n/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => `<p>${part.replace(/\r?\n/g, "<br />")}</p>`);
    return paragraphs.join("");
  }

  return cleaned;
}

const BASIC_ENTITIES = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
};

/**
 * Mengekstrak teks polos dari konten HTML berita untuk validasi panjang minimum,
 * pencarian teks publik, dan cuplikan kartu berita.
 */
export function stripHtmlToText(html) {
  const input = String(html ?? "");
  if (!input.trim()) return "";

  const withSpacing = input
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(?:p|div|h[1-6]|li|blockquote|tr|td|th|hr)>/gi, " ");

  const stripped = sanitizeHtml(withSpacing, {
    allowedTags: [],
    allowedAttributes: {},
  });

  const decoded = stripped.replace(
    /&(?:nbsp|amp|lt|gt|quot|#39|#x27);/gi,
    (entity) => BASIC_ENTITIES[entity.toLowerCase()] ?? entity
  );

  return decoded.replace(/\s+/g, " ").trim();
}
