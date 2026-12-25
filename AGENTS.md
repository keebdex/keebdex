# Keebdex Agent Instructions

This is the canonical instruction file for every AI coding agent working in this repository (Claude Code, OpenAI Codex, Cursor, GitHub Copilot, and others). Together with the `AGENTS.md` files listed below it is the single source of truth. A tool-specific file (`CLAUDE.md`, `.github/copilot-instructions.md`) only points to the `AGENTS.md` beside it, or to this one, and holds what is specific to that tool; it is never a bare `@AGENTS.md` line, but says in a sentence where the shared instructions live and how the tool loads them.

Keebdex is a Nuxt 4 application for keyboard collectors, backed by Supabase. Use Bun for local commands.

Area rules live next to the code, so they load only when they apply. Read them before editing there if your tool has not loaded them:

- `app/AGENTS.md`: Vue, Nuxt UI, page layout, images, forms, and toasts.
- `server/AGENTS.md`: API handlers, validation, permissions, and record keys.
- `supabase/AGENTS.md`: migrations.

## Working on a Task

1. Read the task plan in `.ai/plan/` if one applies, and the matching file under "Feature Reference".
2. Follow the closest existing pattern (same domain, same kind of file) before inventing a new one.
3. Do what was asked. List other worthwhile work at the end instead of doing it, and leave generated files alone.
4. Check once: the narrowest check for what you changed, then `bunx eslint .`, `bunx oxfmt --check .`, and `bun run typecheck` once at the end. Do not re-run passing checks. Test risky changes (auth, permissions, migrations, record keys) as much as they need, and report only the checks that ran.
5. Do not commit, branch, or open a PR unless the user asks (see "Git and Documentation").

## Important Commands

- `bunx eslint .` (or `--fix`): there is no `lint` script in `package.json`.
- `bunx oxfmt <files>` (or `--check .`): formats code with oxfmt's defaults, but with single quotes and no semicolons; `.oxfmtrc.json` also lists what to skip (Markdown, which markdownlint checks, and the generated files). ESLint does not check formatting; the pre-commit hook runs both. oxfmt's version is pinned because a new one can change the output: after an update, reformat the whole repository in the same change.
- `bun run typecheck`: `tsc` over the server and app projects Nuxt writes in `.nuxt/` (the dev server, `nuxt prepare`, or a build creates them; never run `nuxt prepare` while the user's dev server is running). Both are clean: keep them at zero errors.
- `bun run dev`, `build`, and `generate` regenerate `server/utils/table-fields.generated.ts` first (`pre*` hooks). Never run `bun run generate:table-fields` yourself (see "Generated Data and Database Types").
- `bun run build`: a production build, worth running for server or schema changes when practical.

There is no test script or test suite. Do not claim tests passed unless a relevant check was actually run.

## Repository Notes

- `app/utils/keeb-modules.ts`: the `KeebModule` type (from the database's `module` enum), `KEEB_MODULES` (`artisan`, `keyboard`, `keyset`, sidebar order), `isKeebModule`, and `KEEB_MODULE_LABELS` / `KEEB_MODULE_ICONS`. Use them wherever a value is one of the modules (`domain` in submissions, suggestions, and revisions; image upload `category`; the sidebar) instead of writing the union or list again. Records that are a page of their own (sculpt, keyset, keyboard) are `PAGE_ENTITY_TYPES` in `suggestions.ts`. Server code imports both explicitly.
- `package.json` `description` is the one description of Keebdex: `runtimeConfig.public.site.description` serves it as the default meta description and OG text, and the home hero, `/features`, and `/brand` show it. Read it from there instead of writing it again; the README's first line, the GitHub repository and organization descriptions, the brand kit (`keebdex/brand`: its README and banner tagline), and the project card on the owner's blog (`content/projects/1.keebdex.json` in the `blog` repository, followed by the home page's second meta sentence) repeat it by hand, so change them with it.
- `supabase/`: a separate Git repository (gitignored here) holding the SQL migrations and seed files, with its own `AGENTS.md` and Conventional Commits.
- `.ai/plan/` and `.ai/pr/`: task plans and PR notes for agents (see "Plans, PR Notes, and Keeping Instructions Current"). `.ai/` is gitignored, so these files exist only in the working copy where they were written.
- Preserve Nuxt file-based routing paths when moving or renaming pages and API handlers.
- Build URL slugs (sculpt, keyset, keyboard, maker, and brand slugs, download filenames) with `urlSlugify` (`app/utils/slug.ts`, import it explicitly on the server), not `slugify` (ESLint rejects the import): it drops punctuation (`'`, `.`, `:`, `+`) the same way the artisan sync does (`aviary.common.slug` in keebdex/aviary), so synced and app-made slugs match. Colorway ids are the exception: `colorways.post.ts` hashes a plain `slugify` slug into `colorway_id`, and changing it would change existing ids.
- Use native JavaScript or `es-toolkit`; ESLint rejects lodash. Import `sortBy` from `es-toolkit/compat`, which keeps lodash behavior (nested paths such as `'artisan.maker_id'`, several keys, `null` last); take the rest (`groupBy`, `keyBy`, `omit`) from `es-toolkit` with a key callback, since its main entry does not accept key strings.

## Generated Data and Database Types

`app/types/database.types.ts` is generated from the Supabase schemas `public` and `ingest` by `bun run generate:types` (the Supabase CLI against the production project, then `generate:table-fields`), and `server/utils/table-fields.generated.ts` is generated from those types via `bun run generate:table-fields`. It lists only the `public` tables, since `pickTableFields` writes only there; the `ingest` endpoints write fixed columns. Never hand-edit either file or run either script yourself; the `pre*` hooks of `dev`, `build`, and `generate` rerun `generate:table-fields` from the committed types, which leaves it unchanged. The user runs `generate:types` once they apply any related migration against their Supabase project; a schema the app reads besides these two is added to its `--schema` list. When a migration adds/changes columns, just describe the expected shape in the migration's comments and leave the generated files untouched.

Keep database relationships and table names aligned with the generated `Database` type. Do not silently invent columns, tables, or enum values.

- For schema changes, draft an idempotent SQL migration under `supabase/migrations/` for the user to review and run in the Supabase SQL editor. `supabase/` is its own repository: commit there only when asked, following `supabase/AGENTS.md`.

## Permissions

- A user has at most one `role`; the Supporter badge (donated) is the separate `users.supporter` flag (`SUPPORTER_BADGE`, `userRoleLabel` in `app/utils/index.ts`), never a role, and grants no access. Supporter perks follow `users.supporter_until` instead (payments add days, see `docs/agents/supporters.md`): list every perk in `SUPPORTER_PERKS` (`app/utils/supporters.ts`, its `gated` flag locks it) and check it with `canUsePerk` (`userStore.canUsePerk(perk)`), which lets admins and editors through and otherwise uses `isSupporterActive` (`app/utils/permissions.ts`), or `is_supporter()` in the database, never with the badge or a date compared by hand, and keep a lapsed supporter's data. Its color, `supporter` (`--color-supporter` in `app/assets/main.css`), is a Nuxt UI theme color (`ui.theme.colors` in `nuxt.config.ts`), so components take `color="supporter"`. Only admins change role, assignments, `supporter`, `supporter_until`, or `supporter_link_code` (`POST /api/admin/users/:id`, enforced by `guard_user_role`); payments change the last two through security definer functions.
- Role/assignment rules (`admin`, `editor`, `maker`, `designer`) are centralized in `app/utils/permissions.ts` (`canManageAssignment`, `canManageAnyAssignment`, and `canManageAll` for admins and editors without assignments) and reused by the client (`userStore.isEditable()`, `userStore.isModerator`) and the server (`server/utils/admin.ts`); `can_manage(scope)` and `can_manage_all()` mirror them in the database. Assignments match a page exactly: a maker's `maker_id` covers its sculpts and colorways, a brand slug its keyboards, releases, and variants, and a keyset's `profile_keyset_id` (e.g. `gmk/olivia`, never the profile alone) the keyset, its kits, and its colors. Do not reimplement role branching inline; extend or call the shared utility instead. Keep `app/middleware/auth.ts`, `app/middleware/admin.ts`, and server-side authorization checks aligned.

## Cloudflare Worker Budget

Production runs on Cloudflare Workers, where CPU time per request is capped (`limits.cpu_ms` in `wrangler.jsonc`, Error 1102 when exceeded).

- Add new private or list-heavy pages to the `ssr: false` group in `routeRules` (`nuxt.config.ts`); public catalog pages keep SSR. Do not cache rendered HTML: it depends on the theme and color-mode cookies and the device.
- Keep SSR payloads small: trim with `pick`/`transform` in `useAsyncData` or select fewer columns on the server.
- `nuxt.config.ts` runs only at build time, so never read secrets from `process.env` there: the value would be baked into the bundle.
- Read `docs/agents/cloudflare.md` before touching route rules, the sitemap, environment variables, the Nitro preset, `wrangler.jsonc`, icons, or global CSS imports.

## Feature Reference

Read the matching file before working on one of these features; each holds its schema, endpoints, components, and rules.

- Community Submission Workflows, including the nested wizards and their direct links: `docs/agents/submissions.md`
- Edit Suggestions: `docs/agents/edit-suggestions.md`
- Discovered Keysets (crawled forum keysets, the Discovered tab, its approve wizard, and `/api/ingest`): `docs/agents/discovered-keysets.md`
- Revision History: `docs/agents/revision-history.md`
- Notifications: `docs/agents/notifications.md`
- Announcements and the toaster: `docs/agents/announcements.md`
- Theme Preset System and appearance sync: `docs/agents/theme-presets.md`
- Catalog Pages (home, catalog lists and the maker, brand, and profile pages, keyset pages, keyset, keyboard, and sculpt detail pages, the colorway drawer, shared detail-page heroes, cards, and header actions, and the app layout and sidebar): `docs/agents/catalog-pages.md`
- Artisan Forms, Wishlist, Share Card, and Colorway Search (sculpt renames, colorway stems, Wishlist Image builder, the trading cards, the palette group and `/artisan/search`): `docs/agents/artisan.md`
- Collections, Save to Collection, and the Trading Hub: `docs/agents/collections.md`
- Leaderboard: `docs/agents/leaderboard.md`
- Supporter Payments and Perks (the Buy Me a Coffee webhook, payments turned into days of perks, link codes, the Supporter settings tab, and the admin payment tools): `docs/agents/supporters.md`
- Images (the Cloudflare Images provider, presets, logos, `SharedSnapshot` captures): `docs/agents/images.md`
- Cloudflare Workers (route rules, sitemap, environment variables, Nitro preset, `wrangler.jsonc`, icons): `docs/agents/cloudflare.md`
- Changelog and Releases (the changelog files and page, cutting a release, the release-notes style): `docs/agents/releases.md`

## Git and Documentation

- Commit messages follow Conventional Commits through commitlint. Do not create commits, branches, or pull requests unless explicitly requested; a request to commit also covers the branch the commit goes on. Writing the PR notes file described below is not a commit.
- Keep history linear: never create merge commits on a branch. To bring a branch up to date with `main` or resolve its conflicts with `main`, rebase it onto `origin/main` (asking for that is asking for the rebase), keep every commit and its message, and resolve each conflict in the commit that causes it. A rebased branch that was already pushed needs a force push, which still waits until the user says so.
- Write user-facing notes for unreleased changes in `content/changelog/unreleased.md` (create it with `title: Unreleased` frontmatter when it is missing); `CHANGELOG.md` only points there. Release notes are read by collectors, not developers: each entry is a full, present-tense sentence about what users see or can now do and why it helps, merged with any entry on the same feature, and internal work users never see is left out. Follow "Release notes" in `docs/agents/releases.md` for the shape, and use its release steps to cut a release. Edit a released version in its `content/changelog/v<version>.md`, never on GitHub, whose releases are copies of those files.
- Do not commit secrets or `.env` files.

## Plans, PR Notes, and Keeping Instructions Current

- Task plans live in `.ai/plan/`, one Markdown file per task. Read this file and the relevant plan before starting, follow the plan steps in order, and tick each completed step.
- Whenever you execute a plan file, also create (or update) a PR notes file at `.ai/pr/<plan-file-name>.md` with the pull request title and summary:

  ```md
  # <PR title>

  ## Summary

  <one paragraph: what changed and why, as a reader of the merge commit needs it>

  <details: notable decisions, manual steps for the user (e.g. migrations to apply), and the checks that were actually run>
  ```

  Open every pull request body (here and in `supabase/` and aviary) with that one-paragraph summary: it is what the reviewer reads first and what goes into the merge commit's message. Write the title in Conventional Commits style. Do not claim tests, lint, or builds passed unless they were run. Keep the PR notes in sync if the work deviates from the plan.

- After finishing a task, update the instructions it made wrong, in the file that covers them: feature details in `docs/agents/`, area rules in `app/AGENTS.md` or `server/AGENTS.md`, and this file only for rules most tasks need. Write down what the code does not show (constraints, reasons, manual steps, contracts shared across repositories), not how a page looks or which props a component takes. Replace outdated text instead of adding to it, and prefer a lint rule over a sentence when a tool can check it.
- Also update the plan file: tick completed steps and record deviations in its notes section.
- This file is written in English and stays in English.
