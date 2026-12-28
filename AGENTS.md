# Feedyarder Working Memory

This file is the assistant's persistent working memory for the project.
It records the current product decisions, architecture choices, and delivery style.
If the project direction changes, this file must be updated to reflect the new agreement before continuing substantial work.

## Product Intent

- Build an extremely simple single-user RSS reader web app.
- Prioritize readability, maintainability, and YAGNI over cleverness or premature optimization.
- The app is internal/personal-use, but login is still required.
- The system should handle roughly 10k feeds, 10M stored stories, and around 1k new stories per day.
- Stories are stored forever.
- Fever API is explicitly out of scope for v1.

## User-Facing Features Agreed For v1

- Web app only.
- Single-pane reader UI.
- Endless cursor-based pagination with a virtualized window of variable-height stories. Keep expanded media mounted while scrolling.
- Reader read/star actions update immediately and reconcile failed writes. Use a bounded similar-article cache and a searchable feed selector with bounded results.
- Show unread items and all items.
- Show starred items.
- Show unread/all items for a specific feed.
- Show unread/all items for a specific folder.
- Search items.
- Feed list page / feed management surface.
- Folder/group support.
- OPML import and export.
- Keyboard shortcuts.
- Inline story expansion with accordion-like behavior.

## Reader UI Behavior

- The UI should visually resemble a terminal/TUI application rather than a conventional dashboard.
- Use a single-column application shell with no sidebar.
- The application shell should use the full viewport width up to roughly 1280px, then remain centered at roughly 1280px on wider screens.
- The top bar should contain a square `FY` logo, linked primary routes, and sign-out when authenticated.
- The top bar should include a dedicated `feeds` route for feed creation and management.
- Do not show a session status block or session-loaded message in the application chrome.
- Collapsed story rows show feed name and story title.
- Story rows omit item IDs so titles have more room.
- Expanded story view shows as much extracted feed data as available.
- Expanded view should include full title, human-readable publication date when available, author when available, and actions for read/unread and star.
- YouTube players preserve a 16:9 aspect ratio and fit the available story width, with video height capped at 60% of the current viewport height. The container narrows with the player when the height cap applies and stays horizontally centered within the expanded story.
- Only one story may be expanded at a time.
- Marking a story as read should not remove it from the list; it should visually fade.
- Expanding a story should scroll it to the top of the viewport.
- Expanded-story scrolling should account for the row gap/border so the result looks intentional rather than flush.
- When navigating between stories, an open story should transfer its expanded state to the next or previous selected story.
- Reader keyboard shortcuts for v1:
  - `j` / `ArrowDown` moves to the next story
  - next page should auto-load when the last collapsed story row enters the viewport (not only when keyboard navigation reaches the loaded end)
  - `k` / `ArrowUp` moves to the previous story
  - `Enter` / `o` toggles expansion on the selected story
  - `m` toggles read/unread on the selected story
  - `s` toggles starred on the selected story
  - `/` focuses the search field
  - `u` switches to unread view
  - `a` switches to all-items view
- Sorting is by `published_at`.
- If `published_at` is missing, store `null`, notify via summary, and learn from real data before adding more logic.

## Auth and User Model

- Exactly one local user in practice.
- The app should support an initial bootstrap/setup flow so the user can create the local account.
- No multi-user design.
- No public registration after bootstrap.
- No OAuth.
- No password reset in v1 unless later requested.

## Feed and Folder Model

- A feed belongs to exactly one folder in v1.
- Feeds may optionally store HTTP Basic authentication credentials for protected feed URLs; the worker should use those credentials when fetching the feed, while API responses should expose only whether credentials are configured.
- Use a reasonable favicon extraction strategy in v1:
  - prefer feed-provided icon/image metadata when available
  - otherwise try common favicon paths and homepage icon links
  - do not build a fully general favicon crawler
- Duplicate feeds during OPML import are skipped silently.
- OPML export should preserve the current folder structure and include disabled feeds.
- Manual feed controls needed in admin for v1:
  - add folder
  - edit folder
  - delete folder
  - add feed
  - discover RSS, Atom, or JSON Feed links advertised by a webpage and select one to populate the add-feed form
  - edit feed
  - delete feed
  - assign folder
  - inspect last fetch status
  - inspect consecutive failures
  - import/export OPML

## Story and Metadata Model

- Stories are immutable after ingest.
- Single-user local state should live directly on `items` to reduce table count and joins.
- No cross-feed deduplication.
- Store as much metadata as can be extracted from RSS/Atom without fetching original article pages.
- Normalize common fields that are queried or rendered often.
- Store source-specific extension metadata in `jsonb`.
- Include support for YouTube/iTunes metadata via pragmatic extension storage, not giant custom schemas.
- Keep feed-provided HTML content, but sanitize it at render time.
- Do not fetch original web pages for content in v1.
- Store item state fields directly on `items`:
  - `is_read`
  - `read_at`
  - `is_starred`
  - `starred_at`

## Item Identity Rules

- Prefer feed-provided identifiers.
- If `guid` is broken or missing, fall back to a deterministic hash of:
  - `feed_id`
  - normalized link
  - title
  - published_at

## Search

- Use PostgreSQL full-text search in v1.
- No fuzzy matching in v1.
- Search scope should cover the core item content surface; exact field breakdown can be refined during implementation, but the expectation is standard item search rather than feed-management search only.

## Fetching Rules

- Use a separate worker process for fetching and ingest.
- Start with an hourly fetch interval per feed.
- Use adaptive scheduling:
  - increase interval when feeds are inactive
  - back off when errors repeat
  - continue retrying forever unless manually disabled
- Use conditional requests wherever possible:
  - `ETag`
  - `Last-Modified`
- Use generous but finite timeouts.
- Cap concurrency globally.
- HTML scraping fallback is out of scope for now.

## Error Handling and Notifications

- Fetching should be highly intolerant to errors from an observability standpoint.
- Telegram notifications go only to the project owner.
- Persist every fetch-cycle notification batch for observability, but keep Telegram notifications operator-actionable rather than noisy at large feed counts.
- Telegram should be sent only when a fetch cycle has errors or missing `published_at` items.
- Normal `success` and `not_modified` feed details should not be sent to Telegram.
- Telegram alerting should be stateful:
  - alert when a feed newly transitions into error
  - alert when a previously failing feed recovers through `success` or `not_modified`
  - alert for persistent failures only when consecutive failures hit thresholds such as 3, 10, or 25
  - treat parse errors and HTTP 401/403 responses as high-signal first-failure alerts
  - send a daily digest at most once every 24 hours with currently failing feeds, newly failing feeds, recovered feeds, top repeated errors, and missing `published_at` totals
- Failure details do not need aggressive deduplication or suppression in stored batch payloads.
- Primary alert categories the user cares about:
  - network errors
  - parsing errors
- Repeated identical failures do not need deduplication inside the summaries.
- Missing `published_at` should also be surfaced in summaries.
- Telegram summary formatting should be operator-friendly:
  - grouped by actionable category (for example `error/network`, `error/parse`, `error/other`)
  - include feed title when available, fallback to feed URL
  - cap actionable detail lines per cycle and include a `+N more actionable events omitted` tail when truncated

## API and Contract Strategy

- The frontend should use the public API only.
- REST only in v1.
- OpenAPI is required.
- OpenAPI is used to generate frontend types and validation artifacts.
- `zod` generation from the OpenAPI contract is desired.
- Runtime response validation in the web app should happen at the API boundary using shared contract schemas from `packages/contracts`.
- Contract schemas should be generated from `packages/contracts/openapi/feedyarder.openapi.yaml` via `npm run generate:api -w @feedyarder/contracts`, with `src/api.ts` kept as a stable facade over generated output.
- Fever API is explicitly deferred.

## Stack Decisions

- Frontend: React.
- Backend API: Express.
- Database: PostgreSQL.
- Deployment shape: several Docker containers is acceptable.
- Architecture shape:
  - one React frontend app
  - one Express API app
  - one worker app
  - one PostgreSQL database
  - one small shared database package for migrations/schema assets used by API and worker
- Prefer a monorepo unless future requirements justify splitting it.

## Engineering Style

- Readability over speed and wow-effect.
- Keep the architecture clean and aggressively YAGNI.
- Prefer boring, explicit code over abstraction-heavy designs.
- Avoid premature generalization for multi-user, distributed systems, or plugin-style extensibility.
- Prefer append-only history where it improves debugging and operational clarity.
- Avoid introducing infrastructure that is not required by the current scope.
- On the frontend, favor a terminal/TUI visual language:
  - text-first layout
  - restrained palette
  - dense information display
  - keyboard-friendly interaction
  - avoid glossy dashboard styling

## Testing Strategy

- Test as much as reasonably possible.
- Heavy unit tests around:
  - feed parsing and normalization
  - error categorization
  - scheduling/backoff behavior
  - dedupe key generation
  - pagination
  - search behavior
- Integration tests around:
  - database behavior
  - fetcher behavior
  - ingest flow
  - OPML import/export
  - auth/session flow
- Minimal UI tests, focused on important behavior rather than exhaustive coverage.
- Prefer recorded feed fixtures over live network tests.

## Current Architectural Direction

- Keep the system intentionally simple:
  - `apps/web`
  - `apps/api`
  - `apps/worker`
  - `packages/contracts`
  - `packages/db`
  - optional small shared package only if duplication appears beyond contracts/db concerns
- Database schema changes should use versioned migrations tracked in a `schema_migrations` table, with explicit `.up.sql` / `.down.sql` files and `up/down/status` commands.
- Use cursor/keyset pagination, not offset pagination, for story listing.
- Build the internal product API first; Fever compatibility may be added later as a compatibility layer if needed.
- Maintain separate management pages rather than overloading the reader UI:
  - `/feeds` owns feed creation, feed health, pause/retry controls, and feed editing.
  - `/admin` owns folder management, OPML import/export, and recent fetch history.
- The feeds page should list each feed's story count and read percentage.
- List feeds by creation time, newest first, and place newly added feeds at the top immediately.
- Feed rows wrap to the available width, with title and status above folder and reading stats; actions stay visible and may share the stats line when space allows.
- Show failure details on failing feed rows and keep the feed URL in the inline editor, with the URL as the title fallback for untitled feeds.
- The inline feed editor must fit the screen width.
- Each feed row includes a `stories` action that opens unread stories for that feed; folder names link to unread stories for that folder.
- Reader URLs support `feedId` and `folderId` filters, with the filter controls following the URL.
- Feed editing should expand directly below the selected feed row rather than appearing above the list.

## Similar Articles (Implemented Baseline)

- Add a post-v1 "Similar articles" feature based on article topic/content rather than feed membership or exact word overlap alone.
- Use hybrid retrieval:
  - local multilingual semantic embeddings for topic-level candidates
  - PostgreSQL full-text retrieval using adjacent source terms and compound terms as phrases, with single-term matching when the source has just one term
  - deterministic reranking, confidence filtering, near-duplicate suppression, and feed diversity
- Treat similarity artifacts as versioned derived data outside immutable `items`.
- Generate embeddings asynchronously in a dedicated similarity process from the existing worker app so similarity work cannot delay feed fetching or ingest.
- Keep article text local during embedding generation.
- Return no suggestions when confidence is low; do not fill the list with weak matches.
- Score lexical candidates using all source terms. If the one-second PostgreSQL lexical query budget expires, log the cancellation and return strong semantic matches.
- If lexical retrieval runs out of POSIX shared memory, log the failure and return strong semantic matches.
- A similarity count represents the bounded qualified result set, not an exact count across the full corpus.
- Similar article rows should use color to distinguish read and unread states without visible status labels.
- Detailed architecture is tracked in `docs/similar-articles-architecture.md`.
- Implementation stories and delivery order are tracked in `docs/similar-articles-stories.md`.
- The database migration, isolated similarity worker, backfill/status commands,
  hybrid API endpoint, generated contract, and reader interaction are implemented.
- Real-corpus relevance calibration, scale measurement, and production rollout
  remain explicit gates before the ranking thresholds are considered final.

## Content formatting and attachments

- Preserve display whitespace separately from search and similarity normalization.
- Store selected content in the existing content_html column and its text/html type in raw_extension_data. Prefer full content over summaries and respect Atom content types.
- Expose safe RSS, Media RSS, and Atom attachments as a list while retaining the existing media response for YouTube and podcast compatibility.
- Render plain text with preserved whitespace and sanitized HTML with semantic formatting. Keep media loading in the browser.
- Existing stories remain immutable during ordinary fetching; any repair must target existing identities and preserve user state.

## Working Rule

- If the user changes a requirement, revises a decision, or explicitly accepts a new tradeoff, update this file before proceeding with substantial implementation that depends on that change.

## Delivery Status

- v1 is accepted by the user.
- Remaining non-blocking items are explicitly deferred to v2.

## V2 Backlog (Deferred)

- Fever API compatibility layer for Reeder clients.
- Worker fetch timeout split (separate connect timeout behavior in addition to total timeout).
- Favicon extraction improvements (homepage icon discovery via `<link rel="icon">` in addition to feed metadata and `/favicon.ico` fallback).
- Scale validation work (load/performance testing for ~10k feeds and ~10M items).
