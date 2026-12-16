// Only what observe.ts uses, so the lazy file stays small (a dynamic import of the whole package keeps every export).
export { init, browserTracingIntegration, browserApiErrorsIntegration, consoleLoggingIntegration, captureFeedback, flush } from "@sentry/svelte";
