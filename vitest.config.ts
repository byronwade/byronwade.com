import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * Unit tests run in Node against the source modules. The app's Vite config adds
 * the Cloudflare and TanStack Start plugins, which tests do not need; this one
 * keeps only what modules resolve through: the `@/` alias and Vite's
 * `import.meta.glob` and `?raw` handling.
 */
export default defineConfig({
	resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
	test: {
		include: ["tests/**/*.test.{ts,mjs}"],
		environment: "node",
		// Spies made with vi.spyOn are put back after each test, as node:test did.
		restoreMocks: true,
	},
});
