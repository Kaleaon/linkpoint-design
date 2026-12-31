// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createKthemeAliases,
  resolveKthemeReactDir,
} from "../../vite.config.js";

function createFakeKthemeReact(dir) {
  fs.mkdirSync(path.join(dir, "src/studio"), { recursive: true });
  fs.mkdirSync(path.join(dir, "src/support"), { recursive: true });
  fs.writeFileSync(path.join(dir, "src/index.ts"), "export {};\n");
  fs.writeFileSync(path.join(dir, "src/studio/index.ts"), "export {};\n");
  fs.writeFileSync(path.join(dir, "src/support/index.ts"), "export {};\n");
}

describe("vite.config.js @ktheme/react resolution", () => {
  const tempDirs = [];

  function makeTempWorkspace() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "ktheme-vite-test-"));
    tempDirs.push(root);
    const reactAppDir = path.join(root, "linkpoint-design/docs/react");
    const vendoredDir = path.join(reactAppDir, "node_modules/@ktheme/react");
    createFakeKthemeReact(vendoredDir);
    return { root, reactAppDir, vendoredDir };
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
    }
  });

  it("resolves vendored node_modules/@ktheme/react by default even when a sibling ../Ktheme checkout exists", () => {
    const { root, reactAppDir, vendoredDir } = makeTempWorkspace();
    const siblingReactDir = path.join(root, "Ktheme/packages/react");
    createFakeKthemeReact(siblingReactDir);

    const resolved = resolveKthemeReactDir({
      env: {},
      baseDir: reactAppDir,
      cwd: reactAppDir,
    });

    expect(resolved).toBe(vendoredDir);
    expect(createKthemeAliases(resolved)).toEqual({
      "@ktheme/react/studio": path.join(vendoredDir, "src/studio/index.ts"),
      "@ktheme/react/support": path.join(vendoredDir, "src/support/index.ts"),
      "@ktheme/react": path.join(vendoredDir, "src/index.ts"),
    });
  });

  it("resolves KTHEME_LOCAL_PATH when pointing to a Ktheme repo root", () => {
    const { root, reactAppDir } = makeTempWorkspace();
    const siblingRepo = path.join(root, "custom-ktheme");
    const siblingReactDir = path.join(siblingRepo, "packages/react");
    createFakeKthemeReact(siblingReactDir);

    const resolved = resolveKthemeReactDir({
      env: { KTHEME_LOCAL_PATH: siblingRepo },
      baseDir: reactAppDir,
      cwd: reactAppDir,
    });

    expect(resolved).toBe(siblingReactDir);
  });

  it("resolves KTHEME_LOCAL_PATH when pointing directly to packages/react", () => {
    const { root, reactAppDir } = makeTempWorkspace();
    const siblingReactDir = path.join(root, "custom-ktheme/packages/react");
    createFakeKthemeReact(siblingReactDir);

    const resolved = resolveKthemeReactDir({
      env: { KTHEME_LOCAL_PATH: siblingReactDir },
      baseDir: reactAppDir,
      cwd: reactAppDir,
    });

    expect(resolved).toBe(siblingReactDir);
  });

  it("throws a clear error when KTHEME_LOCAL_PATH does not exist", () => {
    const { root, reactAppDir } = makeTempWorkspace();
    const missingPath = path.join(root, "does-not-exist");

    expect(() =>
      resolveKthemeReactDir({
        env: { KTHEME_LOCAL_PATH: missingPath },
        baseDir: reactAppDir,
        cwd: reactAppDir,
      })
    ).toThrow(/KTHEME_LOCAL_PATH.*does not contain a valid @ktheme\/react/);
  });

  it("resolves sibling ../Ktheme/packages/react when USE_LOCAL_KTHEME=1", () => {
    const { root, reactAppDir } = makeTempWorkspace();
    const siblingReactDir = path.join(root, "Ktheme/packages/react");
    createFakeKthemeReact(siblingReactDir);

    const resolved = resolveKthemeReactDir({
      env: { USE_LOCAL_KTHEME: "1" },
      baseDir: reactAppDir,
      cwd: reactAppDir,
    });

    expect(resolved).toBe(siblingReactDir);
  });

  it("throws a clear error when USE_LOCAL_KTHEME=1 but sibling checkout is missing", () => {
    const { reactAppDir } = makeTempWorkspace();

    expect(() =>
      resolveKthemeReactDir({
        env: { USE_LOCAL_KTHEME: "1" },
        baseDir: reactAppDir,
        cwd: reactAppDir,
      })
    ).toThrow(/USE_LOCAL_KTHEME is enabled, but no valid @ktheme\/react/);
  });
});
