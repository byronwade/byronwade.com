import { createServerFn } from "@tanstack/react-start";
import { sendEmail } from "@/lib/send-email";

/**
 * The contact form's server function. Its body arrives from the public internet,
 * so nothing is trusted here: `sendEmail` validates the fields and the
 * submission id before anything is delivered.
 */
export const submitContactMessage = createServerFn({ method: "POST" })
	.validator((data: unknown) => {
		const record = typeof data === "object" && data !== null ? data : {};
		return {
			input: "input" in record ? record.input : undefined,
			submissionId: "submissionId" in record ? record.submissionId : undefined,
		};
	})
	.handler(({ data }) => sendEmail(data.input, data.submissionId));
