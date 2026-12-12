# Intila9a Foussana

A private, security-first portal for an elementary school serving **grades 1 to
6 only**. Teachers publish class-scoped learning materials; students and linked
parents can safely view them; the Director manages accounts, events, content,
and audit activity.

> **Project status:** Phase 2 foundations are in progress. The local preview
> provides a working, non-production authentication flow for all four roles; the
> persistent PostgreSQL features are delivered in the following phases.

## Technology decisions

- **Application:** Next.js App Router + strict TypeScript, Route Handlers, and
  Server Actions sharing one service/authorization layer.
- **UI:** Tailwind CSS and shadcn/ui, planned with a mobile-first, accessible
  design system and French default / Arabic RTL / English translations.
- **Data:** PostgreSQL + Prisma, with an explicit initial migration.
- **Security baseline:** server-enforced RBAC and object scope, private
  S3-compatible storage, short-lived signed downloads, Argon2id passwords,
  secure rotating sessions, TOTP for privileged roles, CSRF, rate limiting and
  audit trails (implemented in the security phase).
- **Quality/operations:** Vitest, Playwright, Docker Compose, GitHub Actions and
  OpenAPI contracts are introduced in the implementation phases.

The full architecture, planned source tree, role matrix, database invariants,
visibility predicates, and safe product assumptions are in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Schema and migration

- Prisma schema: [`prisma/schema.prisma`](prisma/schema.prisma)
- Initial PostgreSQL migration:
  [`prisma/migrations/20261115000000_initial_school_portal/migration.sql`](prisma/migrations/20261115000000_initial_school_portal/migration.sql)

The migration includes UUID primary keys, foreign keys, constraints, partial
indexes, and narrowly scoped triggers that protect key cross-record invariants.
The service layer will still authorize every request; database constraints are
an additional safety net, not an authorization substitute.

## Delivery phases

1. **Complete** — architecture, folder layout, Prisma model/migration, role and
   permission matrix.
2. Authentication, session security, password reset/forced change, TOTP and
   RBAC middleware.
3. Director account, assignment, event, moderation, dashboard, import and audit
   features.
4. Teacher post/editor and secure file upload/download features.
5. Student and parent scoped feeds, filters, calendar and notifications.
6. Responsive design polish, i18n/RTL, dark mode and accessibility.
7. Tests, sample seed data, CI, Docker, deployment documents and security
   review.

## Safe defaults recorded for this project

- An account uses a normalized lowercase email as its required login identifier;
  a username is optional.
- Grades are constrained at database level to 1–6. A class belongs to one grade.
- Roles are immutable once an account is created; role correction uses a new,
  correctly scoped account and deactivates the former account.
- A teacher assigned only to `3A` cannot publish to all third graders; a
  grade-wide assignment is required for grade-wide content.
- A parent must have a live parent-child link for every selected child; guessed
  content or file URLs outside that child’s class/grade scope return no data.
- Directors, not teachers, publish school events. Events may target all grades
  or one grade, but not a class.
- Removal is a reversible soft delete that always records its reason and actor.
- File objects are never public; only authorized, scanned files can receive a
  short-lived download URL.

## Publication modes

The publisher used by **both the Direction and the Teachers** offers an explicit
choice between two publication modes:

- **Document PDF** — attach a lesson, exercise or exam PDF (max 15 MB). The feed
  shows the file badge and a download button.
- **Publication** — text only. The content is rendered directly in the class
  feed, the teacher space and the moderation list; no file is stored.

The choice is validated on the server (`publicationType` in the post schema is
`PDF | PUBLICATION`), persisted (`posts.publication_type`), returned by the
API, and inferred for older clients that only send a file.

The interface is available in **French (default)** and **Arabic**, selectable
from the language switch shown on the first screen, the access screens and each
role space. Arabic renders the whole document right-to-left
(`<html dir="rtl" lang="ar-TN">`). Messages live in
[`src/messages/fr.ts`](src/messages/fr.ts) and
[`src/messages/ar.ts`](src/messages/ar.ts); TypeScript guarantees key parity
between the two catalogs. The choice is stored in the `intila9a_locale` cookie
(one year) through `POST /api/v1/locale`.

The interface language and the appearance are independent: Arabic and dark mode
compose correctly (`<html dir="rtl" lang="ar-TN" data-theme="dark">`).

## Appearance

The portal ships **light and dark** themes plus a **follow the system** option,
selectable from the sun / Auto / moon switch next to the language switch on the
first screen, the sign-in screens and every role space.

- The choice is stored in the `intila9a_theme` cookie (one year) via
  `POST /api/v1/theme`, so the server renders the right palette on the very
  first request: no flash of the wrong theme while the page loads.
- Without a cookie the stylesheet follows the operating system preference.
- Every color in the interface is a semantic token (`--ink`, `--surface`,
  `--text-*`, `--state-*` …) declared for both palettes in
  [`src/app/globals.css`](src/app/globals.css). Components never hard-code a hex
  value, so a new screen automatically works in both themes, and the dark
  palette meets WCAG AA contrast for text.

## Local development

```bash
npm install
npm run dev
# open http://localhost:3000
```

The dev server binds to port `3000` and uses Node.js 22.12+.

In local development **only** — when `DATABASE_URL` is absent, or
`NODE_ENV` is not `production` — authentication falls back to an in-memory
identity store so the login, secure cookie, logout, password-reset, CSRF,
throttling and role dashboards can be exercised without a database. That adapter
is refused in production: there it requires PostgreSQL and real accounts.

Production uses PostgreSQL 16+ (Neon on Vercel), private object storage for the
PDF files and a mail provider for password resets.

## Deployment on Vercel

The portal is configured for seamless deployment to Vercel:
- **Production Mode (the real portal):** supply `DATABASE_URL` (Neon injects it
  automatically), `APP_MODE=production`, the session secret and the mail/S3
  credentials. The interface language and appearance need no extra variables.
- **Zero-database mode** (`ENABLE_DEMO_MODE=true`) keeps the in-memory identity
  store available for temporary previews. Never enable it on the public
  deployment: it bypasses the database-backed accounts.
- See [`docs/DEPLOYMENT_VERCEL.md`](docs/DEPLOYMENT_VERCEL.md) for full step-by-step instructions.

## Validation commands

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
npm audit --audit-level=high
```

`npm test` currently covers 51 unit tests, including locale resolution, message
catalog parity, theme resolution and cookie policy, mode-aware post validation,
the PostgreSQL persistence of both publication modes and the additive migration.

`npm run prisma:validate` is also provided. In the Arena sandbox it cannot finish
because Prisma fetches a schema-engine binary from `binaries.prisma.sh`, a host
outside the permitted outbound network; it will run in a normal Docker/CI setup.

Do not add real credentials to the repository. `.env` files, local database
volumes, object-store data, and generated framework output are ignored.
