import fs from "node:fs";

const TILE_BORDERS = {
  light: ["#e2e2de", "0 4px 16px rgba(27,28,30,0.06)"],
  dark: ["#30363d", "0 6px 20px rgba(0,0,0,0.34)"],
};

export function buildGridHtml({
  results,
  cols,
  tileWidth,
  tileHeight,
  gap,
  padding,
  themeMode,
}) {
  const rows = Math.ceil(results.length / cols);
  const totalWidth = cols * tileWidth + (cols - 1) * gap + padding * 2;
  const totalHeight = rows * tileHeight + (rows - 1) * gap + padding * 2;
  const [border, shadow] = TILE_BORDERS[themeMode] ?? TILE_BORDERS.light;
  const cards = results
    .map((item) => {
      const b64 = fs.readFileSync(item.filePath).toString("base64");
      return `<div class="tile"><img src="data:image/png;base64,${b64}" alt="${item.label}"/></div>`;
    })
    .join("");
  const css = [
    "*{box-sizing:border-box;margin:0;padding:0}",
    `html,body{background:transparent;width:${totalWidth}px;height:${totalHeight}px;overflow:hidden}`,
    `body{padding:${padding}px}`,
    `.grid{display:grid;grid-template-columns:repeat(${cols},${tileWidth}px);gap:${gap}px}`,
    `.tile{width:${tileWidth}px;height:${tileHeight}px;border-radius:8px;border:1px solid ${border};overflow:hidden;box-shadow:${shadow};background:transparent}`,
    `.tile img{display:block;width:100%;height:100%;object-fit:fill}`,
  ].join("\n");
  return {
    totalWidth,
    totalHeight,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"/><style>${css}</style></head><body><main class="grid">${cards}</main></body></html>`,
  };
}

export function warpInBrowser({ src, w, h, k }) {
  return (async () => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const sc = Object.assign(document.createElement("canvas"), {
      width: w,
      height: h,
    });
    const sctx = sc.getContext("2d");
    sctx.drawImage(img, 0, 0, w, h);
    const s = sctx.getImageData(0, 0, w, h).data;
    const dc = Object.assign(document.createElement("canvas"), {
      width: w,
      height: h,
    });
    const dctx = dc.getContext("2d");
    const di = dctx.createImageData(w, h);
    const d = di.data;
    const inv = 1 / (1 + k * 0.92);
    const cx = (w - 1) * 0.5;
    const cy = (h - 1) * 0.5;
    for (let y = 0; y < h; y++) {
      const ny = (y - cy) / cy;
      for (let x = 0; x < w; x++) {
        const nx = (x - cx) / cx;
        const f = (1 + k * (nx * nx + ny * ny)) * inv;
        const sx = nx * f;
        const sy = ny * f;
        const edge = Math.max(Math.abs(sx), Math.abs(sy));
        if (edge >= 1) continue;
        const fx = (sx + 1) * cx;
        const fy = (sy + 1) * cy;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const x1 = Math.min(w - 1, x0 + 1);
        const y1 = Math.min(h - 1, y0 + 1);
        const tx = fx - x0;
        const ty = fy - y0;
        const i00 = (y0 * w + x0) * 4;
        const i10 = (y0 * w + x1) * 4;
        const i01 = (y1 * w + x0) * 4;
        const i11 = (y1 * w + x1) * 4;
        const o = (y * w + x) * 4;
        const feather = edge > 0.996 ? (1 - edge) / 0.004 : 1;
        for (let c = 0; c < 4; c++) {
          const top = s[i00 + c] + (s[i10 + c] - s[i00 + c]) * tx;
          const bot = s[i01 + c] + (s[i11 + c] - s[i01 + c]) * tx;
          const v = top + (bot - top) * ty;
          d[o + c] = Math.round(c === 3 ? v * feather : v);
        }
      }
    }
    dctx.putImageData(di, 0, 0);
    return dc.toDataURL("image/png");
  })();
}
