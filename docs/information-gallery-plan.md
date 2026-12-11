# Plan: Information Database, Gallery, Editor role and rank editing

## Status

Keep this section current: one line per work package, so work can resume on another machine.

- Branches: API `feature/information-gallery` (from `dev` at ee39ecd), Web-Frontend `feature/information-gallery` (from `feature/frontend-rework` at 7a94735).
- WP 1 API roles: done (API f2050af)
- WP 2 Frontend admin page: done (rank select in the edit dialog, editor toggle in the row menu; tested on the local stack)
- WP 3 API media: done (API ec461ac; `UPLOAD_DIR` must be set, see `.env.example`)
- WP 4 API information: done (API e09db6c; 50 curl checks against the local stack pass; the check script is not in the repo)
- WP 5 Frontend foundations: done
- WP 6 Frontend list: done (d5998c8)
- WP 7 Frontend reader: done (d829e69; rich text is rendered from the TipTap JSON without an editor, so it also renders on the server)
- WP 8 Frontend editor: done (e8c99e4; drag and drop, ⋯ menu, autosave, 409 handling, image upload, settings and admin delete tested in Chromium on the local stack). The API answers 409 without the current block, so "Load theirs" and "Keep mine" reload the document first.
- WP 9 API gallery: done (API 7466b2d; plus 5ffc197, which fixes new users being counted as squadron members)
- WP 10 Frontend gallery: done (3fb24cd, eaaecb4, 840ab0e). Album and carrier are picked once per upload batch, not per file. The home tile shows "48+" because the API has no total image count.
- WP 11 Journal sync (optional): open. It needs a real `SquadronStartup` journal line to map the in-game rank numbers.
- WP 12 Wrap-up: in progress. The design refresh (`feature/design-refresh`, Ruehrstaat Yellow) is merged (01c0603, f99833f); the copy pass without em dashes is merged (36c372c, 711e3b8). Both branches are pushed. Note for local work: `nuxt typecheck` and `nuxt build` rewrite `.nuxt/` and break a running `nuxt dev`, so run them in a copy of the tree or restart the dev server afterwards.
- Import (2026-12-11, `feature/info-import` in API and Web-Frontend): `/information/import` (staff) reads JSON or Markdown files, or pasted text, plus their screenshots, shows each document with its findings and a preview, and imports them with `POST info/import` in one transaction. The client picks the new documents' IDs, so `[[Title]]` links between documents of one import resolve; images are uploaded into the image blocks afterwards. The format and the Markdown conversion live in `app/utils/infoImport.ts`, the instructions for an AI in `app/utils/infoImportPrompt.ts`. Admins have no hourly upload limit (it was 60 for everyone); for everyone else `GET media/quota` reports what is left, and the import page and the gallery upload dialog refuse a batch that needs more before it starts.
- Polish after the machine change (2026-12-06): done. The page grid is back on the body (2.5% light, 1.8% dark). Light mode is the cool "Hangar" theme with a graphite sidebar rail; the logos are drawn with `ThemeTintedImage`, so each theme sets their colour. Carrier images show sensor rings centred on the category glyph (`CarrierGlyph`), with or without a picture. The carrier list keeps the category order on every load (the API grouped through a Go map), and "Your carriers" is a compact quick-access row (`CarrierQuickLink`). `GET /moria/info` is public, so visitors see carrier images; for local tests any static server on :8001 serving `carrier/<id>_<thumbnail|banner>` will do.

## Context

`/information` and `/gallery` are still placeholders (`PagePlaceholder`, and the home tiles say "pending").

**Information Database.** A knowledge base for the squadron.

- Documents are edited with TipTap and have a category and a visibility.
- Each document is a drag-and-drop tree of chapters, text and images. The model is your project-managment repo (`internal/project-managment`).
- Links between documents are typed as `[Title` with autocomplete and stored by ID, so renaming a document never breaks a link.

**Gallery.** Members upload screenshots. They can be grouped in albums and linked to a carrier, and staff moderate them.

**Your answers:**

- Chapters: a block tree, as in project-managment.
- Writing: admins, plus a new **Editor** role.
- Visibility, set per document: public, members only, or admins and editors only.
- Uploads: stored by the API.
- Gallery: member screenshots.

**Rank editing (side agent's finding, confirmed).** Nothing in the API sets squadron rank. `editUserBody` has no field for it, and membership is derived from the rank (`User.BeforeSave`,
`db/entities/user.go:65`).

- So nobody could read members-only documents or upload to the gallery.
- Admins therefore get rank editing first.
- Syncing from the game journal is possible but can be faked: a user could send a made-up event with their own API token. So it comes later, as an optional package (WP 11), and admins confirm any
  promotion.

## Roles and access

"Staff" means admin or editor.

| Action                                                  | Visitor | Logged in | Member (has a rank) | Editor | Admin |
| ------------------------------------------------------- | ------- | --------- | ------------------- | ------ | ----- |
| Read public documents and the gallery                   | yes     | yes       | yes                 | yes    | yes   |
| Read members-only documents                             |         |           | yes                 | yes    | yes   |
| Read staff-only documents                               |         |           |                     | yes    | yes   |
| Create and edit documents and blocks, change visibility |         |           |                     | yes    | yes   |
| Delete a document (fresh session, A2014)                |         |           |                     |        | yes   |
| Upload to the gallery; edit or delete own images        |         |           | yes                 | yes    | yes   |
| Hide or delete any image; manage albums                 |         |           |                     | yes    | yes   |
| Set rank or the editor role (fresh session)             |         |           |                     |        | yes   |

- I chose to leave deleting documents to admins only; editors can still delete blocks.
- Albums are managed by staff, and members pick one when uploading.

## Categories (research)

These are based on the activities Frontier and the community wikis use, plus squadron-internal topics. They're a fixed list, like `CarrierCategory`, with translated labels and an icon each.

| Key              | EN                       | DE                      | Icon         |
| ---------------- | ------------------------ | ----------------------- | ------------ |
| getting-started  | Getting started          | Erste Schritte          | Compass      |
| squadron         | Squadron & rules         | Staffel & Regeln        | Shield       |
| fleet-carriers   | Fleet carriers           | Flottenträger           | Ship         |
| ships-outfitting | Ships & outfitting       | Schiffe & Ausrüstung    | Wrench       |
| engineering      | Engineering              | Ingenieure              | FlaskConical |
| trading          | Trading & hauling        | Handel & Transport      | Coins        |
| mining           | Mining                   | Bergbau                 | Pickaxe      |
| exploration      | Exploration & exobiology | Erkundung & Exobiologie | Telescope    |
| combat           | Combat & AX              | Kampf & AX              | Crosshair    |
| powerplay-bgs    | Powerplay & BGS          | Powerplay & BGS         | Flag         |
| on-foot          | On foot (Odyssey)        | Zu Fuß (Odyssey)        | Footprints   |
| tools            | Tools & resources        | Tools & Ressourcen      | Link         |
| other            | Other                    | Sonstiges               | FileText     |

## Data model (API, GORM AutoMigrate, all IDs are UUIDs)

New entities don't embed `gorm.Model`, so they don't get soft deletes: a deleted row is gone.

- **User:** add `IsEditor bool`. Setting `SquadronRank` sets membership through the existing hook.
- **InfoDocument:**
  - `Title` (≤120), `Summary` (≤300), `Category`, `Visibility` (`public`|`members`|`staff`)
  - `CreatedByID`, `UpdatedByID`, timestamps
- **InfoBlock:**
  - `DocumentID`, `ParentID *uuid`, `Type` (`chapter`|`text`|`image`), `Position` (0..n-1 among siblings)
  - `Heading` (chapter, ≤120), `Content jsonb` (text, TipTap JSON, ≤256 KiB), `PlainText` (for search)
  - `MediaID *uuid` and `Caption` (image), `Version int` (optimistic locking)
- **InfoLink:** `FromBlockID`, `FromDocumentID`, `ToDocumentID`. Rewritten whenever a text block is saved, and used for backlinks.
- **MediaAsset:**
  - `Purpose` (`info`|`gallery`), `ContentType`, `OriginalName`, `SizeBytes`, `Width`, `Height`
  - `CreatedByID`, timestamps
- **GalleryAlbum:** `Title`, `Description`, `CoverImageID *uuid`.
- **GalleryImage:**
  - `MediaID`, `Title` (optional), `Description` (≤1000), `AlbumID *uuid`, `CarrierID *uuid`
  - `UploadedByID`, `Hidden bool`, timestamps

**Tree rules** (the API enforces them; the frontend mirrors them for instant feedback, like `useHierarchy.ts`):

- Any block may sit at the root.
- Only chapters have children.
- Chapters nest at most 3 deep, giving 1, 1.1 and 1.1.1. A nested chapter is shown as a section.
- Numbers are computed on the client from the tree, never stored.
- Moving a block to a position inside itself is rejected.

## API endpoints (`/v1`)

**Shared handlers.** Each takes a `viewer *User`, which is nil on the `public/` routes, so the visitor and logged-in routes share code. This follows the existing `public/carrier` vs `carrier` split.

**Users:** `editUserBody` gains `squadronRank` and `isEditor`.

- Admin only, and they need a fresh admin session like `isAdmin` (`api/users/edit.go:54-59`).
- The serializer adds `isEditor` next to `isAdmin`.

**Information:**

- `GET public/info/documents`, `GET info/documents`
  - Filters: `?category=&q=&limit=`. The list is filtered by what the viewer may see.
  - `q` is a case-insensitive search over title, summary and block text.
- `GET public/info/documents/:id`, `GET info/documents/:id` return the whole document:
  - its metadata and its blocks
  - `media` (signed URLs)
  - `links`: id to title, or `null` when deleted or hidden from the viewer. The title of a hidden document is never revealed.
  - `backlinks`
- Staff:
  - `POST info/documents` and `PATCH info/documents/:id` (metadata)
  - `POST …/blocks` with `{type, parentId, index}`
  - `PATCH …/blocks/:blockId` with `{heading|content|caption, version}`; a stale version gets **409** with the current block
  - `POST …/blocks/:blockId/move` with `{parentId, index}`
  - `DELETE …/blocks/:blockId`, which also deletes the subtree and its images
  - `PUT …/blocks/:blockId/image` (multipart; replaces the old image)
  - Structural changes lock the document row (`FOR UPDATE`), rewrite the sibling positions in one transaction, and return the new tree.
- Admin: `DELETE info/documents/:id`, after the fresh-session check (`auth.RequireFreshAdminSession`).
- **TipTap content check:**
  - Only listed node and mark types are accepted: paragraph, text, hardBreak, the list types, blockquote, codeBlock, horizontalRule, the table types, `docLink`; bold, italic, strike, underline, code,
    link.
  - `link` must be http, https or mailto.
  - Anything else is **refused with an error code, never silently stripped**.
  - The same pass extracts the plain text and the link targets.

**Gallery:**

- `GET public/gallery/images` and `GET gallery/images`
  - Filters: `?album=&carrier=&cursor=`, cursor pagination, 48 per page.
  - Hidden images appear only for staff and the uploader.
- `GET public/gallery/albums`
- `POST gallery/images` (multipart: file plus fields; members and staff)
- `PATCH gallery/images/:id`: the owner or staff; only staff can set `hidden`.
- `DELETE gallery/images/:id`
- Staff: `POST`, `PATCH` and `DELETE gallery/albums`

**Media:** `GET media/:id/{thumb|display|original}`

- Uploads accept PNG, JPEG or WebP.
  - The type is checked from the content (`http.DetectContentType`, then `image.DecodeConfig`).
  - Up to `UPLOAD_MAX_BYTES` (default 32 MiB) and 64 megapixels.
- The API stores the original plus `display.jpg` (≤2560 px) and `thumb.jpg` (≤640 px).
  - They're made with `golang.org/x/image/draw`, and at most 2 uploads are processed at once.
  - They're kept under `UPLOAD_DIR/<id>/`.
  - Files are written before the database commit and removed if the commit fails.
- Images that aren't public are served only with an HMAC-signed `?exp=&sig=`.
  - The key is derived from `JWT_IDENTITY_SECRET`, so no new secret is needed.
  - Expiry is rounded to the hour, so browsers can cache the images.
  - Public images (from public documents and unhidden gallery items) need no signature.
  - Responses carry `nosniff` and a cache header.
- New error packages: `Info`, `Gallery` and `Media`, with code ranges no existing package uses. Their messages go into the frontend's API-error locales.
- `.env.example` gets `UPLOAD_DIR` and `UPLOAD_MAX_BYTES`, and `docker-compose.yml` gets an `uploads` volume. You manage `.env`.
- Uploads are rate-limited per user (60 per hour), reusing the auth rate-limit helper.

## Frontend

**Dependencies:**

- `@tiptap/vue-3`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/suggestion`, `@tiptap/extension-table`, `@tiptap/extensions` (Placeholder): v3, the same line as the reference.
- `@atlaskit/pragmatic-drag-and-drop`.

**Admin page** (`app/pages/admin/index.vue`, `AdminUserForm.vue`, `AdminUserRow.vue`):

- A rank select (the 5 ranks plus "none") and an Editor switch, both admin-only, through `useFreshAction`.
- The row shows an Editor badge.

**Auth:**

- `useAuth` adds `isEditor`, `isStaff` and `isMember`.
- A new `app/middleware/staff.ts`, modelled on `admin.ts`.

**`/information`** (list):

- Category tiles with document counts.
- Search, a category filter, and visibility badges ("Members", "Staff").
- A "New document" dialog for staff: title, category, visibility, summary.

**`/information/[id]`** (reader):

- Header: category, visibility, and "last edited by CMDR … on …".
- A sticky table of contents built from the chapters, which highlights the chapter you're reading.
- Numbered chapter headings, read-only rich text, and images (thumb, opening to display size).
- Link chips show the target's **current** title. Links to a document that's deleted or not visible to you appear as "unavailable".
- A "Linked from" section, and an Edit button for staff.

**`/information/[id]/edit`** (staff), ported from project-managment and restyled with the HUD components:

- **Left: the structure tree.** Ported pieces:
  - `useTreeDnd.ts`, `EditorTree.vue` (one drag monitor for the whole tree), `EditorTreeNode.vue`, `DropGap.vue`, `PaletteItem.vue`.
  - The palette has Chapter, Text and Image.
  - Drop targets:
    - a gap between rows inserts there
    - dropping on a chapter row nests the block inside it
    - dropping on a text or image row puts it right after that row
    - a large zone at the end appends
  - Invalid targets are disabled while you drag, and chapters collapse.
  - Each row also has a ⋯ menu (move up or down, indent, outdent, delete), because drag and drop alone isn't usable by keyboard.
  - Moves show immediately; the new tree from the API replaces them, and an error reverts with a toast.
- **Right: the document as editable blocks, in reading order.**
  - Chapter headings are inputs.
  - Text blocks are TipTap editors with a HUD toolbar: B, I, S, U, code, lists, quote, link, table.
  - Image blocks have a drop or pick zone, plus a caption.
  - Clicking a tree row scrolls to its block.
- **Saving:**
  - Changes save automatically, debounced by 800 ms, per block.
  - The header shows the state: Saved, Saving…, Unsaved or Conflict.
  - Leaving the page with unsaved changes asks first.
  - **On a 409** the block shows a warning with "Keep mine (overwrite)" or "Load theirs". Nothing is lost silently.
- **Document settings dialog:** title, summary, category, visibility. Delete is admin-only, re-authenticates, and shows how many documents link here.
- **Links** (new `app/components/Information/editor/docLink.ts`, based on the reference's `reference.ts`):
  - Typing `[` opens an autocomplete fed by the document list.
  - Choosing a document inserts an inline node `{type:'docLink', attrs:{id}}`.
  - Its node view takes the title from the loaded `links` map, so a rename updates every link.
  - The reader opens the target; in the editor the chip stays inert.

**`/gallery`:**

- An album filter, then a grid of thumbnails with "load more".
- A lightbox built on the existing Dialog:
  - ←/→ keys, the display-size image and "Open original"
  - title, description, CMDR, date, and the linked carrier
- Members see an upload dialog for one or more files, with album, carrier and an optional title per file, uploading one after another with status.
- Owners and staff can edit or delete; staff can hide, and manage albums.

**Home page and carrier page:**

- Remove `pending` from both home tiles (`PageIndexSectionGeneralInformation.vue:26-27`) and show the counts.
- The carrier detail page gets a screenshot strip (`gallery/images?carrier=`).

**Locales:**

- Categories go in the global locales (`info-category.*`).
- The pages get `locales/pages/{information,information-id,information-id-edit,gallery}/{en,de}.json`.

## Work packages, in order

Each item is one signed commit, or a few. Nothing is pushed until you say so.

Branches:

- API: `feature/information-gallery` from `dev`.
- Web-Frontend: `feature/information-gallery` from `feature/frontend-rework`, because that branch isn't merged into `dev` yet.

Progress goes into `docs/information-gallery-plan.md`, so a fresh agent can pick up where I stop.

1. **API, roles:**
   - `IsEditor`, plus `squadronRank` and `isEditor` in the admin edit, with rank validation.
   - `auth.RequireSessionBoundStaff` and a `canRead(viewer, visibility)` helper.
   - Unit tests.
2. **Frontend, admin page:** rank select, Editor switch, types, `useAuth` additions, `staff` middleware.
3. **API, media:** storage, checks, image sizes, signed URLs, the serving route. Tests: wrong type, too big, too many pixels, signature expired or tampered.
4. **API, information:**
   - entities, document CRUD, block create, update, move and delete, image blocks
   - TipTap content check, links and backlinks, search
   - Tests: tree rules, rejecting a move into a block's own subtree, position rewrite, content check, the permission matrix, 409
5. **Frontend, foundations:** dependencies, `information.ts` and `gallery.ts` repositories and types, category data, locales.
6. **Frontend:** the `/information` list.
7. **Frontend:** the RichText component, the `docLink` extension, and the reader page.
8. **Frontend:** the editor page (tree, blocks, autosave and conflicts, images, settings, delete).
9. **API, gallery:** albums, images, moderation, cursor pagination; tests.
10. **Frontend:** the gallery page, the carrier strip, and the home tiles.
11. **Optional, journal sync of rank:**
    - Endpoint `PUT users/connector/squadron`, authenticated with an API token like the carrier connector.
    - It takes the journal events `SquadronStartup`, `JoinedSquadron`, `LeftSquadron`, `KickedFromSquadron`, `SquadronPromotion` and `SquadronDemotion`, and only those whose `SquadronID` matches a new
      `SQUADRON_ID` setting.
    - Leaving, a kick or a demotion applies automatically. Joining or a promotion becomes a "pending rank" that an admin confirms on the admin page, because the events can be faked.
    - The EDMC plugin needs updating too. It lives in its own repo and still posts to the old `/api/v1/carrier*` URLs.
    - Mapping the in-game rank number to Rührer…Brei must be checked against a real `SquadronStartup` line from your journal.
12. **Wrap-up:** docs (README, plan status), CI green, and a full local test (below).

## Critical files

- **API:**
  - `db/entities/user.go`, plus new `db/entities/{info,gallery,media}.go`
  - `db/db.go` (AutoMigrate list)
  - `api/index.go`, `api/users/{dto,edit}.go`, new `api/info/`, `api/gallery/`, `api/media/`
  - `auth/authorization.go`
  - new `services/media/`
  - `serialize/` (new serializers)
  - `.env.example`, `docker-compose.yml`
- **Frontend:**
  - `app/pages/{information,gallery}/…`, `app/pages/admin/index.vue`
  - `app/components/{Information,Gallery,Admin}/…`
  - `app/composables/useAuth.ts`, `app/middleware/staff.ts`
  - `app/repository/{information,gallery}.ts`, `app/@types/api/*.ts`
  - `app/utils/navigationMenu.ts`
  - locales, `package.json`

## Code reused

- **API:**
  - `auth.RequireSessionBoundAuth` and `RequireFreshAdminSession`
  - `errors.NewPackage` and `errors.New`, `dtoerr.InvalidDTO`
  - the `serialize.JSON` serializers
  - the `CarrierCategory` enum pattern (`api/carrier/category.go`)
  - the auth rate-limit helpers (`auth/authentication.go:735`)
  - `cache.NewLock` where needed
- **Frontend:**
  - `useFreshAction().run` (re-auth on A2014), `apiError.ts`
  - HUD components (HudPanel, HudSectionLabel, HudAlert, HudStat), shadcn Dialog, Select, Switch, Badge, Sonner toasts
  - the repository pattern (`app/repository/carrier.ts`)
  - `compareSquadronRank`
  - the `admin.ts` middleware as the template for `staff.ts`
- **project-managment:** `useTreeDnd.ts`, `DropGap.vue`, `EditorTreeNode.vue`, `PaletteItem.vue`, `editor/reference.ts`, `ReferenceNodeView.vue`, `RichTextEditor.vue`, `useHierarchy.ts`.

## How I'll test it

Everything runs on the local stack only, never a live instance.

- **API:** `go fmt`, `go vet`, `go test ./...`, `go build ./...`, with the unit tests listed under each package.
- **Local stack:** the scratchpad API binary with the test environment plus `pnpm dev`. Accounts for each role: admin, editor, member (rank set through the new admin field), logged-in non-member, and
  visitor.
- **Click-through on the visible screen** (WebKit MiniBrowser), in both languages:
  1. Admin gives a rank and the Editor role.
  2. The editor creates a document from the palette with chapters, nested chapters, text, an image and a table.
  3. Reorder and nest with the ⋯ menu, check the numbers update, and check that invalid drops are refused.
  4. Link with `[`. Rename the target and check the link text changes; check backlinks.
  5. Each visibility level checked with each role, including a direct URL and the image URLs, which must fail without a signature.
  6. Two tabs editing the same block show the 409 warning.
  7. Admin deletes a document with re-authentication.
  8. Gallery: upload, lightbox, hide, delete, the carrier strip.
- **Drag and drop:** WebDriver can't produce native drag events, so I test those with drag events sent from page scripts. Please also try dragging once by hand.
- **Frontend checks:** `pnpm format:check`, `pnpm typecheck`, `pnpm build`, and CI.

## Not in scope

Version history, live co-editing and locks, S3 storage, moving the Moria images, and comments.
