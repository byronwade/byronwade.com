import { siteUrl } from "@/lib/site";

export const BOOKS_STATUS = "Coming soon" as const;

interface BookPart {
	summary: string;
	title: string;
}

export interface BookFaq {
	answer: string;
	question: string;
}

export type BookSlug = "plumbing-code-playbook" | "the-trust-sale";

export interface UpcomingBook {
	audience: string;
	ctaHref: "/contact?topic=books";
	ctaLabel: "Get notified";
	formats: string[];
	id: string;
	lede: string;
	parts: BookPart[];
	slug: BookSlug;
	status: typeof BOOKS_STATUS;
	statusNote: string;
	subtitle?: string;
	supplements?: string[];
	title: string;
}

const contactPath = "/contact?topic=books" as const;

const books: readonly UpcomingBook[] = [
	{
		id: "plumbing-code-playbook",
		slug: "plumbing-code-playbook",
		title: "Plumbing Code Playbook",
		status: BOOKS_STATUS,
		statusNote: "In final review. No price or release date yet.",
		lede: "An illustrated plumbing and code field guide. The drawing sits next to the rule, with field examples and practice questions you can work through.",
		audience:
			"Apprentices, journeymen, inspectors, and anyone who has read a code section twice and still wanted to see what it looks like under a sink.",
		formats: [],
		parts: [
			{
				title: "Part I: Set the scope, then measure it",
				summary:
					"What the code is for, who it applies to, and how to measure the work before you argue about the rule.",
			},
			{
				title: "Part II: Follow the water, waste, and air",
				summary:
					"Supply, drain-waste-vent, and the air that keeps traps sealed, drawn next to the sections that govern them.",
			},
			{
				title: "Part III: Keep special systems in their own lanes",
				summary:
					"The systems that share a building with DWV and water but are not interchangeable with them.",
			},
			{
				title: "Part IV: Prove the work and find the answer",
				summary:
					"Field examples, practice questions, and the habit of proving a call instead of guessing it.",
			},
		],
		ctaHref: contactPath,
		ctaLabel: "Get notified",
	},
	{
		id: "the-trust-sale",
		slug: "the-trust-sale",
		title: "The Trust Sale",
		subtitle:
			"How High-Pressure Selling Is Breaking the Trades and Why Human Honesty Will Win the AI Era",
		status: BOOKS_STATUS,
		statusNote: "In production. No price or release date yet.",
		lede: "A field book on selling home-service work without the pressure script: why honesty holds up when automation makes the old close cheaper to fake.",
		audience:
			"Service technicians, apprentices, dispatchers, installers, service managers, and home service owners.",
		formats: ["Paperback", "EPUB", "Audio"],
		parts: [
			{
				title: "Nineteen chapters across five parts",
				summary:
					"The argument is structured as nineteen chapters in five parts. Chapter titles will be published with the book.",
			},
		],
		supplements: [
			"Field Guide: Running the Trust Sale",
			"Owner-Operator Playbook",
			"Eight illustrated exercises",
		],
		ctaHref: contactPath,
		ctaLabel: "Get notified",
	},
] as const;

export const booksFaq: readonly BookFaq[] = [
	{
		question: "When do the books come out?",
		answer:
			"Both titles are coming soon. There is no public release date yet. Use the contact form if you want to be notified.",
	},
	{
		question: "Can I pre-order a copy?",
		answer:
			"Not yet. Neither book has a price, ISBN, or store listing. Click Get notified to open the contact form already set to book updates (/contact?topic=books), and I will follow up when there is something to buy.",
	},
	{
		question: "Who is Plumbing Code Playbook for?",
		answer:
			"People who work in plumbing and code: apprentices, journeymen, inspectors, and anyone who wants the picture next to the rule.",
	},
	{
		question: "Who is The Trust Sale for?",
		answer:
			"Technicians, apprentices, dispatchers, installers, service managers, and owners in home service. It is not a generic sales manual.",
	},
	{
		question: "What formats are planned?",
		answer:
			"The Trust Sale is planned as paperback, EPUB, and audio. Plumbing Code Playbook's formats will be announced with the release.",
	},
];

export function getBooks(): readonly UpcomingBook[] {
	return books;
}

export function getBook(slug: string): UpcomingBook | undefined {
	return books.find((book) => book.slug === slug);
}

export function bookPagePath(slug: BookSlug): `/books/${BookSlug}` {
	return `/books/${slug}`;
}

export function bookPageUrl(slug: BookSlug): string {
	return `${siteUrl}${bookPagePath(slug)}`;
}
