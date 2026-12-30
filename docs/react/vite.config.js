import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";

// Resolve Ktheme react package location (supports sibling checkout, installed node_modules, or nested)
const kthemeReactDir = [
  path.resolve(__dirname, "../../../Ktheme/packages/react"),
  path.resolve(__dirname, "../../Ktheme/packages/react"),
  path.resolve(__dirname, "node_modules/@ktheme/react"),
  "/app/Ktheme/packages/react",
].find((dir) => fs.existsSync(dir));

const kthemeAliases = kthemeReactDir
  ? {
      "@ktheme/react/studio": path.resolve(
        kthemeReactDir,
        "src/studio/index.ts"
      ),
      "@ktheme/react/support": path.resolve(
        kthemeReactDir,
        "src/support/index.ts"
      ),
      "@ktheme/react": path.resolve(kthemeReactDir, "src/index.ts"),
    }
  : {};

function manualChunks(id) {
  if (
    id.includes("node_modules/react/") ||
    id.includes("node_modules/react-dom/") ||
    id.includes("node_modules/scheduler/")
  ) {
    return "react-vendor";
  }
  if (id.includes("node_modules/lucide-react/")) {
    return "lucide-vendor";
  }
  if (id.includes("/docs/shared/") || id.includes("/src/theme/")) {
    return "theme-data";
  }
  if (id.includes("/src/screens/")) {
    return "screens";
  }
  return undefined;
}

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: {
    alias: kthemeAliases,
  },
  build: {
    rollupOptions: {
      output: {
        entryFileNames: "assets/app.js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
        manualChunks,
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: [
      "src/**/*.test.js",
      "src/**/*.test.jsx",
      "src/**/__tests__/*.js",
      "src/**/__tests__/*.jsx",
    ],
    exclude: ["**/node_modules/**", "**/dist/**"],
  },
});
