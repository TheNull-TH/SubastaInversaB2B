import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import fs from "fs";
import path from "path";

const root = path.resolve(__dirname);
const srcDir = path.resolve(root, "src");

function resolveRelImport(importerDir: string, importPath: string): string | null {
  const exts = [".tsx", ".ts"];
  for (const ext of exts) {
    const fullPath = path.resolve(importerDir, `${importPath}${ext}`);
    if (fs.existsSync(fullPath)) {
      return path.basename(fullPath);
    }
  }
  return null;
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "fix-relative-imports",
      apply: "build",
      enforce: "pre",
      async transform(code, id) {
        const ext = path.extname(id);
        if (ext !== ".tsx" && ext !== ".ts") return null;
        if (id.includes("node_modules") || id.includes(".vite")) return null;

        const importerDir = path.dirname(id);
        const needsExt = ext === ".tsx" ? ".tsx" : ".ts";

        let newContent = code.replace(
          /(from\s+['"]\.\.?\/)([^'"]+?)(['"])/g,
          (match, prefix, importName, quote) => {
            if (/\.(tsx?|css|scss|json|jpg|png|svg|woff|ttf)$/i.test(importName)) return match;

            return `${prefix}${importName}${needsExt}${quote}`;
          }
        );

        if (newContent !== code) {
          return newContent;
        }
        return null;
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
  build: {
    target: "esnext",
    cssMinify: "lightningcss",
  },
});