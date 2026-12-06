#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { buildGridHtml, warpInBrowser } from "./screens-grid-render.mjs";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const { chromium } = createRequire(path.join(REPO_ROOT, "package.json"))(
  "@playwright/test",
);

const CAPTURE_SPECS = [
  "|/sign-in|Sign in",
  "liam@student.univ.edu|/supervision|My Thesis",
  "student@student.univ.edu|/proposals|Find an Advisor",
  "liam@student.univ.edu|/messages|Student Messages",
  "liam@student.univ.edu|/defense|Defense & Grade",
  "coordinator@univ.edu|/overview|Advisor Home",
  "coordinator@univ.edu|/students|My Students",
  "coordinator@univ.edu|/students?tab=feedback|Chapter Feedback",
  "coordinator@univ.edu|/coordinator/messages|Advisor Messages",
  "coordinator@univ.edu|/coordinator/schedule|Defense Schedule",
  "president@univ.edu|/coordinator/schedule?tab=grading|Committee Grading",
  "admin@univ.edu|/accounts|Accounts",
  "admin@univ.edu|/committees|Committees",
  "admin@univ.edu|/admin/schedule|Admin Schedule",
  "admin@univ.edu|/dossiers|Defense Dossiers",
  "admin@univ.edu|/reports|Reports & Audit Log",
].map((line) => line.split("|"));

function parseArgs(argv) {
  const args = {
    baseUrl: process.env.BASE_URL ?? "http://localhost:3000",
    output: process.env.OUTPUT
      ? path.resolve(REPO_ROOT, process.env.OUTPUT)
      : null,
    theme: process.env.THEME ?? "both",
    cols: Number(process.env.GRID_COLS ?? 4),
    tileWidth: Number(process.env.TILE_WIDTH ?? 760),
    warp: Number(process.env.WARP_K ?? 0.065),
  };
  for (let i = 0; i < argv.length; i++) {
    const [flag, next] = [argv[i], argv[i + 1]];
    if (flag === "--base-url" && next) {
      args.baseUrl = next.replace(/\/+$/, "");
      i++;
    } else if (flag === "--output" && next) {
      args.output = path.resolve(REPO_ROOT, next);
      i++;
    } else if (flag === "--theme" && next) {
      args.theme = next;
      i++;
    } else if (flag === "--cols" && next) {
      args.cols = Number(next);
      i++;
    } else if (flag === "--tile-width" && next) {
      args.tileWidth = Number(next);
      i++;
    } else if (flag === "--warp" && next) {
      args.warp = Number(next);
      i++;
    } else if (flag === "--help" || flag === "-h") {
      console.log(
        "Usage: node scripts/export/export-screens-grid.mjs [--base-url URL] [--theme light|dark|both] [--output PATH] [--cols N] [--tile-width PX] [--warp K]",
      );
      process.exit(0);
    }
  }
  return args;
}

function findChromium() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  for (const bin of ["chromium", "chromium-browser", "google-chrome"]) {
    try {
      const p = execFileSync("which", [bin], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      if (p) return p;
    } catch {}
  }
  return undefined;
}

async function signInAs(context, baseUrl, email) {
  const page = await context.newPage();
  await page.goto(`${baseUrl}/sign-in`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', "demo123");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith("/sign-in"), {
      timeout: 15000,
    }),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForLoadState("networkidle");
  await page.close();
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
    warp,
  } = opts;
  const tmpDir = fs.mkdtempSync(
    path.join(os.tmpdir(), `thesara-screens-${themeMode}-`),
  );
  const contexts = new Map();
  const results = [];
  try {
    for (let i = 0; i < CAPTURE_SPECS.length; i++) {
      const [role, route, label] = CAPTURE_SPECS[i];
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
        `[${themeMode}] Captured [${i + 1}/${CAPTURE_SPECS.length}] ${label}`,
      );
      results.push({ label, filePath });
      await page.close();
    }
    for (const ctx of contexts.values()) await ctx.close();

    const { totalWidth, totalHeight, html } = buildGridHtml({
      results,
      cols,
      tileWidth,
      tileHeight,
      gap,
      padding,
      themeMode,
    });
    const gridCtx = await browser.newContext({
      viewport: { width: totalWidth, height: totalHeight },
      deviceScaleFactor: 1,
    });
    const gridPage = await gridCtx.newPage();
    await gridPage.setContent(html, { waitUntil: "load" });
    await gridPage.waitForTimeout(250);
    const flatBuf = await gridPage.screenshot({
      omitBackground: true,
      fullPage: false,
    });
    const finalBuf =
      warp > 0
        ? Buffer.from(
            (
              await gridPage.evaluate(warpInBrowser, {
                src: flatBuf.toString("base64"),
                w: totalWidth,
                h: totalHeight,
                k: warp,
              })
            ).replace(/^data:image\/png;base64,/, ""),
            "base64",
          )
        : flatBuf;
    await gridCtx.close();
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, finalBuf);
    console.log(
      `Saved ${outputPath} (${(finalBuf.length / 1024 / 1024).toFixed(2)} MB)`,
    );
  } finally {
    for (const ctx of contexts.values()) await ctx.close().catch(() => {});
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const themes = args.theme === "both" ? ["light", "dark"] : [args.theme];
  const tileHeight = Math.round((args.tileWidth * 900) / 1440);
  const executablePath = findChromium();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  try {
    for (const themeMode of themes) {
      const outputPath =
        args.output && themes.length === 1
          ? args.output
          : path.join(
              REPO_ROOT,
              `assets/screenshots/screens-grid-${themeMode}.png`,
            );
      await captureThemeGrid(browser, {
        baseUrl: args.baseUrl,
        themeMode,
        outputPath,
        cols: args.cols,
        tileWidth: args.tileWidth,
        tileHeight,
        gap: 24,
        padding: 28,
        warp: args.warp,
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
