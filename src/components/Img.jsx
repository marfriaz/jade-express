import manifest from "../data/imageManifest.json";

// One place for every photo: serves compressed WebP at several widths (srcset), sets intrinsic
// width/height so the browser reserves space (no layout shift), lazy-loads by default, and
// loads the main above-the-fold photo eagerly at high priority (`priority`).
// Variants come from scripts/image-variants.mjs; photos without variants render as a plain <img>.
export default function Img({ src, alt, sizes = "100vw", priority = false, loading, ...rest }) {
  const base = src.replace(/-sm(\.jpe?g)$/i, "$1"); // thumbnails resolve to their full photo's variants
  const m = manifest[base];
  const stem = base.replace(/\.[^.]+$/, "");
  const extra = {};
  if (m) {
    if (m.widths.length) {
      extra.srcSet = m.widths.map((w) => `${stem}-w${w}.webp ${w}w`).join(", ");
      extra.sizes = sizes;
    }
    extra.width = m.w;
    extra.height = m.h;
  }
  return (
    <img
      src={m ? base : src}
      alt={alt}
      loading={priority ? "eager" : loading || "lazy"}
      decoding={priority ? "sync" : "async"}
      {...(priority ? { fetchPriority: "high" } : {})}
      {...extra}
      {...rest}
    />
  );
}
