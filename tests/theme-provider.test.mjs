import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { useEffect, useState } from "react";
import { afterEach, beforeEach, test, vi } from "vitest";

vi.mock("react", async (importOriginal) => ({
	...(await importOriginal()),
	useEffect: vi.fn(),
	useState: vi.fn(),
}));

const { ThemeProvider, themeScript } = await import("../src/components/common/theme-provider.tsx");
let root;

beforeEach(() => {
	root = { classList: { toggle: vi.fn() }, style: {} };
	vi.stubGlobal("document", { documentElement: root });
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

function mountTheme() {
	const setTheme = vi.fn();
	const setResolvedTheme = vi.fn();
	useState.mockReturnValueOnce([undefined, setTheme]);
	useState.mockReturnValueOnce([undefined, setResolvedTheme]);
	ThemeProvider({ children: "Healthy content" });
	// Run the real mount effect without adding a DOM or renderer dependency.
	useEffect.mock.calls[0][0]();
	return { setTheme, setResolvedTheme };
}

for (const blocked of ["property access", "getItem"]) {
	test(`blocked localStorage ${blocked} cannot throw from the mount effect`, () => {
		const denied = () => {
			throw new DOMException("Storage is blocked", "SecurityError");
		};
		vi.stubGlobal("localStorage", { getItem: denied });
		if (blocked === "property access") {
			Object.defineProperty(globalThis, "localStorage", { configurable: true, get: denied });
		}
		const { setTheme, setResolvedTheme } = mountTheme();
		assert.deepEqual(setTheme.mock.calls, [["dark"]]);
		assert.deepEqual(setResolvedTheme.mock.calls, [["dark"]]);
		assert.deepEqual(root.classList.toggle.mock.calls, [["dark", true]]);
		assert.equal(root.style.colorScheme, "dark");
	});
}

test("the prepaint script applies the default theme when storage is blocked", () => {
	runInNewContext(themeScript, {
		get localStorage() {
			throw new DOMException("Storage is blocked", "SecurityError");
		},
		document: { documentElement: root },
	});
	assert.deepEqual(root.classList.toggle.mock.calls, [["dark", true]]);
	assert.equal(root.style.colorScheme, "dark");
});

for (const saved of ["light", "dark", "system", null, "invalid"]) {
	test(`mount preserves the saved theme contract for ${saved}`, () => {
		vi.stubGlobal("localStorage", { getItem: () => saved });
		vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
		const { setTheme, setResolvedTheme } = mountTheme();
		const expected = saved === null || saved === "invalid" ? "dark" : saved;
		assert.deepEqual(setTheme.mock.calls, [[expected]]);
		assert.deepEqual(setResolvedTheme.mock.calls, [[expected === "system" ? "light" : expected]]);
		assert.equal(root.style.colorScheme, expected === "system" ? "light" : expected);
	});
}
