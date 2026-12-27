import { createFileRoute } from "@tanstack/react-router";
import { llmsResponse, renderLlmsFullTxt } from "@/lib/llms-txt";

export const Route = createFileRoute("/llms-full.txt")({
	server: { handlers: { GET: () => llmsResponse(renderLlmsFullTxt()) } },
});
