// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { createRequire } from "node:module";
import type { Plugin } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

const require = createRequire(import.meta.url);
const bufferShim = require
  .resolve("vite-plugin-node-polyfills/shims/buffer")
  .replace(/index\.cjs$/, "index.js");
const processShim = require
  .resolve("vite-plugin-node-polyfills/shims/process")
  .replace(/index\.cjs$/, "index.js");
const nodePolyfillPlugins = nodePolyfills({
  include: ["buffer", "process"],
  globals: { Buffer: true, process: true },
});
const nodePolyfillConfig = nodePolyfillPlugins.find(
  (plugin) => plugin.name === "vite-plugin-node-polyfills",
);

if (!nodePolyfillConfig || typeof nodePolyfillConfig.config !== "function") {
  throw new Error("vite-plugin-node-polyfills did not register its configuration hook.");
}

const configureNodePolyfills = nodePolyfillConfig.config;
// Keep browser aliases and injected globals out of SSR/Nitro builds.
nodePolyfillConfig.config = function (config, env) {
  const result = configureNodePolyfills.call(this, config, env);
  if (!result || typeof result !== "object" || !("resolve" in result)) return result;

  const { resolve: _resolve, build: _build, ...sharedConfig } = result;
  return sharedConfig;
};

const browserCoreModules: Plugin = {
  name: "browser-node-core-modules",
  enforce: "pre",
  applyToEnvironment: (environment) => environment.name === "client",
  resolveId(source) {
    if (source === "buffer" || source === "node:buffer") {
      return bufferShim;
    }
    if (source === "process" || source === "node:process") {
      return processShim;
    }
    return null;
  },
};

for (const plugin of nodePolyfillPlugins) {
  plugin.applyToEnvironment = (environment) => environment.name === "client";
}

const nitroOptions = {
  preset: "cloudflare-module",
  rollupConfig: { external: ["@solana/web3.js", "rpc-websockets"] },
};

export default defineConfig({
  vite: {
    envDir: ".",
    plugins: [...nodePolyfillPlugins, browserCoreModules],
    server: {
      proxy: {
        "/api": "http://127.0.0.1:3001",
      },
    },
  },
  nitro: nitroOptions,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
