# Coding style

Strict TypeScript, typed boundaries, small feature modules, server-side authorization, explicit domain errors. `tsconfig`: `strict`, `noEmit`, `moduleResolution: bundler`, `isolatedModules`, `target ES2022`, `@/*→src/*`. Format with Prettier, lint with ESLint (`eslint . --max-warnings=0`). Scripts: `pnpm format`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Shared infrastructure (`src/core`) never imports feature modules; features import inward toward `domain`/`data`. No `NOTE` comments; comment vocabulary `TODO/FIXME/HACK/OPTIMIZE/cSpell`.

## Patterns

- **Server components** fetch data; pages are thin. **Server actions** (`"use server"`) in `src/features/*/actions.ts`. Route handlers for multipart uploads + NextAuth + files.
- **`runAction`** returns `ActionResult = {success:true,...} | {success:false,error,code}`; unknown errors logged + `"The request could not be completed."` + `internal_error`. Never leak internals.
- **`DomainError`** with `DomainErrorCode`; map to HTTP in `errorResponse` (`unauthenticated 401, forbidden 403, not_found 404, validation_failed 400, upload_too_large 413, unsupported_format 415, invalid_filename 400, invalid_transition 409, submission_locked 409, conflict 409`).
- **Input**: Zod; `parseInput(schema, input)` → first issue `validation_failed`; `idSchema = string trim 1..64`. Feature schemas in `src/features/*`.
- **Auth**: `requireUser`, `requireRole(...UserRole)`; middleware `canAccessPath`. See [Security](../security-compliance/security.md). **Note**: `defense`/`grading` actions currently omit in-action authorization.
- **DB**: Prisma singleton; `runInTransaction` (`maxWait 5000`, `timeout 10000`, `isolationLevel?`); guarded `updateMany where state=...` + conflict; no partial unique indexes.
- **Realtime**: publish after commit; never throw; `publishEvent`. **Mail**: `sendMail` never throws; missing SMTP → no-op. **Storage**: `putObject/getObject/removeObject`; `storeFile/discardFile`; HMAC `createDownloadUrl`.
- **Logging**: JSON `info/warn/error`; `errorContext`; **identifiers and codes only — never file contents, tokens, full personal records**.
- **`"use client"`** only where interactivity needed; server components for data.
- **Comments**: no `NOTE`; no docstrings unless requested; keep only comments carrying invariants; `TODO/FIXME/HACK/OPTIMIZE/cSpell` only.

## Naming

`kebab-case` files; `PascalCase` components/types; `camelCase` functions; domain pure functions in `domain/`; repositories `*-repository.ts`; actions `*Action`. Route groups `(role)`. `@/` alias.
