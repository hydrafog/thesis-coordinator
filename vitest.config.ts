import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    dir: "tests",
    exclude: [
      "**/node_modules/**",
      "**/.direnv/**",
      "**/.next/**",
      "**/dist/**",
      "**/.agents/**",
      "**/out/**",
    ],
  },
});
