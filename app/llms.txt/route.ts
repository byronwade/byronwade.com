import { llmsResponse, renderLlmsTxt } from "@/lib/llms-txt";

export async function GET() {
	return llmsResponse(await renderLlmsTxt());
}
