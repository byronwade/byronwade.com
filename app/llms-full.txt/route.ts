import { llmsResponse, renderLlmsFullTxt } from "@/lib/llms-txt";

export async function GET() {
	return llmsResponse(await renderLlmsFullTxt());
}
