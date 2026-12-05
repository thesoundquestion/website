# Beginner-first Builder output standard

## Standing site-wide purpose and reader-perspective requirement — owner reaffirmed 2026-12-05

**The Sound Question exists not to tell people what to think about sound, but to give them the understanding necessary to form their own informed opinions.** This is the original binding direction of the whole site, not a feature limited to The Questions. Apply it to all editorial and implementation work, including lessons, references, Labs, equipment tools, recommendations, Tutor and interface explanations.

Anticipate existing beliefs, listening experiences, prior advice, differing interpretations and reasonable objections. Acknowledge experiences without assuming their cause; explain mechanisms, conditions and legitimate exceptions in proportion to evidence. Respect preferences while preserving technical accuracy, safety and uncertainty. Avoid false balance, condescension, purchase-shaming, forced objection sections and needless repetition. Success is independent understanding, not agreement with TSQ. For equipment guidance, explain why the options suit the actual use and what remains unknown; respect existing gear, budgets and preferences.

Apply the canonical TSQ Editorial and Evidence Standard and Website Editorial Voice Standard in the research repository. Carry this purpose explicitly into every future implementation handoff and editorial acceptance review. Existing engineering, evidence, safety, rights and release gates remain binding. This clarification does not change recorded historical checkpoints or authorize deployment.

### December 3 draft implementation review

The Listening Builder and its checks use the same quiet, normal and occasionally loud planning targets. Visitors can change the average and the allowance for peaks. A return action applies those numbers and distance without changing owned equipment. The tab remembers form choices. Start again clears the relevant setup.

The six-foot R1700BTs example describes everyday use, possible loss of bass impact and what to try first. It makes no numerical clean-output claim. A used or bare turntable can show an example MM signal path. Cartridge examples require a physical fit check. Unknown prices and unselected parts cannot establish a complete budget. Preserve explicit connection warnings.

The preceding draft passed the desktop and mobile browser smoke runs, including changed targets, owned headphones and conditional vinyl choices. Recheck the latest head separately. Remaining review includes exact model evidence, all tool transitions, physical fit, regional pricing, independent layout inspection and complete release acceptance.

## Mandatory application and review

This is an owner-confirmed standing requirement for all future customer-facing website implementations, including new tools, equipment ingestion, Builder/Checker results, comparisons, recommendation logic and revisions. Read it at task intake alongside AGENTS.md. Before marking work ready, record a representative default result and missing/conditional-data state, check any applicable safety prohibition, pricing and owned-equipment advice, ensure optional technical details remain accessible, and report automated/browser validation or blockers in the existing PR or handoff. Review new and changed screens and dynamic output states, not just static text. Do not invent an editorial or technical pass when verification is incomplete. No production approval is implied.


Owner direction, 2026-12-02: the engineering belongs in the database, not in the default customer experience. TSQ helps ordinary listeners understand audio, not win a specification contest.

## Presentation rules

- Start with what the result means in everyday listening terms, why it matters, and what the listener should do next. Use direct warnings only for a real known risk.
- Explain useful technical terms on first use; keep detailed ratings, measurement conditions, provenance and formulas available in optional technical views.
- Unknown information is not evidence of a bad product, incompatible connection, insufficient power or a need to upgrade. State what is unknown and how to check it.
- Distinguish published specifications, independent measurements, estimates and personal listening preferences. Do not rank sound by price, brand, watts or a single specification.
- Prefer reusing suitable equipment and respecting budget. Disclose incomplete prices, accessories, and per-unit versus pair pricing.
- Keep connection, electrical safety, compatibility, clean listening level, and subjective sound quality separate. Never soften a genuine wiring prohibition or turn conditional evidence into approval.
- Avoid exposing internal identifiers, gate language or raw status codes as user-facing conclusions. Use plain labels; preserve underlying state and audit evidence.

## Sweep scope

This pass edits public-facing strings in Listening Builder summary, vinyl, specialist goal plans, recording/headphone checks, powered and subwoofer checks, and expanded comparisons. It does not change algorithms, source data, recommendation eligibility, numerical gates, internal statuses, prices or production deployment. Further dynamic strings in the main app, recommendation evidence and detailed comparison rows need independent review. CI/browser validation is required before release.

## Actionable result behavior (owner direction 2026-12-03)

Every Builder must answer: will the selected setup work for the stated goal, what is missing or uncertain, and exactly what the listener can change or check next. After a first result, changes must update the verdict or clearly invalidate it and guide the listener to a fresh result. For direct connection tools, show supported routes and offer explicit selection changes where evidence supports them. Prefer keeping owned gear and settings-only fixes; never silently relax a budget or safety requirement. Distinguish a research plan, verified connection, calculated capability and a complete compatible system. Unknown is not incompatible. Test successful, blocked, missing-evidence, and revised-choice states on desktop and mobile. Apply the same standard to specialist handoffs and dynamic results, not only the first screen.

## Build first, check second (owner direction 2026-12-03)

Default Builders propose the simplest source-supported setup from the selected models without requiring electrical settings or knowledge of standard accessories. Show included parts, missing parts, which sockets to use and plain-language setup steps. Where actual installed hardware is unknown, show a clearly labelled standard-configuration proposal and identify what to confirm; never convert an assumption into verified compatibility. Manual settings and technical checks are optional. Test the actual novice path without opening advanced settings.

### Build-first specialist handoffs

When only a documented amplifier or source is selected for a new subwoofer, propose documented model/connection examples and the required cable before asking for technical details. Do not infer high-level wiring safety. For known source and receiving equipment, offer a matching documented signal route without requiring the listener to choose the connector first. Preserve explicitly supported guide answers, and invalidate stale calculator results when inputs change. The recording and headphone plans keep owned hardware visible, identify proposed replacements, and avoid inventing price, compatibility or performance evidence.

### Required component slots, not silent purchases

When a proposed connection needs additional equipment, identify its function and why it is needed, leave the product choice empty, offer documented compatible choices, and let the visitor explicitly select one. Do not turn the first alphabetical or internal search result into a purchase recommendation. Unselected products must not appear as confirmed components or in cost totals. Distinguish an optional example from a selected model. Test that missing equipment remains unselected and selecting a compatible model updates the result.

### Reversible system-tool handoffs

Retain the original Builder selections in the same browser tab, and restore them on return from System Check. Pass the actual model identities, distance and listening target into the checker even if numeric evidence is missing. Do not convert suggested purchases into owned equipment. Occasionally loud planning defaults to 85 dB average and 95 dB brief peaks; larger dynamic ranges remain editable.
