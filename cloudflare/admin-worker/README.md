# Asfiyae Admin Worker

The public site remains on GitHub Pages. This Worker is a separate, private API for the static `/admin/` interface.

## Required Worker secrets

Add these in Cloudflare Dashboard → Workers & Pages → asfiyae-admin-api → Settings → Variables and Secrets:

- `ADMIN_USERNAME`: the administrator login name.
- `ADMIN_PASSWORD`: a long, unique password (20+ characters).
- `GITHUB_TOKEN`: a GitHub fine-grained personal access token limited to this repository, with **Contents: Read and write**. Do not grant workflow, administration, or organization permissions.
- `SESSION_SECRET`: a cryptographically random value of at least 32 bytes (for example, generate 64 hexadecimal characters with a password manager or `openssl rand -hex 32`).

Mark all four as **Secret**, not plain text. Never commit their values or paste them into the admin page.

## Public configuration

The Worker has these non-secret bindings:

- `GITHUB_OWNER=m14m1389kh-byte`
- `GITHUB_REPO=asfiyae`
- `GITHUB_BRANCH=main`
- `ALLOWED_ORIGINS=https://m14m1389kh-byte.github.io`

When a custom domain is connected to GitHub Pages, add its exact origin (for example `https://example.com`) to `ALLOWED_ORIGINS` in the Worker settings. Keep the GitHub Pages origin if it should continue to work.

## GitHub Pages

Set repository Settings → Pages → Build and deployment → Source to **GitHub Actions**. The workflow deploys the static `dist` directory. The default project-site base path is `/asfiyae/`; set the repository variable `SITE_BASE_PATH` to `/` when using a custom domain.

## Content

- Video entries use Aparat URLs and are embedded in the portfolio viewer.
- Poster and video cover files support JPEG, PNG, WebP, GIF, and AVIF up to 8 MB, stored under `public/media/portfolio/`.
- Metadata is stored in `data/projects.json`.
- Saving content commits to `main`, which starts the GitHub Pages deployment workflow.

The Worker validates the origin, issues short-lived signed bearer sessions stored in the admin tab's session storage (avoiding cross-site cookie restrictions), validates project fields and supported image file signatures, and never returns the GitHub token to the browser. Login and invalid-token attempts are tracked persistently in `SECURITY_KV` using rolling 24-hour and 30-day windows. A matching threshold creates a permanent IP block; no automatic expiry is applied.


## Admin security hardening

The deployed Worker uses the `SECURITY_KV` binding (namespace: `asfiyae-admin-security`) for persistent security state. The binding is created in the Cloudflare account and must remain attached to the Worker.

- Three incorrect username/password attempts from one IP within 24 hours trigger a permanent IP block at the admin API.
- Repeated requests with invalid bearer sessions (five within 30 days) trigger a permanent IP block.
- Permanent blocks remain in KV without an expiry and can only be removed by an authenticated administrator.
- Authenticated administrators can list blocked IPs at `GET /api/security/blocked` and remove a block with `DELETE /api/security/blocked?ip=...`.
- Security events are retained in KV for 30 days and exposed to authenticated administrators at `GET /api/security/events`.
- Sessions expire after eight hours, are bound to the originating IP, and are revoked on logout.
- The admin UI includes a dedicated security section to list blocked IPs and manually unblock them.

This protects the admin API, not the public GitHub Pages site itself. Whole-site IP blocking requires routing the public site through a Cloudflare-proxied custom domain. Browsers cannot be closed remotely; the server can only revoke access and show a warning.
