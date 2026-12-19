import { llmsResponse, renderLlmsTxt } from "@/lib/llms-txt";

export function GET() {
	return llmsResponse(renderLlmsTxt());
}
