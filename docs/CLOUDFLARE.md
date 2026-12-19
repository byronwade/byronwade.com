# Hosting on Cloudflare Workers

The preview for byronwade.com runs as the `byronwade-com` Worker on the **Byrons Hobby** Cloudflare
account, built with [OpenNext](https://opennext.js.org/cloudflare). The apex returned HTTP 402 on Vercel during testing. Uploading a version does not change traffic or DNS.

## Homepage and existing content

The Worker serves the channel homepage from `public/channel` at `/`. Its video links
work without JavaScript. The optional player loads only after a visitor clicks.
The orange lightbulb is Byron’s original channel logo. The same artwork supplies the navigation and site icons.
The cover and question illustrate the upcoming book. The manuscript stays private.

`/work` serves the Next.js introduction, with the existing blog, project pages,
portfolio, résumé, contact form, feed and search at their existing addresses.
The shared interior design and print styles are in `app/channel.css`. The résumé in
`app/resume/page.tsx` supplies the printable document and the web page. Check
`/api/resume-pdf` on a fresh version URL after changing either file.
The deployment entry is staged by `scripts/cloudflare.mjs` after OpenNext builds.
It includes the Markdown and share-card dependencies in the Worker file system.
For a channel-only change after a complete build, run `node scripts/cloudflare.mjs stage`
and upload with `npx wrangler versions upload`. Rebuild after any Next.js change.

## Commands

```bash
npm run cf:build     # OpenNext build into .open-next/ (sets DEPLOY_TARGET=cloudflare)
npm run cf:preview   # build, then serve locally in workerd
npm run cf:upload    # build, then upload a new version with its own preview URL (no traffic change)
npm run cf:deploy    # build, then send 100% of traffic to the new version
```

`DEPLOY_TARGET=cloudflare` is what changes between hosts. It is inlined at build time by
`next.config.js` and:

- prints `/api/resume-pdf` with the Workers Browser Rendering binding instead of a
  bundled Chromium (the Chromium packages are aliased away so they never enter the Worker);
- leaves out Vercel Web Analytics and Speed Insights, whose collectors only exist on Vercel.

## Bindings (wrangler.jsonc)

| Binding | Purpose |
| --- | --- |
| `ASSETS` | Static files from `.open-next/assets` |
| `NEXT_INC_CACHE_R2_BUCKET` | R2 bucket `byronwade-com-cache`: Next incremental cache (`unstable_cache`, ISR) |
| `WORKER_SELF_REFERENCE` | OpenNext calling back into this Worker |
| `IMAGES` | `next/image` optimization |
| `BROWSER` | Headless Chrome for the resume PDF |

Secrets live on the Worker (`wrangler secret put NAME`): `RESEND_API_KEY`,
`GITHUB_API_TOKEN`, `FIGMA_ACCESS_TOKEN`, `FIGMA_TEAM_ID`, `DRIBBBLE_ACCESS_TOKEN`.
Optional and currently unset: `SCREENSHOTONE_ACCESS_KEY` (live project previews),
`REVALIDATION_SECRET` (`/api/cache/revalidate`).

## Moving the domain (DNS cutover)

byronwade.com's nameservers are currently Vercel's (`ns1/ns2.vercel-dns.com`).

1. In the Cloudflare dashboard (Byrons Hobby account) choose **Add a domain**, enter
   `byronwade.com`, Free plan. Let it scan existing records.
2. Before changing nameservers, confirm the imported records include every mail and
   verification record, or the contact form and Google mail break:
   - `MX @` → `aspmx.l.google.com` (1), `alt2/alt3/alt4.aspmx.l.google.com`
   - `TXT @` → both `google-site-verification=…` values
   - `TXT resend._domainkey` → the Resend DKIM key
   - `MX send` → `feedback-smtp.us-east-1.amazonses.com` (10)
   - `TXT send` → `v=spf1 include:amazonses.com ~all`
   - `TXT _dmarc` → `v=DMARC1; p=none;`
   Delete the imported `A`/`CNAME` records for `@` and `www` that point at Vercel.
3. At the registrar, replace the Vercel nameservers with the two Cloudflare gives you.
   If the domain is registered through Vercel, change them under Vercel → Domains.
4. Once the zone is **Active**: Workers & Pages → `byronwade-com` → Settings →
   Domains & Routes → add custom domains `www.byronwade.com` and `byronwade.com`.
   The Worker redirects the apex to `www` in `scripts/worker-entry.mjs`.
5. Optional: enable Web Analytics for the zone (cookie-free) to replace Vercel Analytics,
   and update `/privacy` to name it.
