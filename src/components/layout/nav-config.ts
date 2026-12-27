/** Primary destinations shared by the header and footer. */
interface NavItem {
	description: string;
	href: string;
	label: string;
	/** Custom active matcher; defaults to exact / prefix match on `href`. */
	match?: (pathname: string) => boolean;
}

export const navItems = [
	{ label: "Home", href: "/", description: "Leaks & Logic and the books", match: (p) => p === "/" },
	{ label: "Videos", href: "/videos", description: "Leaks & Logic on YouTube" },
	{ label: "Books", href: "/books", description: "Upcoming books" },
	{ label: "Field Notes", href: "/blog", description: "Stories from the truck" },
	{ label: "Résumé", href: "/resume", description: "Experience and background" },
	{ label: "Contact", href: "/contact", description: "Ask a plumber or get in touch" },
] as const satisfies readonly NavItem[];

export function isActive(item: NavItem, pathname: string): boolean {
	if (item.match) {
		return item.match(pathname);
	}
	return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
