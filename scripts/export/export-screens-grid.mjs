#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const require = createRequire(path.join(REPO_ROOT, "package.json"));
const { chromium } = require("@playwright/test");

function parseArgs(argv) {
  const args = {
    baseUrl: process.env.BASE_URL ?? "http://localhost:3000",
    output: path.join(
      REPO_ROOT,
      process.env.OUTPUT ?? "assets/screens-grid.png",
    ),
    cols: Number(process.env.GRID_COLS ?? 4),
    tileWidth: Number(process.env.TILE_WIDTH ?? 1280),
  };

  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const next = argv[i + 1];
    if (flag === "--base-url" && next) {
      args.baseUrl = next.replace(/\/+$/, "");
      i++;
    } else if (flag === "--output" && next) {
      args.output = path.resolve(REPO_ROOT, next);
      i++;
    } else if (flag === "--cols" && next) {
      args.cols = Number(next);
      i++;
    } else if (flag === "--tile-width" && next) {
      args.tileWidth = Number(next);
      i++;
    } else if (flag === "--help" || flag === "-h") {
      console.log(
        [
          "Usage: node scripts/export/export-screens-grid.mjs [options]",
          "",
          "Options:",
          "  --base-url <url>     App URL (default: http://localhost:3000)",
          "  --output <path>      Output PNG path (default: assets/screens-grid.png)",
          "  --cols <n>           Grid columns (default: 4)",
          "  --tile-width <px>    Width of each tile in px (default: 1280)",
        ].join("\n"),
      );
      process.exit(0);
    }
  }

  return args;
}

function findChromiumExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }
  for (const bin of ["chromium", "chromium-browser", "google-chrome"]) {
    try {
      const resolved = execFileSync("which", [bin], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      if (resolved) {
        return resolved;
      }
    } catch {
    }
  }
  return undefined;
}

const CAPTURES = [
  { role: null, route: "/sign-in", label: "Sign in" },

  {
    role: "student@student.univ.edu",
    route: "/overview",
    label: "Student overview",
    badge: "Student",
  },
  {
    role: "student@student.univ.edu",
    route: "/onboarding",
    label: "Profile & settings",
    badge: "Shared",
  },
  {
    role: "student@student.univ.edu",
    route: "/proposals",
    label: "Coordinators & proposals",
    badge: "Student",
  },
  {
    role: "student@student.univ.edu",
    route: "/supervision",
    label: "Thesis supervision",
    badge: "Student",
  },
  {
    role: "student@student.univ.edu",
    route: "/messages",
    label: "Student messages",
    badge: "Student",
  },
  {
    role: "student@student.univ.edu",
    route: "/defense",
    label: "Defense file",
    badge: "Student",
  },
  {
    role: "student@student.univ.edu",
    route: "/results",
    label: "Defense results",
    badge: "Student",
  },

  {
    role: "coordinator@univ.edu",
    route: "/overview",
    label: "Coordinator overview",
    badge: "Coordinator",
  },
  {
    role: "coordinator@univ.edu",
    route: "/students",
    label: "Students & proposals",
    badge: "Coordinator",
  },
  {
    role: "coordinator@univ.edu",
    route: "/review",
    label: "Draft review",
    badge: "Coordinator",
  },
  {
    role: "coordinator@univ.edu",
    route: "/coordinator/messages",
    label: "Coordinator messages",
    badge: "Coordinator",
  },
  {
    role: "coordinator@univ.edu",
    route: "/coordinator/schedule",
    label: "Coordinator defense schedule",
    badge: "Coordinator",
  },

  {
    role: "president@univ.edu",
    route: "/gradebook",
    label: "Gradebook",
    badge: "Committee",
  },

  {
    role: "admin@univ.edu",
    route: "/overview",
    label: "Administrator overview",
    badge: "Administrator",
  },
  {
    role: "admin@univ.edu",
    route: "/accounts",
    label: "Accounts",
    badge: "Administrator",
  },
  {
    role: "admin@univ.edu",
    route: "/committees",
    label: "Committees",
    badge: "Administrator",
  },
  {
    role: "admin@univ.edu",
    route: "/admin/schedule",
    label: "Administrator defense schedule",
    badge: "Administrator",
  },
  {
    role: "admin@univ.edu",
    route: "/dossiers",
    label: "Defense dossiers",
    badge: "Administrator",
  },
  {
    role: "admin@univ.edu",
    route: "/reports",
    label: "Reports & audit log",
    badge: "Administrator",
  },
];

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

function buildGridHtml({ results, cols, tileWidth, tileHeight, gap, padding }) {
  const totalWidth = cols * tileWidth + (cols - 1) * gap + padding * 2;
  const cardsHtml = results
    .map((item) => {
      const b64 = fs.readFileSync(item.filePath).toString("base64");
      return `
        <figure class="tile">
          <figcaption class="tile__head">
            <span class="tile__title">${item.label}</span>
            <span class="tile__meta">
              <span class="tile__route">${item.route}</span>
              ${item.badge ? `<span class="tile__badge">${item.badge}</span>` : ""}
            </span>
          </figcaption>
          <div class="tile__frame">
            <img src="data:image/png;base64,${b64}" alt="${item.label}" />
          </div>
        </figure>
      `;
    })
    .join("\n");

  return {
    totalWidth,
    html: `<!doctype html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          background: #eef1f5;
          color: #162456;
          font-family: "Source Sans 3", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
          padding: ${padding}px;
          width: ${totalWidth}px;
        }
        .header {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin-bottom: 36px;
          padding-bottom: 20px;
          border-bottom: 2px solid #d5dbe6;
        }
        .header h1 {
          font-size: 48px;
          font-weight: 700;
          letter-spacing: -0.02em;
        }
        .header p {
          font-size: 24px;
          color: #4d5e94;
          font-weight: 500;
        }
        .grid {
          display: grid;
          grid-template-columns: repeat(${cols}, ${tileWidth}px);
          gap: ${gap}px;
        }
        .tile {
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid #d5dbe6;
          overflow: hidden;
          box-shadow: 0 6px 20px rgba(22, 36, 86, 0.06);
        }
        .tile__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 22px;
          background: #f7f8fa;
          border-bottom: 1px solid #e2e6ed;
        }
        .tile__title {
          font-size: 24px;
          font-weight: 700;
          color: #162456;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .tile__meta {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          flex: none;
        }
        .tile__route {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 18px;
          color: #4d5e94;
        }
        .tile__badge {
          font-size: 16px;
          font-weight: 600;
          padding: 4px 14px;
          border-radius: 999px;
          background: #eef1f5;
          color: #273872;
        }
        .tile__frame {
          width: ${tileWidth}px;
          height: ${tileHeight}px;
          background: #f7f8fa;
          overflow: hidden;
        }
        .tile__frame img {
          display: block;
          width: ${tileWidth}px;
          height: ${tileHeight}px;
          object-fit: cover;
          object-position: top left;
        }
      </style>
    </head>
    <body>
      <header class="header">
        <h1>Thesis Coordinator application screens</h1>
        <p>Sign-in, student, coordinator, committee, and administrator views</p>
      </header>
      <main class="grid">
        ${cardsHtml}
      </main>
    </body>
  </html>`,
  };
}

async function main() {
  const { baseUrl, output, cols, tileWidth } = parseArgs(process.argv.slice(2));
  const tileHeight = Math.round((tileWidth * 9) / 16);
  const gap = 40;
  const padding = 64;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "thesis-screens-"));
  const executablePath = findChromiumExecutable();

  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  const contexts = new Map();
  const results = [];

  try {
    for (let i = 0; i < CAPTURES.length; i++) {
      const item = CAPTURES[i];
      const key = item.role ?? "public";
      let context = contexts.get(key);
      if (!context) {
        context = await browser.newContext({
          viewport: { width: 1920, height: 1080 },
          deviceScaleFactor: 1,
        });
        if (item.role) {
          await signInAs(context, baseUrl, item.role);
        }
        contexts.set(key, context);
      }

      const page = await context.newPage();
      await page.goto(`${baseUrl}${item.route}`, {
        waitUntil: "networkidle",
        timeout: 20000,
      });
      await page.waitForTimeout(450);

      const filePath = path.join(
        tmpDir,
        `${String(i + 1).padStart(2, "0")}.png`,
      );
      await page.screenshot({ path: filePath, fullPage: false });
      console.log(
        `Captured [${i + 1}/${CAPTURES.length}] ${item.label} (${page.url()})`,
      );
      results.push({ ...item, filePath });
      await page.close();
    }

    for (const ctx of contexts.values()) {
      await ctx.close();
    }

    const { totalWidth, html } = buildGridHtml({
      results,
      cols,
      tileWidth,
      tileHeight,
      gap,
      padding,
    });

    const gridCtx = await browser.newContext({
      viewport: { width: totalWidth, height: 1200 },
      deviceScaleFactor: 1,
    });
    const gridPage = await gridCtx.newPage();
    await gridPage.setContent(html, { waitUntil: "load" });
    await gridPage.waitForTimeout(250);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    await gridPage.screenshot({ path: output, fullPage: true });
    await gridCtx.close();

    const stats = fs.statSync(output);
    console.log(
      `Saved ${output} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`,
    );
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
