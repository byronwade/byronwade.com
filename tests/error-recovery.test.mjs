import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { onTestFinished, test, vi } from "vitest";

const { default: ErrorBoundary } = await import("../src/components/common/error-boundary.tsx");
const { RouteError } = await import("../src/components/common/route-error.tsx");
const { ledeClass, pageTitleClass } = await import("../src/components/layout/page.tsx");
const AUTOMATIC_RELOAD = "Cannot read properties of undefined (reading 'call')";
const IMPORT_STATEMENT = /^\s*import\s/m;
const LOST_DRAFT_PROMISE = /Nothing you typed|nothing.*lost|clearing the browser cache/i;

function failedBoundary(error) {
	const boundary = new ErrorBoundary({ children: "Original content" });
	boundary.state = ErrorBoundary.getDerivedStateFromError(error);
	return boundary;
}

for (const message of ["An ordinary render failure", AUTOMATIC_RELOAD]) {
	test(`${message}: catching an error schedules no reload`, () => {
		const timer = vi.spyOn(globalThis, "setTimeout").mockImplementation(() => 0);
		const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
		vi.spyOn(console, "warn").mockImplementation(() => undefined);
		const error = new Error(message);
		failedBoundary(error).componentDidCatch(error, { componentStack: "\n    at BrokenChild" });
		assert.equal(timer.mock.calls.length, 0, "An error must remain until visitor intent");
		assert.equal(log.mock.calls.length, 1, "Log the caught failure once");
	});
}

test("shell recovery explicitly reloads once, without a delayed retry", () => {
	const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
	const reload = vi.fn();
	Object.defineProperty(globalThis, "window", {
		configurable: true,
		value: { location: { reload } },
	});
	onTestFinished(() => {
		if (originalWindow) {
			Object.defineProperty(globalThis, "window", originalWindow);
		} else {
			Reflect.deleteProperty(globalThis, "window");
		}
	});
	const timer = vi.spyOn(globalThis, "setTimeout").mockImplementation(() => 0);
	const boundary = failedBoundary(new Error("A failed shell"));
	const notice = boundary.render();
	// The notice is inside the root's replacement main landmark.
	const recovery = notice.props.children;
	assert.equal(reload.mock.calls.length, 0, "Rendering an error must never navigate");
	assert.equal(recovery.props.retryLabel, "Reload page");
	recovery.props.onRetry();
	assert.equal(reload.mock.calls.length, 1);
	assert.equal(timer.mock.calls.length, 0, "Recovery must leave no callback that can reload later");
});

test("the shell fallback restores the main landmark and gives honest recovery guidance", () => {
	const html = renderToStaticMarkup(failedBoundary(new Error("A failed shell")).render());
	assert.ok(html.includes('<main id="main-content">'), "The skip link still needs its target");
	assert.ok(html.includes('role="alert"'));
	assert.ok(html.includes('type="button">Reload page</button>'));
	assert.ok(html.includes('href="/"'), "Full navigation must remain available");
	assert.ok(html.includes("unsent text"));
	assert.doesNotMatch(html, LOST_DRAFT_PROMISE);
});

test("route recovery retains Try again and does not promise that text survived", () => {
	const html = renderToStaticMarkup(
		createElement(RouteError, { error: new Error("A failed route"), reset: () => undefined })
	);
	assert.ok(html.includes(`class="${pageTitleClass}"`), "The failure title is the page title role");
	assert.ok(html.includes(`class="${ledeClass}"`), "The failure description is the page lede");
	const notice = readFileSync(
		new URL("../src/components/common/error-notice.tsx", import.meta.url),
		"utf8"
	);
	assert.equal(notice.includes("@/components/layout/page"), false);
	assert.equal(notice.includes("@/lib/utils"), false);
	const roles = readFileSync(
		new URL("../src/components/layout/type-roles.ts", import.meta.url),
		"utf8"
	);
	assert.equal(IMPORT_STATEMENT.test(roles), false);
	assert.ok(html.includes('type="button">Try again</button>'));
	assert.ok(html.includes("unsent text"));
	assert.doesNotMatch(html, LOST_DRAFT_PROMISE);
	assert.equal(html.includes("<main"), false, "The route already lives inside the shell's main");
});

test("a healthy shell keeps its children", () => {
	const children = createElement("p", null, "Healthy content");
	assert.equal(new ErrorBoundary({ children }).render(), children);
});

for (const thrown of [null, undefined, "A thrown string", 0, { reason: "A thrown object" }]) {
	test(`non-Error throws still reach recovery (${JSON.stringify(thrown)})`, () => {
		const html = renderToStaticMarkup(failedBoundary(thrown).render());
		assert.ok(html.includes('role="alert"'));
		assert.ok(html.includes('type="button">Reload page</button>'));
	});
	test(`non-Error route throws still reach recovery (${JSON.stringify(thrown)})`, () => {
		const html = renderToStaticMarkup(
			createElement(RouteError, { error: thrown, reset: () => undefined })
		);
		assert.ok(html.includes('role="alert"'));
		assert.ok(html.includes('type="button">Try again</button>'));
	});
}
