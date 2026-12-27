export const CONTACT_TOPICS = [
	{ value: "episode-question", label: "Question for a future episode" },
	{ value: "sponsorship", label: "Sponsorship / brand partnership" },
	{ value: "books", label: "Books (notify me / bulk / media)" },
	{ value: "plumbing", label: "Plumbing question" },
	{ value: "press", label: "Press / interview" },
	{ value: "other", label: "Other" },
] as const;

export type ContactTopicValue = (typeof CONTACT_TOPICS)[number]["value"];
export type ContactField = "name" | "email" | "message" | "topic";

/**
 * One set of words for both contact forms (the home drawer and /contact), so a
 * field reads the same wherever it is filled in. Example addresses use the
 * reserved example.com domain, never a real one.
 */
export const CONTACT_FIELD_COPY = {
	name: { label: "Name", placeholder: "Alex Rivera…" },
	email: { label: "Email", placeholder: "you@example.com…" },
	topic: { label: "What is this about?" },
	message: { label: "Message", placeholder: "I’d like to ask about a future episode…" },
} as const;

export const DEFAULT_CONTACT_TOPIC: ContactTopicValue = "other";
export const CONTACT_DELIVERY_ERROR =
	"Couldn't confirm your message was sent. Your draft is still here. Try again, or email me directly.";

const CONTACT_LIMITS = { name: 120, email: 254, message: 10_000 } as const;

const EMAIL_PATTERN =
	/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/;
const SINGLE_LINE_BREAK_PATTERN = /[\p{Cc}\p{Zl}\p{Zp}]/u;

function trimContactText(value: unknown): string {
	return typeof value === "string" ? value.trim() : "";
}

export function isContactTopic(value: unknown): value is ContactTopicValue {
	return CONTACT_TOPICS.some((item) => item.value === value);
}

export function validateContactSubmission(input: unknown) {
	if (!input || typeof input !== "object" || Array.isArray(input)) {
		return { success: false, error: "Please fill in the contact form." } as const;
	}
	const name = trimContactText("name" in input ? input.name : undefined);
	const email = trimContactText("email" in input ? input.email : undefined);
	const message = trimContactText("message" in input ? input.message : undefined);
	const topic = CONTACT_TOPICS.find((item) => "topic" in input && item.value === input.topic);

	if (!name || name.length > CONTACT_LIMITS.name || SINGLE_LINE_BREAK_PATTERN.test(name)) {
		return {
			success: false,
			field: "name",
			error: `Enter a name of 1–${CONTACT_LIMITS.name} characters on one line.`,
		} as const;
	}
	if (email.length > CONTACT_LIMITS.email || !EMAIL_PATTERN.test(email)) {
		return {
			success: false,
			field: "email",
			error: `Enter a valid email address of up to ${CONTACT_LIMITS.email} characters.`,
		} as const;
	}
	if (!topic) {
		return { success: false, field: "topic", error: "Choose one of the contact topics." } as const;
	}
	if (!message || message.length > CONTACT_LIMITS.message) {
		return {
			success: false,
			field: "message",
			error: `Enter a message of 1–${CONTACT_LIMITS.message.toLocaleString("en-US")} characters.`,
		} as const;
	}
	return { success: true, data: { name, email, message, topicLabel: topic.label } } as const;
}
