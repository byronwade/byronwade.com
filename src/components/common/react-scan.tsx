import { useEffect } from "react";

/**
 * Development-only React Scan overlay, which highlights components as they
 * re-render.
 *
 * `import.meta.env.DEV` is inlined at build time, so the dynamic import below
 * is statically unreachable in production and never enters the client bundle.
 * Importing the installed package rather than the CDN build keeps the version
 * pinned by the lockfile and adds no runtime third-party origin.
 */
export function ReactScan() {
	useEffect(() => {
		if (!import.meta.env.DEV) {
			return;
		}
		// Keep render highlighting without the upstream toolbar's unnamed button.
		void import("react-scan").then(({ scan }) => scan({ enabled: true, showToolbar: false }));
	}, []);

	return null;
}
