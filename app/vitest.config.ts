import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
export default defineConfig({ plugins: [svelte()], test: { include: ["tests/unit/**/*.test.ts"], setupFiles: ["tests/unit/setup.ts"], environment: "node" } });
