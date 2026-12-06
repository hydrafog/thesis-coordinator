import { esc } from "../core/html.js";

const CLEAN_EYES =
  "variant2W12,variant4W12,variant5W12,variant6W12,variant7W12,variant8W12,variant9W12";
const CLEAN_MOUTHS = "variant1,variant2,variant3,variant4";
const SHAPE_COLORS = "3569a8,c86b52,5d8a72,c7923e,7d618f,4d7c8a";
const BG_COLORS = "ebf2fa,f6eae4,e6f1eb,f7f0e0,efeaf4,e6f0f2";

const SIZES = Object.freeze({
  sm: 28,
  md: 36,
  lg: 44,
});

export function avatarUrl(name) {
  const seed = encodeURIComponent(String(name || "Thesara").trim());
  return `https://api.dicebear.com/9.x/thumbs/svg?seed=${seed}&eyes=${CLEAN_EYES}&mouth=${CLEAN_MOUTHS}&shapeColor=${SHAPE_COLORS}&backgroundColor=${BG_COLORS}&radius=12`;
}

export function avatarMarkup(name, size = "md") {
  const px = SIZES[size] ?? SIZES.md;
  const mod = size === "md" ? "" : ` avatar--${size}`;
  return `<img class="avatar${mod}" src="${esc(avatarUrl(name))}" alt="" width="${px}" height="${px}" loading="lazy">`;
}
