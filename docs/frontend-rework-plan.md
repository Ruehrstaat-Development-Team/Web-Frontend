# Frontend implementation plan: Ruehrstaat Web-Frontend × hardened API × stitch design

## Status (2026-12-06)

- **Done:** Phases 0–8 (one or more commits each on `feature/frontend-rework`).
  - Phase 4: `/carrier`, `/carrier/new` and `/carrier/[id]` run on `app/components/Carrier/*` and `useMoria`. The old `Page/Carrier*` components are gone.
  - `/carrier/[id]` loads the public carrier first. It asks for the full one only for admins, or when the public owner name matches the user: `GET /carrier/:id` answers 403 to other members and 500 for ownerless carriers. After a save it reloads the carrier, because the PATCH response lacks the owner.
  - Phase 5: `/commanders` sorts the rank groups client-side and shows compact dossier cards (`app/components/Commander/CommanderCard.vue`) with the rank insignia instead of portraits; the signed-in commander's card is marked.
  - Phase 6: `/admin` (`app/components/Admin/*`). Edit and create run in a dialog form; admin, ban and 2FA removal go through `AdminConfirmDialog`. The admin can't change admin or ban on themselves. The re-auth dialog sits above other dialogs (`z-[60]`), because a fresh-session action can start from one.
  - Admin 2FA removal needs the API fix from `Ruehrstaat-API` branch `fix/admin-remove-totp` (merged into the API's `dev` on 2026-12-06). Without it, `DELETE /users/:id/totp` answers 500: it wrote NULL into the NOT NULL `otp_backup_codes` column.
  - Phase 6 follow-up: the directory sorts by name or by rank.
  - Phase 7: the home hero keeps the existing squadron copy and shows live carrier and commander counts from the public endpoints. The fake "Desktop-App / Live-Data: Connected" indicators are gone (no API behind them). Three sections follow: links to the site's areas, the rank ladder with live counts (plus "No rank" when the public roster lists any), and general facts about Elite Dangerous and fleet carriers. All copy beyond the hero text is new and still needs a review by the squadron.
  - Gallery and Information were already `PagePlaceholder` shells.
  - Phase 8: every user-facing API error code has a message in both languages. The en/de locale files have the same keys and no template text is hard-coded. Removed: the auth handoff notes, the stale `server/assets/_locales` copies, and the unused shadcn card and stepper. The progress bars format percentages per locale, and the app stops with an error when `API_BASE_URL` is missing.
  - Moria info is public (2026-12-06): `GET /moria/info` no longer needs a session (API branch `feature/information-gallery`), and `useMoria` loads it for everyone, so visitors see carrier images too.
- **Before merging into `dev`:**
  - have the squadron review the new home copy
- **Dev-server gotcha:** nuxt-i18n-micro 4.1.4's translation watcher crashes with "Cannot read properties of undefined (reading 'map')" after Nitro rebuilds, for example when files are added or deleted. Restart `pnpm dev`. This is an upstream bug (the private config omits `rootDirs` outside prerendering).
- **Decision made after the plan:** the user/login block stays at the **bottom** of the sidebar (footer), not at the top as stitch shows and Phase 1 says.
- `stitch/` was removed before the merge. The design reference stays in git history: `git show 81b1719 --stat` lists its files.

## Context

- **Frontend codebase:** the real app is on `origin/dev` (forked from `main` in 2024). It uses Nuxt 4, Tailwind 4, shadcn-vue/reka-ui, Pinia, vee-validate+zod, nuxt-i18n-micro and @sentry/nuxt. It already has a sidebar shell, a login form, carrier list/detail/create pages and an index hero.
- **API:** the backend to target is `Ruehrstaat-API` **`origin/dev`**. Its "security: harden auth sessions and recovery flows" commit introduced a new contract:
  - HttpOnly `refresh_token` cookie with multiple sessions and an Origin check
  - "session-bound" and "fresh-session" guards
  - email-link secrets passed in URL fragments
  - stricter password policy
  - new endpoints: public commanders, categories, Moria, quick/passive login

  The frontend on dev predates this contract. Its auth works as follows, and none of it is compatible:
  - it persists the bearer token in a cookie
  - the Discord callback expects `?tokend=` in the URL
  - the register form posts to a hardcoded `localhost` URL
- **Design:** `stitch/` ("Tactical Void" HUD look, now only in git history at `81b1719`) is a loose visual guideline. Its texts and duplicated layouts are not specs.
- **Outcome:** a dev-based frontend that works with the hardened API, restyled toward stitch, covering every feature the API offers today.

**Decisions made with the user:**
1. Port the useful fixes from this session's uncommitted `main` work into the dev-based branch.
2. Build as an SPA (`ssr: false`) on static hosting.
3. Pages without an API (Gallery, Information) stay as styled placeholder shells.
4. Keep light mode next to the dark stitch look.

## Architecture constraints (from the API code)

- **`POST /v1/auth/refresh`, `/logout` and `/logout/all`** work only via the HttpOnly `refresh_token` cookie. They also require an allowed `Origin`/`Referer` (`auth/proxy.go`). As a result, only the browser can refresh, so all API calls use `credentials: "include"`.
- **Login, TOTP and FIDO2 responses** return `{ token, expiresAt }` (unix seconds). The refresh token is never in the body.
- **Session-bound routes** (`RequireSessionBoundAuth`) need three things together: Bearer token + refresh cookie (same `sid`) + allowed Origin. This covers `/users/*` and `/carrier/*`. (`/moria/info` used to be one too; it is public now.)
- **Fresh-session routes** (`RequireFreshBrowserSession` / `RequireFreshAdminSession`) return **428 `A2014`** if the login is not recent. These are: TOTP, Discord/FIDO2 linking, admin create user, admin edits of other users, and TOTP removal.
- **Errors** come as `{ error, code, name }` with codes like `A2003`. Login variants add `state`:
  - `A2003` (428): OTP required, continue with `POST /auth/login/totp {state, code}`
  - `A2002` (428): not activated, resend with `POST /users/activation/resend?state=`
- **Discord login:**
  1. `GET /auth/login/discord?redirect_to=<frontend url>` returns `{url}`.
  2. The browser goes to Discord. The API callback sets the cookie and redirects to `redirect_to?success=true|false`.
  3. The frontend then calls `/auth/refresh`.
- **Email links** have the form `{FRONTEND_URL}/{locale}/activate/{id}#activation=…`, `/{locale}/changeMail/{id}#ect=…` and `/{locale}/reset-password/{id}#ret=…&totp=true|false`.
- **Password policy:** at least 10 characters with upper case, lower case, a digit and a symbol.
- **SameSite defaults to `lax`.** The frontend and API must be same-site (e.g. `ruehrstaat.de` + `api.ruehrstaat.de`, or localhost:3000 + localhost:8000).
- **`GET /public/cmdrs/` returns its groups in random order.** It builds them from a Go map, so the frontend must sort them by rank: `ruehrer, vize-ruehrer, loeffler, bruehwuerfel, brei`.

## Phase 0: Branch setup and porting fixes

1. On `main`, stash my uncommitted session work so it stays recoverable: `git stash push -u -m "main upgrade session (ported to dev)"`. Exclude `stitch/` from the stash.
2. Create `feature/frontend-rework` from `origin/dev`. Copy `stitch/` along (it's untracked, so it stays in the working tree), or commit it under `design/stitch/` if wanted.
3. Upgrade packages to latest with `pnpm`. Known breaking spots:
   - **`@sentry/nuxt` 10 → 11:** `sourceMapsUploadOptions` is gone. Use the top-level `org`/`project`/`authToken` and `sourcemaps: { disable: "disable-upload" }` (dev's comment says CI handles uploads).
   - **`zod`:** keep 3.x unless `@vee-validate/zod` supports v4.
   - **TypeScript:** stays 6.x, because vue-tsc doesn't support TS 7. Add `vue-tsc` as a dev dependency for `nuxt typecheck`.
4. Port the Sentry fixes from main into `sentry.client.config.ts` and `nuxt.config.ts`:
   - Set `release` to the plain `package.json` version (no `JSON.stringify` quoting), plus `environment`.
   - Set `enabled: !import.meta.dev`.
   - Read the sample rates from runtime config/env.
   - Remove the manual `browserTracingIntegration()`. The module already adds a router-aware one.
5. Dependency cleanup (verify each is unused first):
   - Drop `@nuxtjs/tailwindcss`, since Tailwind 4 runs through `@tailwindcss/vite`.
   - Drop `radix-vue` (shadcn-vue v2 uses reka-ui).
   - Drop `tailwindcss-animate` (`tw-animate-css` covers it).
6. In `nuxt.config.ts`:
   - Set `ssr: false`.
   - Add `public/_redirects` with `/* /200.html 200`, so deep links and email links work on Cloudflare Pages.
   - Remove the SSR-only `useRequestHeaders` forwarding from `app/plugins/api.ts`.

## Phase 1: Design system (stitch → tokens and primitives)

- **`app/assets/css/tailwind.css`:** remap the shadcn CSS variables to stitch tokens, so every existing `ui/*` component re-themes automatically.
  - **Dark:**

    | Token | Value |
    |---|---|
    | `--background` | `#0c0e12` |
    | `--card` | `#161a21` (surface-container) |
    | `--muted` / `--popover` | `#1b2029` / `#202631` |
    | `--primary` | `#7a26d9`; gradient to `#6200bc` |
    | `--primary-foreground` | `#e0c6ff` |
    | accent text | `#d8b9ff` |
    | `--foreground` | `#e0e5f5` (never pure white) |
    | `--border` | `#424854` at about 15% opacity ("ghost border") |
    | `--destructive` | `#ec7c8a` / `#7f2737` |
    | sidebar | `#111319` |

  - **Light:** derive a light-slate variant that uses the same violet primary.
  - **Radius:** `--radius: 0`, and set the `@theme` radius steps (`--radius-sm` … `--radius-xl`) to 0. Keep `rounded-full` for dots and avatars.
- **Fonts:** add `@nuxt/fonts` (self-hosted) for Space Grotesk (headlines and labels, uppercase), Inter (body) and a mono face for numbers. Keep the existing Bitcount/Primal faces for hero accents.
- **HUD utilities in `tailwind.css`:**
  - `.hud-panel`: tonal surface; variant with a 2px `primary` left power-rail
  - `.hud-chamfer`: `clip-path` corner cuts on the top-right and bottom-left
  - `.hud-glass`: surface at 70% opacity + `backdrop-blur-xl`
  - `.hud-scanlines`: faint repeating gradient overlay
  - `.hud-label`: small uppercase, tracked, Space Grotesk
- **Restyle shadcn primitives** in `app/components/ui/` (only `button/index.ts` variants, `card`, `input`, `badge`, `tabs`, `sidebar`):
  - **Button:** primary = 135° gradient; secondary = ghost border with a glow on hover; a `tertiary` variant renders `[ LABEL ]`.
  - **Card:** no border, tonal background.
  - **Input:** underline or L-shaped border.
  - **Badge:** "tactical chip".
- **New shared components** in `app/components/Hud/`:
  - `HudSectionLabel` ("■ ARCHIVE // …")
  - `HudPanel`
  - `HudStat` (mono value + label)
  - `HudChip`
  - `PagePlaceholder` (styled "in development" shell)
  - Restyle the existing `Default/Progress/DefaultProgressData*` as HUD bars instead of duplicating them.
- **Layout:** keep dev's left `NavigationSidebar` as the only navigation. Stitch's duplicated top nav is dropped.
  - The sidebar top shows the operator block (`NavigationSidebarUser*`: cmdrName + rank).
  - The sidebar bottom holds settings, language and theme.
  - `PageHeader.vue` becomes the stitch page header: section label, large uppercase title, and an optional right-side readout slot.
  - Restyle `layouts/centered.vue` (auth pages) to match.

## Phase 2: API and auth foundation

- **Types** in `app/@types/api/`: rewrite them to match the API serializers.
  - **`User`:** `id, email, nickname, cmdrName, isActivated, isTotpJustActive, hasTotp, linkedDiscord, squadronRank, isSquadronMember`, plus `isAdmin` and `isBanned` when fetched with `?full=true`.
  - **`Carrier`:** public (limited) and full variants. `services` is `{name, label, odyssey}[]`.
  - **Also:** `CarrierGrouped`, `CommanderGroup {squadronRank, users: {cmdrName, squadronRank}[]}`, `TokenResponse`, `RstApiError {error, code, name, state?}`.
  - **Enums:** `DockingAccess`, `CarrierCategory`, `SquadronRank`.
  - Replace `class Carrier` with an `emptyCarrier()` factory.
- **Auth store:** a new `app/stores/authStore.ts` replaces `sessionStore` + `userStore`.
  - It lives in memory only and holds `token`, `expiresAt`, `user`, and `status: "unknown" | "authenticated" | "anonymous"`.
  - Persist only a non-secret `mightHaveSession` hint in `persistentStore`. It avoids pointless refresh calls for anonymous visitors.
  - Never persist the access token.
- **`app/plugins/api.ts`:**
  - `$fetch.create({ baseURL, credentials: "include" })`.
  - Add `Bearer` when a token exists.
  - Do a **single-flight refresh** (one shared promise) when the token is missing or expires within about 30s.
  - On a 401, refresh once and retry once. If that fails, clear auth, call `callHook("auth:logout")` and reset the hint.
  - Change the loading flag in `volatileStore` to a counter.
- **`app/plugins/session.ts`** (client): at startup, if the hint is set, call `auth.refresh()` and then `users/@me?full=true`, and set `status`.
- **`app/composables/useAuth.ts`:** exposes `user`, `isLoggedIn`, `isAdmin`, `ready()`, `login`, `loginTotp`, `loginPasskey`, `logout`, `logoutAll`, `reauth`.
- **`app/composables/useApiError.ts`:**
  - Maps `code` to the i18n key `errors.<code>` (with a generic fallback) and shows a toast with vue-sonner.
  - Exposes typed checks for `A2003`, `A2002`, `A2014`, rate limits (`A9004`/`A2013`/`A9005`/`A9006`) and `A9003` (registration disabled).
- **Re-auth dialog** (`app/components/Form/FormReauthDialog.vue`):
  - Opens on `A2014` and asks for password (+ OTP), or Discord or a passkey.
  - Creates a fresh session, then retries the original action.
  - Wired via `useFreshAction(fn)`.
- **Middleware:**
  - `auth`: waits for `ready()`, then redirects to login with `?redirect=`.
  - `admin`: replaces `RestrictedSite.ts`.
  - `guest`: for the login page.
- **Repositories** (`app/repository/`): every call is listed in the appendix.
  - Remove the hardcoded `localhost` URLs.
  - Build redirect targets from `window.location.origin` + the localized route.
  - Add `moria.ts`.
- **Passkeys:** add `@simplewebauthn/browser` to convert WebAuthn options and responses.

## Phase 3: Auth and account pages

- **`/login`** (centered layout), with tabs:
  - **Login:** email + password.
    - `A2003` switches to an OTP step (backup codes are accepted).
    - `A2002` shows "not activated" with a resend button.
    - Buttons for **Discord** and **Passkey**, and a "forgot password" link.
    - After success, go to `?redirect` or the start page.
  - **Register:** nickname, cmdrName, email, password (zod matching the API policy, with a live checklist).
    - On success, show a "check your inbox" state.
    - `A9003` shows "registration closed".
- **`/forgot-password`:** `POST /users/password-reset/request {email}`. Always shows a neutral confirmation.
- **`/auth/callbacks/discord`:** on `success=true`, call `refresh` + `getMe`, then redirect to the target saved in `sessionStorage`. Otherwise show a toast and go back to login with the target kept.
- **Email-link pages:** `/activate/[id]`, `/reset-password/[id]`, `/changeMail/[id]`. The paths must match the API exactly.
  - Read the fragment, then immediately strip it with `history.replaceState`. Never persist the secret.
  - Call:
    - `POST /users/:id/activate {activation}`
    - `PUT /users/:id/password-reset {resetToken, password, otp?}` (show the OTP field when `totp=true`)
    - `POST /users/:id/change-email {emailChangeToken}`
  - An invalid or expired link shows "request a new one".
- **`/settings`** (auth), in sections:
  - **Profile:** nickname and cmdrName (`PATCH /users/:id`).
  - **Email:** `POST /users/change-email/request {newEmail, password, otp?}`.
  - **Password:** `PATCH /users/password {oldPassword, newPassword, otp?}`.
  - **Language:** `PATCH /users/locale`, kept in sync with the language switcher.
  - **Appearance:** light/dark/system.
  - **Security** (fresh-session actions via `useFreshAction`):
    - **TOTP:** setup shows an `otpauth` URL as a QR code (using the `qrcode` package). Verifying it shows the backup codes once. Disabling also needs a code.
    - **Passkeys:** list, add with a name, remove.
    - **Discord:** link redirects through `/users/link/discord/callback` back to settings with a `success` toast; unlink.
    - **Sessions:** "Log out everywhere" (`/auth/logout/all`).
- **`/profile`:** a read-only operator dossier: cmdrName, nickname, rank, squadron member, Discord, 2FA status.
- **`/link-device?token=`** (auth, low priority): approves a desktop-app login with `PUT /auth/quicklogin` or `/auth/passivelogin {token}`. dev's `app.vue` already detects the desktop app.

## Phase 4: Carrier hub

- **`/carrier`:**
  - Public: `GET /public/carrier/bycategory`, rendered as HUD panels per category (use the API order; drop the client-side sort).
  - When logged in, a "My carriers" section from `GET /carrier/` (admins see all).
  - Each card shows name, callsign (mono), category and docking chips, location, owner and the service count.
  - Thumbnails come from Moria when it is enabled. Otherwise show a stylized placeholder.
- **`/carrier/[id]`:**
  - Logged in: try `GET /carrier/:id?full=true`, and fall back to public on 403.
  - Panels: general details, services (Odyssey chip), fuel and cargo bars, and balances as mono readouts.
  - Owners and admins get edit mode (`PATCH /carrier/:id`, partial). Admin-only: reassigning the owner, with users from `GET /users/admin`.
- **`/carrier/new`** (admin):
  - Reuse dev's stepper components and `useCarrierIdForm`, fixed to the create DTO: `services` is a list of **names**, plus `ownerId`, `category`, `dockingAccess`, `allowNotorious`.
  - Options come from `/carrier/service`, `/carrier/category` and `/carrier/docking`.
- There is no delete endpoint, so there is no delete UI. The stitch panels jump log, trade ops and radar have no data, so they are omitted.

## Phase 5: Commanders

- **`/commanders`:** `GET /public/cmdrs/`, with the groups sorted client-side by rank order.
- Each group is a HUD section with its rank label (i18n), shown as stitch-style dossier cards: rank chip, uppercase cmdrName, and a per-rank insignia placeholder instead of portraits.

## Phase 6: Admin command center

- **`/admin`** (admin middleware; add a sidebar item that only admins see).
- **Operator directory:** `GET /users/admin/?full=true` with client-side search.
  - Rows show cmdrName, nickname, email, and chips for admin, banned, activated, 2FA and Discord.
  - Actions:
    - edit nickname, cmdrName and email
    - toggle admin
    - ban / unban
    - remove TOTP (`DELETE /users/:id/totp`)
    - create user (`POST /users/admin/`)
  - All of these are fresh-admin actions handled by `useFreshAction`.
- Stitch's sync status, permission overrides and logs panels have no API, so they are omitted.

## Phase 7: Home and placeholders

- **Home:** restyle `PageIndexHero` and the existing sections to the stitch hero, with real squadron copy and no stitch nonsense text. Add a live HUD stat block computed from the public endpoints (carrier count, commander count).
- **Gallery and Information:** `PagePlaceholder` shells, kept in the navigation.

## Phase 8: i18n and cleanup

- Put all strings in nuxt-i18n-micro JSON files: `locales/*.json` and `locales/pages/<page>/{en,de}.json`. Add `errors.<code>` messages and rank and category labels.
- Delete `FRONTEND_AUTH_CHANGE_HANDOFF.md` once its decisions are implemented, plus any dead components and stores left over.

## Backlog: API additions, not part of this work

- Gallery and information/article endpoints.
- Commander portraits and status.
- Setting `squadronRank` / `isSquadronMember`: `editUserBody` lacks these fields.
- Carrier delete.
- Admin audit-log endpoint.
- Paging for `GET /users/admin/`: it returns at most 50 users. `/admin` shows a hint when it reaches that limit.
- A session list (with device info) per user.

## Open, outside this plan

- **Frontend CI:** done: `.github/workflows/ci.yml` runs the format check, typecheck and build on pushes to `main`/`dev` and on pull requests (`pnpm format:check`, `pnpm typecheck` locally). This was the last open question of the removed `FRONTEND_AUTH_CHANGE_HANDOFF.md`.

## To confirm during implementation

- The Moria image URL scheme (`{moriaUrl}/{path}/{id}_{category}`?).
- That the production frontend and API domains are same-site, and that the API's `FRONTEND_URL` / `CORS_ALLOWED_ORIGINS` include the frontend origin.

## Critical files (on the dev-based branch)

- **Config:** `nuxt.config.ts`, `package.json`, `sentry.client.config.ts`, `public/_redirects`
- **Theme:** `app/assets/css/tailwind.css`, `app/components/ui/{button,card,input,badge,tabs,sidebar}/*`
- **Shared components:** `app/components/Hud/*` (new), `app/components/PageHeader.vue`, `app/layouts/{default,centered}.vue`
- **Data layer:** `app/plugins/{api,session}.ts`, `app/stores/authStore.ts` (new; replaces `sessionStore.ts` and `userStore.ts`), `app/composables/{useAuth,useApiError,useFreshAction}.ts` (new)
- **API access:** `app/repository/{auth,user,carrier,moria}.ts`, `app/@types/api/*`
- **Middleware:** `app/middleware/{auth,admin,guest}.ts`
- **Pages:** `app/pages/**`, including the new `admin`, `forgot-password`, `activate/[id]`, `reset-password/[id]`, `changeMail/[id]` and `link-device` pages
- **Strings:** `locales/**`

## Verification

- **Local API:**
  - API on its `dev` branch: `docker compose up db redis`, then `go run .`.
  - The user's `.env` needs `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` set to `http://localhost:3000`, `REFRESH_COOKIE_SAMESITE=lax` and `REGISTRATION_DISABLED=false`.
  - Frontend: `API_BASE_URL=http://localhost:8000/v1/`.
  - Emails: run a local SMTP catcher (Mailpit) and point `SMTP_*` at it. If the mailer can't talk to it, create users through the admin endpoint.
- **Per phase:**
  - `pnpm build`, `pnpm generate` and `nuxt typecheck` must be clean.
  - Click through in a browser (the `run` skill).
- **End-to-end checklist:**
  - register → activation link → login → reload keeps the session (refresh cookie) → logout / logout everywhere
  - TOTP setup → login with OTP → login with a backup code
  - passkey add and login
  - Discord login and link (needs Discord app credentials)
  - forgot password → reset (with and without TOTP)
  - email change
  - a fresh-session action triggers `A2014` → re-auth dialog → retry succeeds
  - carriers: public list, owner and admin detail, edit, create
  - commanders sorted by rank
  - admin: ban, unban, toggle admin, remove TOTP, create user
  - DE/EN switch with locale-prefixed routes, light/dark, mobile sidebar
  - deep link to `/en/activate/<id>#…` works from the static build

## Delivery

One PR per phase into `dev`: Phase 0 → 1 → 2 → 3, then 4–7 in any order, then 8. Phase 2 blocks everything that talks to the API.

## Appendix: endpoint map (API `dev`, prefix `/v1`)

**Public (no auth):**
- `GET /public/carrier/`, `/public/carrier/bycategory`, `/public/carrier/:id`
- `GET /public/cmdrs/`
- `GET /health`

**Auth:**
- `POST /auth/register`, `/auth/login`, `/auth/login/totp`, `/auth/login/fido2/{begin,end?state=}`
- `GET /auth/login/discord?redirect_to=`
- `POST /auth/refresh`, `/auth/logout`, `/auth/logout/all`
- `PUT /auth/quicklogin`, `PUT /auth/passivelogin`

**Users, session-bound:**
- `GET /users/@me?full=true`
- `PATCH /users/:id`, `PATCH /users/password`
- `POST /users/change-email/request`
- `PATCH /users/locale`
- `GET /users/link/fido2/all`

**Users, fresh session:**
- `POST /users/totp`, `/users/totp/verify {code}`, `/users/totp/disable {code}`
- `POST /users/link/discord`, `DELETE /users/link/discord`
- `POST /users/link/fido2/{begin,end}`, `DELETE /users/link/fido2/:name`

**Users, link-based (no session):**
- `POST /users/:id/activate`, `/users/activation/resend?state=`
- `POST /users/password-reset/request`, `PUT /users/:id/password-reset`
- `POST /users/:id/change-email`

**Admin:**
- `GET /users/admin/` (session-bound admin)
- `POST /users/admin/` (fresh admin)
- `DELETE /users/:id/totp` (fresh admin)

**Carrier (session-bound):**
- `GET /carrier/`, `/carrier/:id?full=true`
- `POST /carrier/` (admin)
- `PATCH` / `PUT /carrier/:id` (owner or admin)
- `GET /carrier/service`, `/carrier/category`, `/carrier/docking`

**Moria:** `GET /moria/info` (public)

**Not for the web app:** `/carrier/connector/*` (API tokens for in-game connectors).
