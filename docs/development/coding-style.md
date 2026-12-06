# Coding style

Strict TypeScript, typed boundaries, small feature modules, server-side authorization, explicit domain errors, and zero inline lint/type suppressions. `tsconfig`: `strict`, `noEmit`, `moduleResolution: bundler`, `isolatedModules`, `target ES2022`, `@/* -> src/*`. Format with Prettier, lint with ESLint (`eslint . --max-warnings=0`). Scripts: `pnpm format`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Size and policy limits

- Handwritten logic files stay at or under **300 lines** (`validate_size_cap.py`); functions stay at or under **50 lines**, complexity <= 10, nesting <= 3, parameters <= 4.
- Split an overgrown module into a top-level file plus a sibling folder of the same name (`chat-panel.tsx` and `chat-panel/views.tsx`, `use-feed.ts`), keeping the top-level file as the public entry so imports stay stable. Route special files (`page.tsx`, `route.ts`) keep their helpers in a private `_page/` or `_route/` folder, and `"use server"` files keep each action module in `actions/`.
- `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, and `eslint-disable` comments are forbidden (`validate_source_policy.py`).
- Shared infrastructure (`src/core`) never imports feature modules (`validate_boundary.py`); features import inward toward `domain/` and `data/`.
- UI uses custom CSS tokens in `src/styles/` (mobile-first `min-width` queries, semantic variables from `tokens/theme.css`, no Tailwind/shadcn) and local fonts loaded via `next/font/local` from `assets/fonts/`.
- No `NOTE` comments; allowed comment markers are `TODO`, `FIXME`, `HACK`, `OPTIMIZE`, and `cSpell`.

## Patterns

- **Server components** fetch data; pages are thin. **Server actions** (`"use server"`) live in `src/features/*/actions.ts`. Route handlers handle multipart uploads, Auth.js, and file streaming.
- **`runAction`** returns `ActionResult = {success:true,...} | {success:false,error,code}`; unknown errors log safely and return `"The request could not be completed."` + `internal_error`.
- **`DomainError`** maps to HTTP codes in `errorResponse` (`unauthenticated 401`, `forbidden 403`, `not_found 404`, `validation_failed 400`, `upload_too_large 413`, `unsupported_format 415`, `invalid_filename 400`, `invalid_transition 409`, `submission_locked 409`, `conflict 409`).
- **Input**: Zod; `parseInput(schema, input)` turns the first issue into `DomainError("validation_failed", ...)`; `idSchema = string trim 1..64`.
- **Auth**: `requireUser`, `requireRole(...UserRole)`; middleware `canAccessPath`. See [Security](../security-compliance/security.md). (`defense` and `grading` actions currently rely on middleware rather than in-action authorization.)
- **DB**: Prisma singleton; `runInTransaction` (`maxWait 5000`, `timeout 10000`, optional `isolationLevel`); guarded `updateMany where state=...` + conflict on zero rows.
- **Realtime**: publish after commit; never throw; `publishEvent`. **Mail**: `sendMail` never throws; missing SMTP is a no-op. **Storage**: `putObject/getObject/removeObject`; `storeFile/discardFile`; HMAC `createDownloadUrl`.
- **Logging**: JSON `info/warn/error`; `errorContext`; **identifiers and codes only — never file contents, tokens, or full personal records**.
- **`"use client"`** only where interactivity is needed; use `Dialog` rather than `window.confirm` in Thesara UI flows.

## Naming

`kebab-case` files; `PascalCase` components and types; `camelCase` functions; pure rules in `domain/`; repositories `*-repository.ts`; actions `*Action`; route groups `(role)`; `@/` alias. UI copy uses plain-school `Advisor` terminology while Prisma models and enums retain `COORDINATOR`.
