// Thorbis Design port: site/site-footer + site-shell.stylex @ 46b6654.
import { Link } from "@/components/ui/link";
import { ObfuscatedEmail } from "@/components/ui/obfuscated-contact";
import { CaretDown } from "@/lib/icons";
import { publicProfiles } from "@/lib/site";
import { DeepField } from "./deep-field";
import { navItems } from "./nav-config";

const signOffLinkClass =
	"inline-flex min-h-11 min-w-11 items-center justify-center px-4 transition-colors hover:text-foreground";

export default function Footer() {
	return (
		<footer className="channel-footer print:hidden">
			{/* The sign-off shares the channel header width. */}
			<div
				className="mx-auto grid max-w-[71.25rem] gap-8 border-border border-t pt-10 sm:grid-cols-[1.5fr_1fr]"
				data-site-footer
			>
				<div className="flex max-w-sm flex-col items-start gap-3">
					<p className="font-medium text-heading-16">Byron Wade</p>
					<p className="text-body text-copy-14">
						Master plumber, creator of Leaks &amp; Logic, and author of the upcoming Plumbing Code
						Playbook and The Trust Sale. I also build software for the service businesses I know
						firsthand.
					</p>
					{/* 44px targets stacked flush: the boxes already space them. */}
					<div className="flex flex-col items-start">
						<ObfuscatedEmail className="min-h-11 text-copy-14 text-foreground" variant="link" />
						<a
							className="link-underline inline-flex min-h-11 items-center text-copy-13"
							href="https://design.thorbis.com"
							rel="noopener noreferrer"
							target="_blank"
						>
							Built with Thorbis Design<span className="sr-only"> (opens in a new tab)</span>
						</a>
						<details className="group site-credits text-copy-13">
							<summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
								Artwork credits
								<CaretDown
									aria-hidden="true"
									className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--motion-fast) ease-(--ease-out) group-open:rotate-180 motion-reduce:transition-none"
								/>
							</summary>
							<div className="site-credits-sky relative isolate mt-2 overflow-hidden rounded-lg p-4">
								<DeepField />
								<a
									className="link-underline"
									href="https://hubblesite.org/contents/news-releases/2012/news-2012-37"
									rel="noopener noreferrer"
									target="_blank"
								>
									Sky: Hubble eXtreme Deep Field, NASA and ESA
									<span className="sr-only"> (opens in a new tab)</span>
								</a>
							</div>
						</details>
					</div>
				</div>
				<nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-4">
					<a href="/work">My story</a>
					<Link href="/search" prefetch={false}>
						Search
					</Link>
					{navItems.map((item) => (
						<Link
							className="flex min-h-11 items-center text-copy-14 text-muted-foreground transition-colors hover:text-foreground"
							href={item.href}
							key={item.href}
						>
							{item.label}
						</Link>
					))}
					<Link
						className="flex min-h-11 items-center text-copy-14 text-muted-foreground transition-colors hover:text-foreground"
						href="/contact"
					>
						Contact
					</Link>
				</nav>
			</div>
			<div className="mx-auto mt-8 flex max-w-[71.25rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 text-copy-12 text-muted-foreground">
				<p>© {new Date().getFullYear()} Byron Wade</p>
				{/* Every label gets the same inline padding and nothing else spaces them,
				    so the gaps read equal; 44px is only a floor ("X" alone needs it).
				    The group's matching negative margin puts the first and last label
				    text on the measure's edges. */}
				<div className="grid w-full grid-cols-2 sm:-mx-4 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
					{publicProfiles.map((item) => (
						<a
							key={item.href}
							className={signOffLinkClass}
							href={item.href}
							rel="noopener noreferrer"
							target="_blank"
						>
							{item.name}
							<span className="sr-only"> (opens in a new tab)</span>
						</a>
					))}
					<Link className={signOffLinkClass} href="/privacy">
						Privacy
					</Link>
					<Link className={signOffLinkClass} href="/terms">
						Terms
					</Link>
				</div>
			</div>
		</footer>
	);
}
