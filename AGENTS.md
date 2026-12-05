# Website authoring

## Standing site-wide purpose and reader-perspective requirement — owner reaffirmed 2026-12-05

**The Sound Question exists not to tell people what to think about sound, but to give them the understanding necessary to form their own informed opinions.** This is the original binding direction of the whole site, not a feature limited to The Questions. Apply it to all editorial and implementation work, including lessons, references, Labs, equipment tools, recommendations, Tutor and interface explanations.

Anticipate existing beliefs, listening experiences, prior advice, differing interpretations and reasonable objections. Acknowledge experiences without assuming their cause; explain mechanisms, conditions and legitimate exceptions in proportion to evidence. Respect preferences while preserving technical accuracy, safety and uncertainty. Avoid false balance, condescension, purchase-shaming, forced objection sections and needless repetition. Success is independent understanding, not agreement with TSQ.

Apply the canonical TSQ Editorial and Evidence Standard and Website Editorial Voice Standard in the research repository. Carry this purpose explicitly into every future implementation handoff and editorial acceptance review. Existing engineering, evidence, safety, rights and release gates remain binding. This clarification does not change recorded historical checkpoints or authorize deployment.

## Mandatory owner-directed conversational editorial gate — 2026-12-05

Owner review of PR #54 at `2b3339c` found The Questions as a whole reads like a technical manual rather than the owner's natural explanation to a listener. This is a failed editorial acceptance gate, not a request for a few wording tweaks. It applies permanently to all website writing (Questions, Lessons, Labs, Library, tools, Tutor and generated reader-facing explanations) and future content. No publication or owner admission until the current release's gate has been passed.

- Read actual narration and the private presenter/website voice standards before drafting or approving. Apply the owner's vocabulary, reasoning, pacing and conversational Canadian English without imitating accent, copying fillers, inventing personal experiences or forcing a uniform rhetorical structure.
- Explain the practical answer and why it matters in ordinary language before introducing technical terminology, test conditions, numerical derivations or specifications. Use a relatable listening situation when useful, not as obligatory padding. Do not write a technical report and then merely simplify its sentences.
- Keep the main explanation independently understandable to a beginner. Necessary safety, limitations and uncertainty remain visible. Place detailed bench measurements, electrical test conditions, derivations and specialist terminology in genuinely optional, clearly accessible supporting evidence/detail, or link to the canonical lesson at the point of need. Preserve source-to-claim traceability, exact conditions and all technical qualifications; no hiding safety warnings or deleting evidence to improve readability.
- Rewrite and review all 25 Questions articles end-to-end, not just openings or the two examples raised during owner review. Apply the same standard across all changed and existing reader-facing site content; record actual reviewed surfaces and outstanding findings. Read adjacent pages aloud for natural variation, avoid manual-like prose, stock conclusions, jargon chains, and repetitive formulaic headings. No arbitrary word quota.
- Lesson migration means actual removal/relocation of extended shopping/model-specific discussion to the appropriate Questions or reference context, with a brief contextual bridge. Merely folding that same material into an optional accordion in the lesson does not satisfy the migration requirement. Retain useful evidence and canonical destinations; avoid duplicating the same explanation.
- For each article/surface, log before/after, actual transcript/voice basis, novice comprehension (what it means, why it matters, what to try), evidence preservation, safety/uncertainty, duplication disposition, and actual rendered desktop/mobile review. Only mark passed after checking the revised rendered content, not merely green CI, schema tests, readability scores or a documentation change. Owner acceptance is separate. Re-run exact-head technical, evidence/link, package and browser checks after editorial changes; preserve the 28 resolved critical link dispositions unless a new material defect is identified.

Known owner-review defects: `avr-vs-stereo-amplifier` puts Denon bench conditions and a 2.3 dB derivation in the main prose; `decoder/speaker-frequency-response/` retains FR06-model-context as an optional shopping accordion despite the planned migration. Both require correction, and neither is the limit of the review. No new feature work, broad research harvest, merge or deployment is authorized.

## Builder execution and acceptance

Use the live private recovery manifest, the product acceptance contract and its ledger. Apply the same complete-chain checks to every Listening, Vinyl and Creating path, including each recording goal. Test every essential role, integrated alternatives, exact and unlisted choices, real ports and direction, physical quantities versus selling units, ownership, regional cost gaps, practical suitability and explicit reversible transfers. Exercise blank, incomplete, incompatible and revised setups on desktop and mobile. Preserve unrelated choices. Record the tested commit, browser journey and CI evidence before passing a row. General regressions alone cannot qualify a workflow.

Reserve bridge IDs before dispatch. Verify inner exit codes. Keep failed candidates and unrelated work intact. On Windows inspect both index and working tree before and after generation. Only restore deployment/lesson-tutor/approved-answers.generated.js when HEAD, index and working bytes agree after CRLF normalization and no mode changed. Stop on any other unexpected difference. Recheck remote HEAD and ancestry before a guarded push. Save the exact result and next action in BUILDER_RECOVERY.json.

Use feet (`ft`) for reader-facing physical distances and room dimensions, and feet per second (`ft/s`) for speeds. Apply this to lessons, worked examples, graph and figure labels, captions, alt text, tutor answers, and downloadable guides. Use inches for small hardware dimensions when appropriate. Keep established audio and electrical units such as Hz, dB, ms, V, W, and Ω.

Convert source distances and round at display time. Preserve the original measurement conditions, including the standard speaker sensitivity test distance of approximately 3.28 ft. Internal calculations may use the source units.

For comparative graphs with multiple visible traces, label each SVG trace with `data-trace="Series name"` so the shared lesson script provides a keyboard-accessible dim control. Give paths that should dim together the same name, and keep axes, captions and reference annotations readable.

When a technical passage relies on a concept covered elsewhere in the Decoder, link the relevant phrase to the most specific verified section. Put the link where readers first need the explanation. Use a small worked example or visual when the distinction is easier to see than to read.

## Editorial evidence and independent judgment

Help listeners form their own opinions. Start with one question, a familiar listening example where useful, and a practical takeaway. Explain what someone can try with what they own. Keep technical details, conditions and sources available. Treat fidelity, audibility, preference, compatibility, safety and value as separate questions.

Give competing explanations weight according to the evidence. Respect different preferences. Distinguish observations, reported impressions, hypotheses, demonstrations and measurements. Say what remains uncertain and what would change a conclusion. A result applies within its test conditions. Correct errors openly.

For detection claims document the source and master, level matching, controlled variables, randomization or blinding, repeated trials and limitations. Label simulations and disclose processing. Where practical let people listen before revealing the change. Record what changed, what stayed fixed, possible confounds, rights and provenance. Explain why a demonstration is unsuitable when omitted. Community discussions can motivate a question. Verify technical claims independently.

At review, record the question, relevance, competing interpretations, evidence, beginner takeaway, optional detail, practical next step and outstanding checks. Preserve qualifications in excerpts, titles, graphics and captions. All existing admission, certification, pricing, safety and release gates apply.

## Permanent brand principle — the music is the point (owner-confirmed 2026-11-19)

**Listen to what you enjoy, and enjoy what you listen to.** The Sound Question exists to help people get more enjoyment, understanding and confidence from music they actually love. The site is not a test of whether visitors can appreciate expensive equipment, collect impeccable measurements, or enjoy a critic-approved list of audiophile demonstration recordings.

- Start from songs and listening experiences people already care about. A reference recording is a useful *optional test tool*, not a listening assignment, badge of taste or prerequisite to hearing what matters.
- Translate specifications into real limitations, compatibility decisions and plausible audible consequences **only where evidence supports the connection**. A specification is not a ranking of musical enjoyment. Never imply that chasing a larger number or more expensive component automatically improves a beloved recording.
- Explain when measurements matter, when audible differences may be negligible, and when personal preference reasonably wins. Preserve honest engineering and sound-safety advice; "enjoy the music" must never excuse incorrect technical guidance or unsafe levels.
- Recommend gear or recordings by the listener's own goal and taste rather than by prestige, cost, format, "audiophile-approved" reputation or technical showcase value. The best system for someone is one that works with their needs and helps them want to play their music.
- Apply this standard to homepage copy, lessons, tools, recommendation result cards, the Listening Room, about pages, long-form videos, Shorts, scripts and social posts. Finish the editorial pass by asking: **Does this help the person enjoy or understand their music, or did we get lost in the numbers?**
- Musical Easter eggs should reinforce that we're listeners first, not become another hunt for status or distract from the lessons.

### Two distinct ideas for future scripts and lessons

Do not collapse the music-first principle into a blanket anti-upgrade message:

1. **Enjoy your own music rather than chase approved demonstration recordings.** Audiophile showpieces and technically excellent recordings can be useful reference tools, but listeners should not feel obliged to enjoy or collect them. Buying equipment to appreciate music you don't even like misses the point.
2. **Good equipment choices may open new musical doors.** A system that changes clarity, tonal balance, spatial cues, clean output or room interaction may help a listener notice previously overlooked parts of a song, and that new appreciation may encourage exploration of unfamiliar artists, genres or albums. Draw on the site's **Sound Journey** thinking to distinguish performance and production from playback. Describe this as a possible listening experience, not as proof that cost itself creates musicality or that any gear upgrade is universally necessary.

For videos, Shorts, the Listening Room, articles and system recommendations, use either perspective where it genuinely adds insight. They are complementary, **not** two mandatory talking points to recite together. No promises of a specific audible effect without evidence; preserve listening-level safety and model-specific caveats. Phrase in the owner's ordinary, spontaneous speaking voice. The fuller script/content framing lives in the private `CONTENT_IDEAS_MASTER_HANDOFF.md`, `SITE_FIRST_REFERENCE_AND_VIDEO_READINESS_PLAN_2026_11_11.md` and `WEBSITE_BUILD_MASTER_HANDOFF.md`.

## Permanent beginner-first editorial standard — ALL future lessons and lesson revisions

This is a standing rule for every new or revised educational lesson on The Sound Question, regardless of subject (speakers, recording, streaming, formats, amplifiers, listening, etc.). Apply it to supporting visuals, glossary additions, labs, handbook material and lesson-derived video scripts where relevant. Do **not** limit it to the current microphone/speaker research projects.

1. **Start with the reader's question.** Give an accurate, useful answer in ordinary language before classification, measurements or technical detail. State why the subject matters to somebody using or choosing equipment.
2. **Assume zero prior knowledge.** At the first meaningful use of a potentially unfamiliar term, include a short plain-language meaning in the same sentence (e.g., "nearfield (listening from fairly close)"). Do not make readers visit another page just to understand the current one. Avoid unexplained acronyms and jargon chains; use one new idea at a time.
3. **Teach each concept deeply in ONE canonical place.** Before authoring, inspect the existing lessons, glossaries and related material. Mark each proposed section internally as **new explanation**, **brief recap plus link**, or **duplicate to remove**. Keep depth on the new page's own question. Do not reproduce full explanations, derivations, charts, room diagrams or visual analogies covered elsewhere simply to make the page longer.
4. **Link where a link actually helps.** When an existing lesson or glossary already explains a relevant concept, give only the minimum local context (often one or two sentences), then link the specific explanatory phrase to the most relevant verified *published* section/anchor. Link at the point of need, not in a generic cluster of suggestions. Avoid repeated links and unpublished draft URLs. Confirm that the destination answers the promised question.
5. **Self-contained, not self-repeating.** A first-time reader must understand the central lesson without following any link; linked material is optional depth. If a link is necessary to understand the sentence, rewrite the sentence and introduce its vocabulary locally.
6. **Show why differences matter.** Prefer practical examples with relevant choices, limitations, overlap and trade-offs. Avoid universal claims based only on a product category, material, topology, format or marketing label. Distinguish what a feature *does* from what listeners may *perceive*.
7. **Illustrate a genuinely new distinction.** Follow the site's established dimensional Style B+ technical-blueprint visual language. Reuse consistent scene geometry where comparison requires it; change only the intended variable; write the explanation in accessible HTML/captions rather than tiny labels inside artwork. Never substitute a different graphic for an owner-approved image without explicit review. Avoid decorative, redundant interactivity.
8. **Keep engineering honest but optional.** Use plain analogies only when their limits are clear; never sacrifice correctness for simplicity. Put detailed equations, edge cases and measurements in optional expansions. Separate illustrative examples, published specifications, actual measurements, simulations, subjective observations and verified results.
9. **Respect previously approved wording.** Keep established terminology and examples consistent across the glossary, site, visuals and scripts; do not casually rewrite reviewed explanations or introduce contradictions. Recheck definitions at each new use.
10. **Required editorial release gate:** complete (a) novice/read-aloud and first-use jargon audit, (b) overlap/duplication audit, (c) verified contextual link and anchor audit, (d) correct-analogy and evidence audit, (e) visual novelty/accessibility/mobile audit, and (f) terminology consistency check. Document the findings with the lesson handoff or pull request before publication.

The technical-depth limit is **not** a ban on useful detail: teach the new topic thoroughly while keeping the first explanation approachable. The detailed research-origin example of this policy and overlap mapping is maintained in the private research repository's `LESSON_RESEARCH_MICROPHONE_TYPES_SPEAKER_APPLICATIONS_2026_11_18.md`; it is *not* a scope limit on the policy.


## Permanent cross-media musical Easter-egg convention (owner-confirmed 2026-11-19)

The Sound Question's prose and future YouTube videos/Shorts should contain **frequent, recognizable, unannounced references to well-known songs, artists and band names where they fit naturally**. Start with the current Curator's Listening Room, but draw also from popular, widely known recordings so casual viewers can catch them. References must work as ordinary explanations even when the audience doesn't recognize them. Do not bold, color, footnote, explain, or otherwise flag them in public copy or on screen.

**Make them discoverable.** A full lesson should offer several genuine chances to recognize a familiar song, rather than one obscure phrase in a long technical wall of text. Place references at natural intervals across the opening, a relevant worked example or listening explanation, and occasionally a section or lesson title. Use widely known multiword song titles or instantly recognizable expressions when the subject permits; an unidentifiable generic sentence about music does **not** count as an Easter egg. They must work as ordinary readable explanations, not announced trivia or a public scavenger-hunt game. A specific reference may be skipped or deleted if it would mislead or interrupt a sensitive explanation. Repeat neither the same title nor the same joke too frequently. Do not make the prose an endless parody.

**Draft facts first, allusions second.** Prefer natural original wordplay or song-title/band-name nods rather than quoting or closely paraphrasing copyrighted lyric lines. Never introduce uncleared music recordings or imply artist endorsement. Avoid repeating a reference too often, forcing puns, undermining technical accuracy, or interrupting sensitive subjects. Any unclear or unnatural line should be removed, not defended.

For YouTube long-form scripts, Shorts, voiceover cue cards, captions, titles and descriptions: use the same restrained approach, but prioritize natural spoken delivery, the original educational hook, and the owner's unscripted presentation. Most Shorts need no reference or one at most. The hidden references are a flavor, not a quota or gimmick.

**Process:** After a draft has passed beginner-first/technical review, optionally add context-fitting references, read the final copy aloud, and privately track source inspiration, location, rights check, revision and draft/published status in the editorial handoff. The cross-media conventions and initial site inventory are in [docs/MUSICAL_EASTER_EGGS_EDITORIAL_GUIDE_2026_11_19.md](docs/MUSICAL_EASTER_EGGS_EDITORIAL_GUIDE_2026_11_19.md). This is an editorial style convention, not permission to deploy, publish or reuse protected media.

## Permanent beginner-first tool and implementation standard — owner confirmed 2026-12-02

Before any new or changed Builder, System Check, comparison, equipment entry, recommendation, warning, interactive feature or other customer-facing website implementation, **read and apply [docs/BEGINNER_FIRST_BUILDER_OUTPUT_STANDARD.md](docs/BEGINNER_FIRST_BUILDER_OUTPUT_STANDARD.md)** alongside the existing brand and lesson rules. This is mandatory at task intake, implementation and release review, not optional polishing.

- Default outputs must say what the result means for the listener, why it matters and what to do next. Use ordinary language, explain unavoidable technical terms at first use, and retain detailed engineering and sources in optional technical views.
- Suitability, music enjoyment, existing equipment and budget come first. Do not turn missing data into a negative verdict, imply a purchase is necessary without evidence, rank sound by price or watts, or present an estimate as measured performance.
- Preserve every real safety restriction and distinguish confirmed facts, conditional manufacturer claims, estimates, preferences and unknowns.
- For every affected implementation, record the editorial review in the existing PR or implementation handoff: affected screens/output states, representative wording, safety/uncertainty checks, price/reuse checks where relevant, and desktop/mobile regression results or explicit blockers. Review dynamic results as well as static labels. A passing numerical test is not an editorial approval.
- These requirements apply equally to future tools, calculators, new features, and revisions; they supplement, never replace, the equipment-entry evidence gate and existing deployment approval process.

## Permanent model-entry evidence gate — do this at ingestion, not at release

Whenever adding or changing equipment specifications, model identities, audio connections, listening evidence, subwoofer routing, headroom parameters, regional prices, or curated complete-system examples, **first** read [docs/EQUIPMENT_ENTRY_VALIDATION_HANDOFF.md](docs/EQUIPMENT_ENTRY_VALIDATION_HANDOFF.md). This is a standing obligation for all future assistants and collaborators, not a one-time release audit.

- Device changes belong in canonical `equipment/source-master.json`. Generate mirrors and runtime catalog; never hand-edit the generated projections.
- Run `node scripts/validate-equipment-entry-gates.mjs --pending` on each new or changed model. A current source-specific attestation in `equipment/entry-review-ledger.json` is mandatory before CI can accept it. Do not regenerate the frozen 197-record/22-example `equipment/entry-gate-baseline.json` to conceal a new or edited model.
- New curated system IDs also require an entry in the review ledger with tested realistic and negative scenarios. Preserve hard input/load/recall/battery and firm-budget gates. Never describe a research lead, unknown price or unverified acoustic max SPL as an established purchase match.
- Manufacturer claims, independent listening, measurement conditions and electrical ratings have separate provenance. Every unknown must remain unknown, not be guessed from brand, neighboring SKU, amplifier watts or assumed acoustic test distance.
- Execute mirror freshness, catalog freshness, entry admission, full Node tests, and packaged desktop/mobile browser preflight before requesting a new owner-facing preview. The permanent `.github/workflows/equipment-entry-admission.yml` checks relevant future pull requests and `main` updates; the isolated draft workflow handles the comprehensive browser run. Never reduce existing tests to make a bad recommendation appear green. Keep manual source and physical-device sign-off separate from automated results.
- Record product-specific approvals, source links, remaining unknowns and changed engineering assumptions in the permanent ledger/handoff **during initial entry**. Review at release only for changed records and integration, rather than repeating the same manual checks for the full historical catalog.

## Permanent repository housekeeping — owner-authorized 2026-11-26

- After every consolidated release, reconcile open PRs and source branches against the exact approved `main` tree. Close only incorporated or explicitly superseded PRs with a reason; preserve unique work and archive divergent histories before deletion.
- Maintain one canonical production baseline and aim for 3–6 active development branches. This is a target, not permission to discard work. Mark long-lived protected refs `archive/`, `backup/`, or `keep/`.
- The repository housekeeping Action, once separately approved and merged, runs weekly on main with a manual dry-run option. It deletes only unprotected, sufficiently old ancestor heads with a closed PR for the exact SHA or an explicitly audited legacy SHA, and only if no open PR uses that ref as head or base. Rechecks main, head, PR references and protection; uses a Git lease to reject stale deletions. Divergent or ambiguous histories are report-only, even if contents look identical. No automated PR merges, PR closures, history rewrites or Cloudflare builds/deployments.
- Review Action summaries after releases; retain research/planning and the dated branch inventory privately in `thesoundquestion/research`. Update the website master handoff when housekeeping changes. Never treat housekeeping authorization as deployment authorization.
- Ordinary site edits and workflow changes still use review branches and require explicit approval before merging to production main. The workflow is not active until approved there. No new paid services, PATs or secrets.

## Permanent GitHub-first, Cloudflare-on-approval workflow — all edits and prototypes

This is the **default and mandatory workflow** for every website edit, content revision, experimental feature, prototype, comparison tool and release candidate. Cloudflare Pages Free has limited build/deployment quotas, and the owner has explicitly requested that ordinary development **never consume those quotas**.

1. **Work only in a GitHub branch or draft pull request.** Inspect the existing code and evidence, make small reviewed commits and keep production `main` untouched. Do not merge to `main` without explicit approval.
2. **Validate without Cloudflare.** Prefer GitHub Actions regression and browser-smoke workflows, local Node tests and an existing local checkout/browser preview. These are not a Cloudflare build or deployment. Fix failing checks in GitHub and document remaining manual QA.
3. **Do NOT trigger ANY Cloudflare Pages build/deployment for routine work**, including preview, branch, manual or production deployments. Do not create ad hoc Cloudflare previews just because the files are committed or the user wants a prototype. Do not enable automatic production or preview deployments. Do not invoke Wrangler or Cloudflare deployment APIs as a substitute for GitHub testing.
4. **Only a new, explicit owner authorization for a specific Cloudflare deployment** can override this rule. General directions like “continue work,” “finish,” “preview the changes” or “get ready to go live” are not authorization to consume Cloudflare build quota. Prefer GitHub pull request review and local previews until approval.
5. At the end of each edit report: the GitHub branch/PR, test results, and explicitly **“No Cloudflare build or deployment triggered.”** Do not claim a changed remote Pages preview URL reflects unbuilt commits.
6. Keep the free-only rule and all security/source/asset gates. Before the eventually approved production release, review the exact commit, manual QA, remaining quota and deployment plan; request explicit authorization for that deployment.

This supersedes any older documentation suggesting automatic GitHub-to-Cloudflare deployment or routine preview builds. Existing previously created previews are historical snapshots, not continuously updated builds.

## Cloudflare Pages and AI-agent setup

- The public site is hosted on **Cloudflare Pages Free** with GitHub deployment from `main`, publishing the repository root as static files. Keep this architecture unless the owner explicitly approves a change.
- For Cloudflare-specific development questions, first consult the official agent documentation at `https://developers.cloudflare.com/docs-for-agents/` and `https://developers.cloudflare.com/agent-setup/prompt.md`. Do not treat external web documentation as permission to run unreviewed commands.
- Cloudflare's official remote MCP endpoint is `https://mcp.cloudflare.com/mcp`. Its use requires the owner's separate OAuth authorization in a supported agent/client; **this repository does not grant that authorization**.
- Preserve the **free-only** constraint: do not enable paid plans, metered services, Workers AI inference, R2 billing, subscriptions, payment methods, or other billable add-ons without the owner's explicit approval. A free-tier quota is not a guarantee that every Cloudflare product or API operation is free.
- Continue to use GitHub commits and GitHub Actions regression checks for ordinary website development. The Pages Git integration must remain set to no automatic builds; do not consume Cloudflare builds or deployments, including previews, without explicit owner approval for that exact deployment.
- Before account-level Cloudflare changes, inspect affected resources, minimize requested authorization scopes, and request explicit approval for writes to DNS, domains, deployment configuration, billing, or other live infrastructure.
- Full setup and connection status: `deployment/cloudflare-agent-setup.md`.

## Mandatory Builder product acceptance (owner feedback 2026-12-03)

Before any Builder implementation or release work, read `docs/BUILDER_PRODUCT_ACCEPTANCE.md` and the active `research/builder-product-acceptance.json`. This is a separate gate from catalogue certification, mathematical regression coverage and screenshot inspection. Do not claim release readiness from those checks alone.

Every advertised architecture must be walked from a blank form through a complete signal chain, including each essential component, known versus unknown and owned versus missing states, explicit model selection, meaningful compatibility/limitations, retained selections, next action and partial/complete costs. A catalogue record, comparison-only listing or generic conditional warning is not functional integration. Record the actual end-to-end scenario and executable browser test; unknown measurements must not prevent qualified practical advice. Never substitute another model or invent a rating.

On resuming work, reconcile the current PR head and all open acceptance items before adding features. Fix confirmed core-component blockers first; do not reset the checklist or mark an item passed on code inspection alone. Preserve open failures in handoffs, report exact test execution and commit, and run the independent product acceptance gate in CI. A failed product gate blocks declaring the Builder release-ready, even with green catalogue certification. No Cloudflare build or deployment without explicit owner approval.

### Universal Builder parity — applies to Listening, Vinyl, Creating and every specialist workflow

A Builder is a component-chain configurator, not a recommendation list. Before implementing or changing any supported goal, inventory all required, conditional and optional component roles and the inputs/outputs between them. Every required role must be explicitly selectable, changeable, retainable, and accounted for in compatibility and cost. Integrated devices can satisfy multiple roles; do not omit the role or add redundant hardware. Never hide a required role in an incidental warning or a conditional results panel. Apply the same workflow contract to ALL Builders, including each of the seven Creating goals, not just the current reported defect. Unknown evidence is a limitation of the judgement, not a reason to omit the component. Follow the expanded acceptance ledger; no claim of completion until actual complete-chain browser journeys pass.

**Before requesting owner manual testing:** verify exact candidate SHA, run catalogue-wide real-model workflow tests and actual desktop/mobile form submissions, and resolve unexpected empty results, dropped components and incomplete role coverage first. Owner testing is final acceptance, not defect discovery. Do not declare readiness on earlier green builds; record failures and exact-head CI evidence. Extend real-model coverage to every Builder workflow before closing its product acceptance row.

## Builder execution efficiency and interruption protection

Use TSQBridge for manual engineering batches; no new scheduled automation or Desktop Commander without owner authorization. Group three to five related acceptance goals when feasible. Preflight exact remote head, clean isolated worktree, generated tutor bank byte check, Node and existing browser dependencies before implementation. Use repository LF attributes; never weaken byte checks. Match CI unit selection (`node --test tests/*.test.mjs tests/lesson-tutor/*.test.mjs`, expanding globs explicitly on Windows). Persist each tested candidate, evidence, failures and next executable action. Recover known environmental errors with bounded retries only after verifying exact content; never discard unrelated changes. Reuse validated runtime trees and test evidence when only checkout normalization changes. Verify inner exit status and remote head before claiming completion. Prefer reusable reviewed batch tooling and intermediate durable checkpoints over repeated script creation. No acceptance without dedicated actual user journey evidence; no merge or deployment.

### Mandatory Git author preflight

For TSQBridge engineering implementation batches, reuse `D:\\Music\\Automation\\tsq_engineering_git.py` from private bridge `runtime/tsq_engineering_git.py` for exact-head, review-ref, clean-worktree and explicit author/committer preflight before changing files, and for commits with the exact staged-path allowlist. Qualify the helper before first reliance. The established project identity is supplied per command; never depend on or alter global Git identity. Verify candidate parent, worktree and remote lease. Do not regenerate or discard unrelated work after an interruption.
