# Asfiyae Admin Worker

The public site remains on GitHub Pages. This Worker is a separate, private API for the static `/admin/` interface.

## Required Worker secrets

Add these in Cloudflare Dashboard → Workers & Pages → asfiyae-admin-api → Settings → Variables and Secrets:

- `ADMIN_USERNAME`: the administrator login name.
- `ADMIN_PASSWORD`: a temporary legacy password used only until the first successful login migrates it to PBKDF2. Keep it secret during migration; after the first successful login, the Worker stores a salted PBKDF2-SHA-256 hash in the `admin-auth` Durable Object and this secret may be removed.
- `ADMIN_PASSWORD_HASH` (optional): an explicit PBKDF2 hash override in the format `pbkdf2-sha256$600000$<base64url-salt>$<base64url-hash>`. If set, it takes precedence over the stored hash and legacy password.
- `ADMIN_TOTP_SECRET` (optional): a pre-provisioned Base32 TOTP secret. If absent, the first valid password login guides the administrator through one-time authenticator enrollment.
- `GITHUB_TOKEN`: a GitHub fine-grained personal access token limited to this repository, with **Contents: Read and write**. Do not grant workflow, administration, or organization permissions.
- `SESSION_SECRET`: a cryptographically random value of at least 32 bytes (for example, generate 64 hexadecimal characters with a password manager or `openssl rand -hex 32`).

Mark every configured credential as **Secret**, not plain text. After the successful migration and a verified MFA login, remove the legacy `ADMIN_PASSWORD` secret unless you intentionally retain it as a recovery path. Never commit their values or paste them into the admin page.

## Public configuration

The Worker has these non-secret bindings:
- `SECURITY_KV`: KV namespace `asfiyae-admin-security` for audit events, session records and the blocked-IP display index.
- `SECURITY_GUARD`: SQLite-backed Durable Object namespace bound to the exported `SecurityGuard` class. Worker metadata must declare `exports.SecurityGuard = { type: "durable-object", storage: "sqlite" }` and a `durable_object_namespace` binding named `SECURITY_GUARD`.

- `GITHUB_OWNER=m14m1389kh-byte`
- `GITHUB_REPO=asfiyae`
- `GITHUB_BRANCH=main`
- `ALLOWED_ORIGINS=https://m14m1389kh-byte.github.io,https://asfiyae.pages.dev`

The Cloudflare Pages project is connected to this repository and uses the root path. Keep both origins while both hosts remain active. Add a custom domain's exact HTTPS origin after that domain has been verified and connected.

## GitHub Pages

Set repository Settings → Pages → Build and deployment → Source to **GitHub Actions**. The workflow deploys the static `dist` directory. The default project-site base path is `/asfiyae/`; set the repository variable `SITE_BASE_PATH` to `/` when using a custom domain.

## Content

- Video entries use Aparat URLs and are embedded in the portfolio viewer.
- Poster and video cover files support JPEG, PNG, WebP, GIF, and AVIF up to 8 MB, stored under `public/media/portfolio/`.
- Metadata is stored in `data/projects.json`.
- Saving content commits to `main`, which starts the GitHub Pages deployment workflow.

The Worker validates the origin, issues short-lived signed bearer sessions stored in the admin tab's session storage (avoiding cross-site cookie restrictions), validates project fields and supported image file signatures, and never returns the GitHub token to the browser. Login and invalid-token attempts are tracked persistently in `SECURITY_KV` using rolling 24-hour and 30-day windows. A matching threshold creates a permanent IP block; no automatic expiry is applied.


## Admin security hardening

The Worker uses two persistence systems: `SECURITY_KV` (namespace `asfiyae-admin-security`) for audit/session display records and a SQLite-backed `SECURITY_GUARD` Durable Object namespace for atomic counters, permanent blocks, administrator password hashes, and TOTP replay protection.

- Three incorrect password or TOTP attempts from one IP within a rolling 24-hour window trigger a permanent IP block.
- Five invalid bearer-session requests from one IP within a rolling 30-day window trigger a permanent IP block.
- Each IP maps deterministically to one of 16 Durable Object shards; SQLite operations are synchronous within the shard, avoiding KV read-modify-write races while distributing load. Daily Durable Object alarms remove expired attempt rows without touching permanent blocks.
- Permanent blocks are authoritative in Durable Object SQLite and mirrored to KV for compatibility. The admin list queries all 16 shards and merges legacy KV-only blocks; blocks have no expiry and remain until an authenticated administrator removes them.
- Authenticated administrators can list blocked IPs at `GET /api/security/blocked` and remove a block with `DELETE /api/security/blocked?ip=...`.
- Security events are retained in KV for 30 days and exposed at `GET /api/security/events`; console logs contain only a SHA-256 IP fingerprint.
- Admin passwords are migrated on the first successful legacy-password login to a salted PBKDF2-SHA-256 hash (600,000 iterations). The plaintext secret can then be removed. An explicit `ADMIN_PASSWORD_HASH` secret can override the stored hash for password rotation.
- TOTP MFA is mandatory. If no TOTP secret is provisioned, the first valid password login starts a 10-minute enrollment flow and displays an authenticator secret and provisioning URI. Enter a fresh six-digit code to activate MFA. Used time steps are rejected to prevent replay.
- Sessions expire after eight hours absolute or 30 minutes of inactivity, are bound to the originating IP, and are revoked on logout.
- Authenticated administrators can inspect active sessions, revoke one session, revoke all other sessions, or revoke every session (including the current one).
- Request bodies are streamed and bounded before parsing; declared Content-Length is not trusted as the only size check.
- A manual GitHub Actions workflow-dispatch runs non-destructive live checks for Pages security headers, API CORS, authentication boundaries and request-size/content-type enforcement. It does not submit incorrect credentials or risk blocking the operator IP.

The Cloudflare Pages host applies the site-wide browser security headers. The legacy GitHub Pages origin remains separately reachable and does not honor the `_headers` file; it should be retired or redirected after the custom-domain cutover. These IP blocks protect the admin API, not public-page viewing. Whole-site IP blocking requires a verified custom domain routed through Cloudflare. Browsers cannot be closed remotely; the server can only revoke access and show a warning.


## Email OTP administrator login

Email OTP is the sole admin login method in this change; the TOTP/Authenticator login path has been removed from the Worker and admin UI. On first email-allowlist access, a one-time Durable Object migration clears the legacy TOTP secret and pending enrollment values. Do not enable or deploy this login flow until Gmail OAuth delivery secrets are configured and end-to-end delivery has been tested.

- Set the Worker variable `EMAIL_OTP_ENABLED=true` only after Gmail OAuth is ready.
- The Worker secret `ADMIN_EMAILS` bootstraps the initial allowlist. It is currently set to the primary administrator address `m14m1389kh@gmail.com`.
- The first address in the Durable Object allowlist is the primary administrator. Only this email can add or remove other administrator addresses. The primary address itself cannot be removed through the panel.
- The admin panel Security section provides a dedicated access-management interface showing the primary account and other permitted administrators.
- Configure these Worker secrets: `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, and `GMAIL_SENDER`. The sender must be the Gmail account that authorized the OAuth client.
- The OAuth authorization must grant only `https://www.googleapis.com/auth/gmail.send`. Store the refresh token and client secret only in Worker Secrets.
- A correct shared username/password followed by an allowlisted email triggers a six-digit code. Codes expire after 10 minutes, are bound to the requesting IP, and are single-use. Five incorrect code entries invalidate the challenge.
- Three attempts using an email outside the allowlist from one IP in 24 hours trigger the existing permanent IP block mechanism and create an audit event. Unknown email addresses are stored only as SHA-256 fingerprints in event metadata.
- Admin allowlist state is persisted in the `admin-auth` Durable Object; the `ADMIN_EMAILS` secret is used to bootstrap it when the list is empty.

### Google OAuth note

For a personal Gmail sender, Google OAuth must be configured with offline access so a refresh token can be stored in Worker Secrets. Use the Gmail API `gmail.send` scope, not broad mailbox access. Google OAuth apps left in the External / Testing audience have refresh tokens that expire after seven days; Google's Personal mode is intended for one personal account and does not have that testing-mode expiry. Check the current Google Auth Platform audience requirements before enabling production email login.
