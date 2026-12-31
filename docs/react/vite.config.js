import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const configDir = path.dirname(fileURLToPath(import.meta.url));

function hasKthemeReactEntry(dir) {
  return (
    fs.existsSync(path.join(dir, "src/index.ts")) &&
    fs.existsSync(path.join(dir, "src/studio/index.ts")) &&
    fs.existsSync(path.join(dir, "src/support/index.ts"))
  );
}

/**
 * Resolves the @ktheme/react package directory.
 *
 * By default, always uses the vendored tarball installed in node_modules/@ktheme/react
 * so local runs and CI stay deterministic and identical.
 *
 * For local co-development against an uncommitted Ktheme checkout, opt in via:
 * - KTHEME_LOCAL_PATH=/path/to/Ktheme (or /path/to/Ktheme/packages/react)
 * - USE_LOCAL_KTHEME=1 (resolves sibling ../../../Ktheme/packages/react)
 */
export function resolveKthemeReactDir({
  env = process.env,
  baseDir = configDir,
  cwd = process.cwd(),
} = {}) {
  const localPath = env.KTHEME_LOCAL_PATH?.trim();
  if (localPath) {
    const resolveBase = env.INIT_CWD || cwd;
    const resolvedInput = path.resolve(resolveBase, localPath);
    const candidates = [
      resolvedInput,
      path.join(resolvedInput, "packages/react"),
    ];
    const matched = candidates.find((dir) => hasKthemeReactEntry(dir));
    if (!matched) {
      throw new Error(
        `KTHEME_LOCAL_PATH ("${localPath}", resolved to "${resolvedInput}") does not contain a valid @ktheme/react checkout (expected src/index.ts, src/studio/index.ts, and src/support/index.ts in the path or its packages/react subdirectory).`
      );
    }
    return matched;
  }

  const useLocal = env.USE_LOCAL_KTHEME?.trim().toLowerCase();
  if (useLocal === "1" || useLocal === "true") {
    const siblingDir = path.resolve(baseDir, "../../../Ktheme/packages/react");
    if (!hasKthemeReactEntry(siblingDir)) {
      throw new Error(
        `USE_LOCAL_KTHEME is enabled, but no valid @ktheme/react checkout was found at "${siblingDir}". Clone Ktheme as a sibling directory or set KTHEME_LOCAL_PATH to your local checkout.`
      );
    }
    return siblingDir;
  }

  const vendoredDir = path.resolve(baseDir, "node_modules/@ktheme/react");
  return fs.existsSync(vendoredDir) ? vendoredDir : undefined;
}

export function createKthemeAliases(kthemeReactDir) {
  if (!kthemeReactDir) {
    return {};
  }
  return {
    "@ktheme/react/studio": path.resolve(kthemeReactDir, "src/studio/index.ts"),
    "@ktheme/react/support": path.resolve(
      kthemeReactDir,
      "src/support/index.ts"
    ),
    "@ktheme/react": path.resolve(kthemeReactDir, "src/index.ts"),
  };
}

const kthemeReactDir = resolveKthemeReactDir();
const kthemeAliases = createKthemeAliases(kthemeReactDir);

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
