import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";
import * as LucideIcons from "lucide-react";
import Icon from "../Icon.jsx";
import { ICON_REGISTRY } from "../iconRegistry.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REACT_SRC_DIR = path.resolve(__dirname, "../..");
const SHARED_DIR = path.resolve(__dirname, "../../../../shared");
const ICON_JSX_PATH = path.resolve(__dirname, "../Icon.jsx");
const CONTENT_JS_PATH = path.resolve(__dirname, "../../data/content.js");

function pascal(name) {
  return String(name || "").replace(/(^|-)([a-z0-9])/g, (_, __, c) =>
    c.toUpperCase()
  );
}

function walkSourceFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      walkSourceFiles(full, out);
    } else if (
      /\.(js|jsx|ts|tsx|json)$/.test(entry.name) &&
      !/\.test\./.test(entry.name)
    ) {
      out.push(full);
    }
  }
  return out;
}

describe("Icon explicit registry and tree-shaking guard", () => {
  it("does not use a wildcard lucide-react import in Icon.jsx", () => {
    const src = fs.readFileSync(ICON_JSX_PATH, "utf8");
    expect(src).not.toMatch(
      /import\s+\*\s+as\s+\w+\s+from\s+["']lucide-react["']/
    );
    expect(src).toMatch(/from\s+["']\.\/iconRegistry\.js["']/);
  });

  it("registers every icon referenced across docs/react/src and docs/shared", () => {
    const files = [
      ...walkSourceFiles(REACT_SRC_DIR),
      ...walkSourceFiles(SHARED_DIR),
    ];
    const referenced = new Set();

    for (const file of files) {
      const src = fs.readFileSync(file, "utf8");

      // 1. <Icon ... name="literal" /> and <Icon ... name={...} />
      for (const m of src.matchAll(/<Icon\b[^>]*>/gs)) {
        const tag = m[0];
        const literal = tag.match(/\bname\s*=\s*["']([^"']+)["']/);
        if (literal) {
          referenced.add(literal[1]);
        } else {
          const expr = tag.match(/\bname\s*=\s*\{([^}]+)\}/);
          if (expr) {
            for (const s of expr[1].matchAll(/["']([a-z0-9-]+)["']/g)) {
              if (LucideIcons[pascal(s[1])]) referenced.add(s[1]);
            }
          }
        }
      }

      // 2. Object properties and dynamic icon helper variables
      for (const m of src.matchAll(
        /\b(?:icon|iconName|primaryIcon|chev|volumeIcon)\s*[:=][\s\S]{0,400}?[;,}]/g
      )) {
        for (const s of m[0].matchAll(/["']([a-z0-9-]+)["']/g)) {
          if (LucideIcons[pascal(s[1])]) referenced.add(s[1]);
        }
      }

      // 3. JSON "icon": "..." entries
      for (const m of src.matchAll(/"icon"\s*:\s*"([a-z0-9-]+)"/g)) {
        referenced.add(m[1]);
      }
    }

    // 4. INVENTORY_SOURCE tuples in data/content.js: ["Name", "icon-name", depth, ...]
    if (fs.existsSync(CONTENT_JS_PATH)) {
      const contentSrc = fs.readFileSync(CONTENT_JS_PATH, "utf8");
      const invBlock = contentSrc.match(
        /export const INVENTORY_SOURCE = \[([\s\S]*?)\n\];/
      );
      if (invBlock) {
        for (const m of invBlock[1].matchAll(
          /\[\s*"[^"]+"\s*,\s*"([a-z0-9-]+)"\s*,\s*\d+/g
        )) {
          referenced.add(m[1]);
        }
      }
    }

    expect(referenced.size).toBeGreaterThan(100);

    const missing = [];
    for (const name of [...referenced].sort()) {
      const key = pascal(name);
      if (!Object.prototype.hasOwnProperty.call(ICON_REGISTRY, key)) {
        missing.push(`${name} (${key})`);
      }
    }

    expect(missing).toEqual([]);
  });

  it("renders known kebab-case icons as SVGs and falls back to a blank span for unknown names", () => {
    for (const name of ["message-square", "volume-1", "folder-root"]) {
      const { container } = render(<Icon name={name} size={20} />);
      const svg = container.querySelector("svg");
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("width", "20");
      expect(svg).toHaveAttribute("height", "20");
    }

    const { container: unknownContainer } = render(
      <Icon name="non-existent-icon-name" size={16} className="fallback-icon" />
    );
    expect(unknownContainer.querySelector("svg")).not.toBeInTheDocument();
    const span = unknownContainer.querySelector("span.fallback-icon");
    expect(span).toBeInTheDocument();
    expect(span.style.width).toBe("16px");
    expect(span.style.height).toBe("16px");
  });
});
