# The Questions — isolated editorial preview

The calibration and subsequent article candidates are original draft copy. They are NOT approved for publication; no private research registers, community posts or raw transcripts are present here. Claim-to-source mapping and review notes remain in the private research repository.

Run from repository root:
1. node --test tests/questions-preview.test.mjs
2. node scripts/build-public-site.mjs
3. node scripts/build-questions-preview.mjs
4. python3 -m http.server 8767 --bind 127.0.0.1 --directory staging/questions-preview-output

Open http://127.0.0.1:8767/questions/ . This separate preview is not site-dist and must not be deployed. It contains noindex/nofollow on candidate pages, no new production route or sitemap entry, and leaves production assets/navigation/lessons unchanged. Never commit the generated output.

The catalogue is a single typed source of truth for candidate route metadata, search aliases, answers, section-level source links, evidence notes and related routes. No external runtime service. The static HTML has ordinary links without JavaScript; JS enhances filtering only.

Before real release: admit a final reviewed catalogue, review each article's sources and novice comprehension, seal a migration parity register, reconcile all public desktop/mobile nav, homepage/lesson links, sitemap, canonical tags, public build allowlist and existing strict navigation tests intentionally. Generate published pages deterministically with a release-mode validation gate, and perform full exact-head CI and browser qualification. Do not simply copy this preview folder into production.

## Production-shaped candidate (offline only)
Run `node scripts/build-questions-preview.mjs --release-candidate` after the normal build. It applies the same reviewed content/overlays into a separate ignored directory, adds canonical/social metadata and sitemap entries, checks every Question destination, verifies package limits and Functions routing, and blocks indexing of every HTML page and robots.txt. It is explicitly marked non-deployable. The unchanged production package is still isolated; canonical lesson/JS materialization and actual publication admission remain separate gates. The Tutor bank is now canonical and validated rather than overlaid.

## Canonical candidate transition (2026-12-05)
All reviewed editorial patches are now in tracked HTML/JS/Tutor source. The standard `node scripts/build-public-site.mjs` generates the complete Questions section from the structured catalogue, verifies canonical receipts, integrates discovery/reciprocal links, adds metadata and sitemap routes, and seals site-dist as a pending-admission, non-deployable candidate. Both preview commands copy those exact bytes; no separate overlay application. CF_PAGES builds are explicitly blocked until the separate release-admission implementation and owner approval. Do not deploy site-dist or either copy. Existing live main remains unchanged.
