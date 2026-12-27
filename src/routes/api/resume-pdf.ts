import { env } from "cloudflare:workers";
import { createFileRoute } from "@tanstack/react-router";
import { RESUME_PDF_FILENAME } from "@/lib/resume-pdf";

/**
 * The resume as a download. The PDF is printed from /resume at build time
 * (scripts/generate-resume-pdf.mjs) and shipped as a static asset; this route
 * only adds the attachment headers. A deployment replaces it, so browsers keep
 * it for an hour and revalidate after that.
 */
export const Route = createFileRoute("/api/resume-pdf")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const asset = await env.ASSETS.fetch(new URL(`/${RESUME_PDF_FILENAME}`, request.url));
				if (!asset.ok) {
					console.error("Resume PDF asset missing", asset.status);
					return Response.json(
						{ error: "Resume PDF unavailable" },
						{ status: 503, headers: { "Cache-Control": "no-store" } }
					);
				}
				return new Response(asset.body, {
					headers: {
						"Cache-Control": "public, max-age=3600, must-revalidate",
						"Content-Disposition": `attachment; filename="${RESUME_PDF_FILENAME}"`,
						"Content-Type": "application/pdf",
						"X-Robots-Tag": "noindex",
					},
				});
			},
		},
	},
});
