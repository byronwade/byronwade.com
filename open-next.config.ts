import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

// R2 holds the incremental cache so unstable_cache entries and revalidated pages
// survive across Worker isolates. Bucket and binding are declared in wrangler.jsonc.
export default defineCloudflareConfig({
	incrementalCache: r2IncrementalCache,
});
