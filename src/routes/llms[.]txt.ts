import { createFileRoute } from "@tanstack/react-router";
import { llmsResponse, renderLlmsTxt } from "@/lib/llms-txt";

export const Route = createFileRoute("/llms.txt")({
	server: { handlers: { GET: () => llmsResponse(renderLlmsTxt()) } },
});
