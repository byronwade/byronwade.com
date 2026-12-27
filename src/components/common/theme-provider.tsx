import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

/** Same key and values next-themes used, so a visitor's saved choice survives the move. */
const STORAGE_KEY = "theme";
const DEFAULT_THEME: Theme = "dark";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Runs in `<head>` before the body paints: applies the saved (or default) theme
 * as the `dark` class and `color-scheme` on `<html>`, so there is no flash of the
 * wrong theme and the server markup never depends on a visitor's preference.
 */
export const themeScript = `(function(){try{var t="dark";try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark"&&t!=="system"){t="dark"}var r=t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;var d=document.documentElement;d.classList.toggle("dark",r==="dark");d.style.colorScheme=r}catch(e){}})()`;

interface ThemeContextValue {
	resolvedTheme: ResolvedTheme | undefined;
	setTheme: (theme: Theme) => void;
	theme: Theme | undefined;
}

const ThemeContext = createContext<ThemeContextValue>({
	resolvedTheme: undefined,
	setTheme: () => undefined,
	theme: undefined,
});

function readTheme(): Theme {
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		return saved === "light" || saved === "dark" || saved === "system" ? saved : DEFAULT_THEME;
	} catch {
		// Blocked storage must not prevent the provider from mounting.
		return DEFAULT_THEME;
	}
}

function resolve(theme: Theme): ResolvedTheme {
	if (theme !== "system") {
		return theme;
	}
	return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function apply(resolved: ResolvedTheme) {
	const root = document.documentElement;
	root.classList.toggle("dark", resolved === "dark");
	root.style.colorScheme = resolved;
}

/**
 * Light/dark theme with a system option. The values are unknown during server
 * rendering (as with next-themes), so consumers render a neutral state until the
 * provider mounts and reads the class `themeScript` already applied.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
	const [theme, setThemeState] = useState<Theme>();
	const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>();

	useEffect(() => {
		const current = readTheme();
		const resolved = resolve(current);
		apply(resolved);
		setThemeState(current);
		setResolvedTheme(resolved);
	}, []);

	useEffect(() => {
		if (theme !== "system") {
			return;
		}
		const media = window.matchMedia(DARK_QUERY);
		const onChange = () => {
			const next = resolve("system");
			apply(next);
			setResolvedTheme(next);
		};
		media.addEventListener("change", onChange);
		return () => media.removeEventListener("change", onChange);
	}, [theme]);

	useEffect(() => {
		// Another tab changed the theme.
		const onStorage = (event: StorageEvent) => {
			if (event.key !== STORAGE_KEY) {
				return;
			}
			const next = readTheme();
			const resolved = resolve(next);
			apply(resolved);
			setThemeState(next);
			setResolvedTheme(resolved);
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	const setTheme = (next: Theme) => {
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// Storage can be unavailable (private mode, blocked cookies); the theme
			// still changes for this page view.
		}
		const resolved = resolve(next);
		apply(resolved);
		setThemeState(next);
		setResolvedTheme(resolved);
	};

	return (
		<ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
			{children}
		</ThemeContext.Provider>
	);
}

export function useTheme(): ThemeContextValue {
	return useContext(ThemeContext);
}
