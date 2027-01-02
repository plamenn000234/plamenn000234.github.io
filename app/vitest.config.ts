import { defineConfig } from "vitest/config";
import { setsByLang } from "./vite.config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
export default defineConfig({ plugins: [svelte(), setsByLang()], test: { include: ["tests/unit/**/*.test.ts"], setupFiles: ["tests/unit/setup.ts"], environment: "node" } });
