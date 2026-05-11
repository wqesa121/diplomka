# NeuraCMS

Production-ready AI-powered headless CMS built with:

- Next.js 16 (App Router, Server Components, Server Actions)
- TypeScript strict mode
- Tailwind CSS + shadcn/ui + Radix/Base UI primitives + lucide icons
- MongoDB Atlas + Mongoose
- Auth.js (NextAuth v5 beta) with MongoDB adapter + credentials auth
- Google Gemini API via @google/generative-ai
- Unsplash API for royalty-free image selection
- Zod validation
- Tiptap rich text editor

## Recommended project structure

```text
src/
	app/
		(public routes)
			login/
			api/
				auth/
				posts/
		admin/
			articles/
				[id]/edit/
				new/
	actions/
		ai-actions.ts
		article-actions.ts
		auth-actions.ts
	components/
		articles/
		auth/
		editor/
		layout/
		ui/
	lib/
		ai/
		auth/
		validators/
		env.ts
		mongodb.ts
		mongodb-client.ts
		articles.ts
		slug.ts
	models/
		Article.ts
		User.ts
	types/
		next-auth.d.ts
```

## Environment variables

Copy .env.example to .env and fill all values:

```bash
cp .env.example .env
```

Required keys:

- MONGO_URI
- NEXTAUTH_SECRET
- NEXTAUTH_URL
- GOOGLE_GENERATIVE_AI_API_KEY
- GEMINI_MODEL
- UNSPLASH_ACCESS_KEY
- MONGO_DB_NAME (optional, default neuracms)
- SEED_ADMIN_EMAIL (optional, for seed script)
- SEED_ADMIN_PASSWORD (optional, for seed script)
- SEED_ADMIN_NAME (optional, for seed script)
- AUDIT_LOG_TTL_DAYS (optional, default 180)
- AUDIT_PRESET_TTL_DAYS (optional, default 365)
- APP_BUILD_ID (optional, default local)
- APP_GIT_COMMIT (optional, default unknown)
- METRICS_TOKEN (recommended in production to protect /api/metrics)
- METRICS_TOKENS (optional CSV list for zero-downtime token rotation)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Guest users are redirected to the public blog at /posts.

## Authentication bootstrap

Use the registration API once to create first admin user:

```bash
curl -X POST http://localhost:3000/api/auth/register \
	-H "Content-Type: application/json" \
	-d '{"email":"admin@example.com","password":"StrongPass123!","name":"Admin"}'
```

Then login at /login.

Alternative bootstrap via seed command:

```bash
npm run seed:admin
```

The seed command creates an admin only if user with SEED_ADMIN_EMAIL does not exist.

TTL index migration command:

```bash
npm run migrate:ttl
```

Run it after changing AUDIT_LOG_TTL_DAYS or AUDIT_PRESET_TTL_DAYS.

## RBAC

- admin: create, edit, delete articles
- editor: create, edit articles
- delete action is restricted to admin

RBAC is enforced in server actions, not only in UI.

## Security hardening included

- HTML sanitization before rendering post content on public page
- AI generation rate limit per authenticated user
- Login attempt rate limit by email
- Registration endpoint rate limit by client IP (HTTP 429 + Retry-After)
- CSP and HTTP security headers from Next.js config
- Structured audit trail in MongoDB (auth, AI, security events)
- Request tracing with X-Request-Id header

Security headers and CSP are applied in middleware with per-request nonce.
This allows stricter script-src policy in production.

Applied headers include:

- Content-Security-Policy
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin
- Permissions-Policy (camera/microphone/geolocation disabled)
- Cross-Origin-Opener-Policy: same-origin
- Cross-Origin-Resource-Policy: same-origin
- Origin-Agent-Cluster: ?1
- X-DNS-Prefetch-Control: off
- Strict-Transport-Security (production)

CSP reports are collected at:

- POST /api/security/csp-report

Audit logs are stored in MongoDB collection for model AuditLog.

Retention policy:

- Audit logs auto-expire after 180 days (MongoDB TTL index)
- Saved audit presets auto-expire after 365 days (MongoDB TTL index)

For protected admin routes, middleware redirects guests to /login with callbackUrl.

## Public pages

- /posts: published articles feed with pagination and filters
- /posts/[slug]: article page with SEO metadata from metaTitle/metaDescription

## Admin pages

- /admin/audit: audit events with filters and pagination (admin only)

Audit page extras:

- quick filter presets (failures/rate-limited/login/AI for last 24h)
- CSV export for current filters via /api/admin/audit/export
- dedicated failures-only CSV export button
- custom saved presets for admin filters

## Public Headless API

### GET /api/posts

Query params:

- page (default 1)
- limit (default 10, max 50)
- search (title/meta/tags)
- tag (exact tag match)

Returns only published posts.

### GET /api/posts/[slug]

Returns a single published post by slug.

## AI generation workflow

In article create/edit form, click Generate with AI and provide:

- topic
- keywords (optional)
- desired length
- tone
- audience (optional)

NeuraCMS generates:

1. SEO title
2. Meta description (150-160)
3. Slug
4. Full markdown article
5. 10-15 tags
6. Image search query
7. 5-6 Unsplash images

Generated markdown is converted to HTML and injected into Tiptap editor.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run smoke:ops
npm run predeploy
npm run predeploy:full
```

`predeploy` runs: lint -> typecheck -> unit tests.
`predeploy:full` runs: predeploy -> smoke ops.
`predeploy:full` requires a running app on `SMOKE_BASE_URL` (default `http://localhost:3000`).
For secured metrics checks in smoke stage, set `SMOKE_METRICS_TOKEN`.

Smoke ops environment:

- SMOKE_BASE_URL (optional, default http://localhost:3000)
- SMOKE_METRICS_TOKEN (optional, enables authorized /api/metrics and /api/metrics/reset checks)

CI pipeline:

- GitHub Actions workflow at `.github/workflows/ci.yml`
- Runs `predeploy` on push/PR and then runs full smoke checks with MongoDB service

## Ops endpoints

- GET /api/live: fast liveness probe without DB dependency
- GET /api/health: JSON health with MongoDB check and service metadata
- GET /api/ready: readiness probe (200 ready / 503 not-ready)
- GET /api/metrics: Prometheus-style runtime counters for live/health/ready checks
- POST /api/metrics/reset: reset in-memory runtime metrics

Reset endpoint protection:

- access policy is same as /api/metrics
- rate-limited: 5 attempts per 10 minutes per IP

Metrics access policy:

- allow if current session is admin
- or allow if header x-metrics-token (or Authorization: Bearer) matches
	METRICS_TOKENS or legacy METRICS_TOKEN

Example reset call:

```bash
curl -X POST http://localhost:3000/api/metrics/reset \
	-H "x-metrics-token: your-active-metrics-token"
```

Metrics include:

- request counters for live/health/ready
- failure counters for health/ready
- latency histogram for live/health/ready endpoints
