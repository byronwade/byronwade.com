import { Section } from "@/components/layout/page";
import { booksFaq } from "@/lib/books";
import { CaretDown } from "@/lib/icons";

/** The books questions as native disclosure rows, shared by /books and each book page. */
export function BooksFaq() {
	return (
		<Section title="Questions">
			<div className="flex flex-col gap-4">
				{booksFaq.map((item) => (
					<details className="group border-border border-b pb-4" key={item.question}>
						<summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium text-copy-16 text-foreground [&::-webkit-details-marker]:hidden">
							{item.question}
							<CaretDown
								aria-hidden="true"
								className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--motion-fast) ease-(--ease-out) group-open:rotate-180 motion-reduce:transition-none"
							/>
						</summary>
						<p className="mt-2 text-body text-copy-14 leading-relaxed">{item.answer}</p>
					</details>
				))}
			</div>
		</Section>
	);
}
