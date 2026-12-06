// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { copyFile, cp, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Keep cPanel's Node bundle self-contained without changing the default Lovable target.
const cpanelNitro = {
  preset: "node-server",
  noExternals: true,
  hooks: {
    async compiled(nitro: { options: { output: { serverDir: string } } }) {
      // These dependencies load binaries relative to their module, which Nitro relocates.
      const directory = join(nitro.options.output.serverDir, "_libs", "@react-pdf");
      await mkdir(join(directory, "data"), { recursive: true });
      await Promise.all([
        copyFile(new URL("./node_modules/unicode-properties/data.trie", import.meta.url), join(directory, "data.trie")),
        cp(new URL("./node_modules/pdfkit/js/standard-fonts", import.meta.url), join(directory, "standard-fonts"), {
          recursive: true,
          filter: (source) => !source.endsWith(".mjs"),
        }),
        copyFile(
          new URL("./node_modules/pdfkit/js/data/sRGB_IEC61966_2_1.icc", import.meta.url),
          join(directory, "data", "sRGB_IEC61966_2_1.icc"),
        ),
      ]);
    },
  },
};

export default defineConfig({
  ...(process.env["NITRO_PRESET"] === "node-server" ? { nitro: cpanelNitro } : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
