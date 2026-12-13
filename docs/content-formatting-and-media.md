# Feed content and attachments

The XML parser retained internal newlines, and ingestion stored descriptions in both `summary_text` and `content_html`. The parser's `trimValues: true` and `normalizeText(...).trim()` removed edge whitespace. Ordinary ingest used no HTML-to-text conversion. SQL inserts and API mapping passed these strings through unchanged. `StoryBody` treated every nonempty `contentHtml` as HTML, where the browser collapsed text whitespace. The existing `story-body-text` CSS already used `pre-wrap`, but only the summary fallback reached it.

RSS selected `content:encoded` before `description`. Atom selected `content` before `summary`, while discarding the content type and losing nested XHTML. Ingestion saved RSS enclosures and namespace extensions in `raw_extension_data`. It discarded Atom enclosure links. API media mapping supported YouTube and one audio enclosure; image/video enclosures and multiple attachments had no renderer. DOMPurify retained safe semantic HTML, although its legacy entity decoder could turn encoded literal tags into markup.

## Changes

Selected display content remains in `content_html`; `summary_text` retains the summary. `raw_extension_data["fy:contentType"]` records `text` or `html`. This reuses the existing JSON column. The parser preserves content whitespace, decodes the XML entity layer once, and keeps CDATA entities intact. Atom text stays literal, HTML stays HTML, and XHTML keeps mixed text/element order. External Atom content falls back to the summary without fetching the external resource. RSS descriptions lack a reliable type attribute, so markup syntax determines their display type. Literal tag examples in an untyped RSS description remain ambiguous.

The optional API fields `contentType` and `attachments` extend the generated OpenAPI contract. Each attachment exposes URL, MIME type, byte length, title and kind. The existing `media` response continues to serve YouTube and podcast players. Missing MIME types use the URL path extension, followed by a generic link. RSS enclosures, Atom enclosure links and Media RSS content/groups/thumbnails contribute attachments. Other extension metadata remains available in stored JSON.

Plain text uses React text nodes with `pre-wrap` and `overflow-wrap: anywhere`; HTTP(S) URLs become links. Typed HTML goes straight to DOMPurify without another entity decoding pass. Untyped legacy HTML keeps the previous decoding compatibility. Sanitized media has controls, lazy images and `preload="none"`. Autoplay is removed. Resources allow HTTP(S), and links also allow mailto/tel. Relative HTML media URLs resolve against the article URL. Duplicate attachment URLs merge during API mapping and are suppressed against sanitized embedded media, including native source elements and podcast artwork. Native attachment players have an adjacent fallback link. Responsive CSS bounds images and players.

No database migration or additional server fetch/proxy was added. Identity hashing, ingestion conflict handling, search SQL/indexes and similarity normalization stay in place. Display whitespace is independent of the existing normalized similarity text. Full-text search continues to index the existing columns.

## Existing articles

Stored internal whitespace benefits automatically after the reader is rebuilt. Existing RSS enclosure and Media RSS JSON becomes visible through the API, including enclosure arrays. Old rows have no type marker, so the reader infers text versus HTML for them. Existing stored HTML continues through sanitization.

Leading/trailing whitespace removed during old imports cannot be recovered from those rows. Atom enclosure links previously discarded, or XHTML previously reduced to text, require the source feed or a preserved feed snapshot. Ordinary fetching still uses `on conflict (feed_id, dedupe_key) do nothing`; refetching alone leaves existing stories intact. Source feeds often omit older entries.

A repair should be a separate, explicit operation. Proposed workflow:

1. Parse a saved feed snapshot or refetch the configured feed using its existing credentials. Stage candidates with feed ID, dedupe key, existing item ID, old content hashes and proposed display/media values. Produce a dry-run diff and report unmatched items.
2. Match only existing identities within the same feed. Check that exactly one row matches, retain the original content snapshot, and guard each update with the staged old hash. Update only reviewed content fields and relevant extension keys in a transaction. Preserve item ID, GUID, dedupe key, publication date and all user state.
3. Let PostgreSQL update its search index. For changed textual content, regenerate that item's derived similarity artifacts through the existing similarity job flow. Validate counts, content and user state before committing a batch.

This repair command has not been implemented or run. The reader and ingest fixes require no historical rewrite.

## Files

| Files | Purpose |
| --- | --- |
| `AGENTS.md` | Record the agreed content and attachment decisions. |
| `apps/worker/src/fetch/normalize.ts` | Preserve display text, respect Atom content types and persist enclosure links. |
| `apps/worker/src/fetch/content.test.ts`, `fixtures/content.rss.xml`, `fixtures/content.atom.xml` | Exercise text, full HTML, Atom XHTML, identity stability and similarity normalization. |
| `apps/api/src/item-management/attachments.ts`, `attachments.test.ts` | Map and deduplicate safe attachments from existing JSON. |
| `apps/api/src/item-management/repository.ts` | Add content type and attachments to all item responses while retaining legacy media. |
| `apps/api/src/app.integration.test.ts` | Check text and attachments through PostgreSQL and search with read/star state. |
| `packages/contracts/openapi/feedyarder.openapi.yaml`, `src/api.generated.ts` | Declare and generate the API additions. |
| `apps/web/src/story-body.tsx`, `story-body.test.tsx` | Render typed content, link plain URLs and suppress duplicate attachments. |
| `apps/web/src/sanitize-feed-html.ts` | Sanitize typed HTML once, restrict resource schemes and control embedded media loading. |
| `apps/web/src/story-expanded-card.tsx`, `styles.css` | Wire content/media into the reader and constrain layout. |
| `docs/content-formatting-and-media.md` | Record findings, compatibility and repair guidance. |

## Validation and limits

API unit tests: 40 passed. Web tests: 27 passed. Worker tests excluding the pre-existing untracked backfill directory: 39 passed. PostgreSQL integration: 15 API tests and 7 worker tests passed, including search and similarity coverage. API and web TypeScript checks and the web production build passed. Contract generation produced an identical working-file hash on a second run.

The full worker unit suite fails in pre-existing untracked backfill files because they import missing exports. Worker type checking also reports those files and the missing `@huggingface/transformers` dependency. Lint cannot load the missing `typescript-eslint` package. Generated contracts were regenerated; the repository's `generate:api:check` compares with HEAD and reports the intentional uncommitted contract changes. Repeated generation can be checked by comparing the working file hash.

Browser playback and the Telegram archive were not tested live. Playback depends on codecs and browser access/authentication; an HTTPS deployment can block HTTP LAN media as mixed content. The client does not proxy around these restrictions. Attachments with different URLs for identical bytes cannot be deduplicated without further source information. Unusual Media RSS nesting outside the supported content/group/thumbnail structure remains in raw JSON.
