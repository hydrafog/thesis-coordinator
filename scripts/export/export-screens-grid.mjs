#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const { chromium } = createRequire(path.join(REPO_ROOT, "package.json"))(
  "@playwright/test",
);

// role|route|label|badge
const CAPTURE_SPECS = [
  "|/sign-in|Sign in|Public",
  "liam@student.univ.edu|/supervision|My Thesis|Student",
  "student@student.univ.edu|/proposals|Find an Advisor|Student",
  "liam@student.univ.edu|/messages|Student Messages|Student",
  "liam@student.univ.edu|/defense|Defense & Grade|Student",
  "coordinator@univ.edu|/overview|Advisor Home|Advisor",
  "coordinator@univ.edu|/students|My Students|Advisor",
  "coordinator@univ.edu|/students?tab=feedback|Chapter Feedback|Advisor",
  "coordinator@univ.edu|/coordinator/messages|Advisor Messages|Advisor",
  "coordinator@univ.edu|/coordinator/schedule|Defense Schedule|Advisor",
  "president@univ.edu|/coordinator/schedule?tab=grading|Committee Grading|Committee",
  "admin@univ.edu|/accounts|Accounts|Admin",
  "admin@univ.edu|/committees|Committees|Admin",
  "admin@univ.edu|/admin/schedule|Admin Schedule|Admin",
  "admin@univ.edu|/dossiers|Defense Dossiers|Admin",
  "admin@univ.edu|/reports|Reports & Audit Log|Admin",
].map((line) => line.split("|"));

const GRID_THEMES = {
  light: [
    "#f6f6f5",
    "#ffffff",
    "#fafaf9",
    "#e2e2de",
    "#1b1c1e",
    "#5c5e63",
    "#3569a8",
    "rgba(53,105,168,0.1)",
    "0 6px 20px rgba(27,28,30,0.05)",
  ],
  dark: [
    "#0d1117",
    "#161b22",
    "#1c222b",
    "#30363d",
    "#f0f6fc",
    "#9fb1c6",
    "#58a6ff",
    "rgba(88,166,255,0.15)",
    "0 8px 24px rgba(0,0,0,0.32)",
  ],
};

function parseArgs(argv) {
  const args = {
    baseUrl: process.env.BASE_URL ?? "http://localhost:3000",
    output: process.env.OUTPUT
      ? path.resolve(REPO_ROOT, process.env.OUTPUT)
      : null,
    theme: process.env.THEME ?? "both",
    cols: Number(process.env.GRID_COLS ?? 4),
    tileWidth: Number(process.env.TILE_WIDTH ?? 1280),
  };
  for (let i = 0; i < argv.length; i++) {
    const [flag, next] = [argv[i], argv[i + 1]];
    if (flag === "--base-url" && next)
      ((args.baseUrl = next.replace(/\/+$/, "")), i++);
    else if (flag === "--output" && next)
      ((args.output = path.resolve(REPO_ROOT, next)), i++);
    else if (flag === "--theme" && next) ((args.theme = next), i++);
    else if (flag === "--cols" && next) ((args.cols = Number(next)), i++);
    else if (flag === "--tile-width" && next)
      ((args.tileWidth = Number(next)), i++);
    else if (flag === "--help" || flag === "-h") {
      console.log(
        "Usage: node scripts/export/export-screens-grid.mjs [--base-url URL] [--theme light|dark|both] [--output PATH] [--cols N] [--tile-width PX]",
      );
      process.exit(0);
    }
  }
  return args;
}

function findChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH))
    return process.env.CHROMIUM_PATH;
  for (const bin of ["chromium", "chromium-browser", "google-chrome"]) {
    try {
      const resolved = execFileSync("which", [bin], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      if (resolved) return resolved;
    } catch {}
  }
  return undefined;
}

function loadFontFaceCss() {
  return [
    ["Red Hat Display", 600, "red-hat-display-600.woff2"],
    ["IBM Plex Sans", 500, "ibm-plex-sans-500.woff2"],
    ["Space Grotesk", 500, "space-grotesk-500.woff2"],
  ]
    .map(([family, weight, file]) => {
      const fullPath = path.join(REPO_ROOT, "assets/fonts", file);
      if (!fs.existsSync(fullPath)) return "";
      const b64 = fs.readFileSync(fullPath).toString("base64");
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url("data:font/woff2;base64,${b64}") format("woff2");}`;
    })
    .join("\n");
}

async function signInAs(context, baseUrl, email) {
  const page = await context.newPage();
  await page.goto(`${baseUrl}/sign-in`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', "demo123");
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith("/sign-in"), {
      timeout: 15000,
    }),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForLoadState("networkidle");
  await page.close();
}

function buildGridHtml({
  results,
  cols,
  tileWidth,
  tileHeight,
  gap,
  padding,
  themeMode,
}) {
  const totalWidth = cols * tileWidth + (cols - 1) * gap + padding * 2;
  const [canvas, surface, head, border, ink, muted, accent, badgeBg, shadow] =
    GRID_THEMES[themeMode] ?? GRID_THEMES.light;
  const cards = results
    .map((item) => {
      const b64 = fs.readFileSync(item.filePath).toString("base64");
      return `<figure class="tile"><figcaption class="tile__head"><span class="tile__title">${item.label}</span><span class="tile__meta"><span class="tile__route">${item.route}</span><span class="tile__badge">${item.badge}</span></span></figcaption><div class="tile__frame"><img src="data:image/png;base64,${b64}" alt="${item.label}" /></div></figure>`;
    })
    .join("\n");
  const css = [
    loadFontFaceCss(),
    `*{box-sizing:border-box;margin:0;padding:0}`,
    `body{background:${canvas};color:${ink};font-family:"IBM Plex Sans",ui-sans-serif,system-ui,sans-serif;padding:${padding}px;width:${totalWidth}px}`,
    `.header{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:36px;padding-bottom:20px;border-bottom:2px solid ${border}}`,
    `.header h1{font-family:"Red Hat Display",ui-sans-serif,sans-serif;font-size:46px;font-weight:600;letter-spacing:-0.02em}`,
    `.header p{font-size:22px;color:${muted};font-weight:500}`,
    `.grid{display:grid;grid-template-columns:repeat(${cols},${tileWidth}px);gap:${gap}px}`,
    `.tile{background:${surface};border-radius:10px;border:1px solid ${border};overflow:hidden;box-shadow:${shadow}}`,
    `.tile__head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:15px 22px;background:${head};border-bottom:1px solid ${border}}`,
    `.tile__title{font-family:"Red Hat Display",ui-sans-serif,sans-serif;font-size:23px;font-weight:600;color:${ink};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`,
    `.tile__meta{display:inline-flex;align-items:center;gap:10px;flex:none}`,
    `.tile__route{font-family:"Space Grotesk",ui-monospace,monospace;font-size:17px;color:${muted}}`,
    `.tile__badge{font-family:"Space Grotesk",ui-sans-serif,sans-serif;font-size:15px;font-weight:500;padding:4px 12px;border-radius:6px;background:${badgeBg};color:${accent}}`,
    `.tile__frame{width:${tileWidth}px;height:${tileHeight}px;background:${canvas};overflow:hidden}`,
    `.tile__frame img{display:block;width:${tileWidth}px;height:${tileHeight}px;object-fit:cover;object-position:top left}`,
  ].join("\n");
  const modeLabel = themeMode === "dark" ? "Dark mode" : "Light mode";
  return {
    totalWidth,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8" /><style>${css}</style></head><body><header class="header"><h1>Thesara application screens</h1><p>${modeLabel} · Student, Advisor, Committee, and Admin views</p></header><main class="grid">${cards}</main></body></html>`,
  };
}

async function captureThemeGrid(browser, opts) {
  const {
    baseUrl,
    themeMode,
    outputPath,
    cols,
    tileWidth,
    tileHeight,
    gap,
    padding,
  } = opts;
  const tmpDir = fs.mkdtempSync(
    path.join(os.tmpdir(), `thesara-screens-${themeMode}-`),
  );
  const contexts = new Map();
  const results = [];

  try {
    for (let i = 0; i < CAPTURE_SPECS.length; i++) {
      const [role, route, label, badge] = CAPTURE_SPECS[i];
      const key = role || "public";
      let context = contexts.get(key);
      if (!context) {
        context = await browser.newContext({
          viewport: { width: 1440, height: 900 },
          deviceScaleFactor: 1,
          colorScheme: themeMode,
        });
        await context.addInitScript((mode) => {
          window.localStorage.setItem(
            "thesara.appearance.v2",
            JSON.stringify({ themeMode: mode, textSize: "100", zoom: "100" }),
          );
        }, themeMode);
        if (role) await signInAs(context, baseUrl, role);
        contexts.set(key, context);
      }
      const page = await context.newPage();
      await page.goto(`${baseUrl}${route}`, {
        waitUntil: "networkidle",
        timeout: 25000,
      });
      await page.waitForTimeout(450);
      const filePath = path.join(
        tmpDir,
        `${String(i + 1).padStart(2, "0")}.png`,
      );
      await page.screenshot({ path: filePath, fullPage: false });
      console.log(
        `[${themeMode}] Captured [${i + 1}/${CAPTURE_SPECS.length}] ${label} (${page.url()})`,
      );
      results.push({ role, route, label, badge, filePath });
      await page.close();
    }
    for (const ctx of contexts.values()) await ctx.close();
    const { totalWidth, html } = buildGridHtml({
      results,
      cols,
      tileWidth,
      tileHeight,
      gap,
      padding,
      themeMode,
    });
    const gridCtx = await browser.newContext({
      viewport: { width: totalWidth, height: 1200 },
      deviceScaleFactor: 1,
    });
    const gridPage = await gridCtx.newPage();
    await gridPage.setContent(html, { waitUntil: "load" });
    await gridPage.waitForTimeout(300);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    await gridPage.screenshot({ path: outputPath, fullPage: true });
    await gridCtx.close();
    console.log(
      `Saved ${outputPath} (${(fs.statSync(outputPath).size / 1024 / 1024).toFixed(2)} MB)`,
    );
  } finally {
    for (const ctx of contexts.values()) await ctx.close().catch(() => {});
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const themes = args.theme === "both" ? ["light", "dark"] : [args.theme];
  const tileHeight = Math.round((args.tileWidth * 9) / 16);
  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  try {
    for (const themeMode of themes) {
      const defaultPath = path.join(
        REPO_ROOT,
        `assets/screenshots/screens-grid-${themeMode}.png`,
      );
      const outputPath =
        args.output && themes.length === 1 ? args.output : defaultPath;
      await captureThemeGrid(browser, {
        baseUrl: args.baseUrl,
        themeMode,
        outputPath,
        cols: args.cols,
        tileWidth: args.tileWidth,
        tileHeight,
        gap: 36,
        padding: 56,
      });
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
