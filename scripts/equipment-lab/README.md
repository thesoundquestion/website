# Equipment Listening Lab review

This opt-in overlay leaves the normal public build, other Labs and scored ABX unchanged. No recordings are in this branch. Keep previews on loopback. The complete candidate includes a recording still under international rights review.

Build the site normally in a disposable checkout. Then run from the repository root

```sh
python scripts/equipment-lab/stage.py site-dist /path/to/private/release5
python -m http.server 8795 --bind 127.0.0.1 --directory site-dist
```

Visit /labs/ and open Experiment 06. The installer checks the private catalog digest, exact active audio set, byte counts, frame metadata, SHA-256 and graphics before adding navigation. A failed stage must be discarded. Hard-linked media are immutable. The private build and test records live in the research repository under episode5/production/claims-lab-1/release5.

The player requests one version on Play. Changes start on the shared 44.1 kHz loop clock with a 15 ms linear fade. Changing musical passage restarts the loop. The browser retains four decoded buffers and can save compressed assets by hash. Optional downloads are sequential, cancellable and deduplicated. Browser storage limits and eviction still apply. Clearing saved audio removes this Lab’s Cache Storage entries. Normal HTTP caching is browser-managed.

Serve media as same-origin static Pages assets. Keep the generated _headers and existing _routes.json. No Worker, database, autoplay, scoring submission or new analytics endpoint is required. Rebuild the overlay after the normal site build because that build replaces site-dist.

Before any public release resolve recording rights, review credits and remove the review notice, confirm final indexing policy, verify the assembled Pages artifact and obtain owner approval. Merging these tools alone does not publish the Lab.

## Approved release integration

The full Equipment Lab is now tracked under labs/equipment and admitted by the public build using the fixed catalog digest, exact audio hashes and graphics hashes. The original overlay tools are retained for historical private staging only; do not run them over the normal build. The approved 200-state release includes the Army Band recording under the documented publisher redistribution policy, with international rights uncertainty recorded privately. No new Worker or paid service is required.
