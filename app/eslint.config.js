// Lint: catches real bugs (unused code, wrong Svelte use, unsafe patterns) before they reach phones.
// Style is not checked here: formatting is Prettier's job (npm run format).
import js from "@eslint/js";
import ts from "typescript-eslint";
import svelte from "eslint-plugin-svelte";
import globals from "globals";
import svelteConfig from "./svelte.config.js";

export default ts.config(
  { ignores: ["node_modules/", "../v3/", "dist/", "public/"] },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node, __BUILD__: "readonly", __APP_VERSION__: "readonly" } },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" }],
      "no-empty": ["error", { allowEmptyCatch: true }],
      // short-circuit calls like ok && go() are a house style here
      "@typescript-eslint/no-unused-expressions": "off",
      // fixed lists (tabs, chips) are never reordered, so keys add nothing
      "svelte/require-each-key": "off",
      "svelte/no-useless-mustaches": "off",
      // byte-level text cleaning (PDF, CSV import) needs control characters on purpose
      "no-control-regex": "off",
      // 09.12: all 56 hits were checked one by one: local working copies (new Set(x) -> change -> assign back, which IS
      // reactive), date arithmetic, module caches. None was a Set/Map kept in state and changed in place. Off, and lint
      // now fails on any warning (npm run lint = --max-warnings 0), so new warnings are real ones.
      "svelte/prefer-svelte-reactivity": "off",
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts"],
    languageOptions: { parserOptions: { parser: ts.parser, extraFileExtensions: [".svelte"], svelteConfig } },
  },
);
