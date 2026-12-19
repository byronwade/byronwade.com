import { cn } from "@/lib/utils";

/**
 * Editorial CSS cover. Channel HTML may use gradients; this Next.js surface
 * stays on tokens, type, and a hairline (DESIGN.md §5).
 */
export function BookCover({
	className,
	subtitle,
	title,
}: {
	className?: string;
	subtitle?: string;
	title: string;
}) {
	return (
		<div
			aria-hidden="true"
			className={cn(
				"flex aspect-[3/4] w-full max-w-48 flex-col justify-between border border-border bg-card p-5 shadow-(--shadow-commit)",
				className
			)}
		>
			<div className="flex flex-col gap-2">
				<p className="font-heading font-medium text-foreground text-heading-20 tracking-tight">
					{title}
				</p>
				{subtitle ? (
					<p className="text-body text-copy-12 text-muted-foreground">{subtitle}</p>
				) : null}
			</div>
			<p className="text-copy-13 text-muted-foreground">Byron Wade</p>
		</div>
	);
}
