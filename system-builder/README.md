# System Builder v1.0 preview | practical owner-evidence fallback preview branch

## Required standard for every implementation and revision

Read [the permanent beginner-first Builder output standard](../docs/BEGINNER_FIRST_BUILDER_OUTPUT_STANDARD.md) and [AGENTS.md](../AGENTS.md) before changing any Builder logic or presentation. Review default results, dynamic warnings, missing-data states, owned-gear reuse, costs and optional technical details. Record examples and verification in the implementation handoff; preserve all engineering and safety gates.


This is a static, zero-backend, browser-only preview for **Recording to Room → System Builder**. The Cloudflare **feature-branch preview is live** at https://feature-system-builder-previ.thesoundquestion.pages.dev/system-builder/ but the production `main` branch is unchanged. The original System Check, Compare My Gear, gear catalog and validated calculations are not modified.

## Current price policy

- Record regular advertised retail references with the check date, region, currency, exact model, unit count and source links. Prefer corroborated normal pricing where possible. Call single listings and parts subtotals references. An ordinary advertised price alone cannot establish the average a buyer pays.
- The Builder shows numbers only in expanded details for 30 calendar days after the check, including the check date. On day 30 the browser hides the amounts and retains the retailer links. This also covers amplifier and speaker purchases for existing systems and a subwoofer added to owned equipment. The static site needs no price API, scraping or scheduled refresh.
- The budget helps visitors consider simpler systems and can break a practical tie when a recent, matching-market reference is within their ceiling. A saved price can neither exclude a setup nor confirm the buyer’s total. Compare the complete parts list against current prices, availability, delivery and taxes. Keep promotion prices and used listing amounts in historical research. The used watchlist focuses on exact models, condition and what to test.

## Scope

- Seven listening goals; one primary plus at most two secondary; faithful-source vs preferred sound character.
- Separate passive, consumer powered, active studio, headphone and party/PA routes.
- Existing speaker, amp, source and headphone selection bridged **read-only** from the 130 source presets and supplemental Compare My Gear specs. Unlisted model support with explicit unknowns.
- Separate no-sub, sub+verified mains HPF, sub+full-range mains and unknown-routing branches; never assume a SUB OUT creates HPF or automatic headroom.
- Checks for complete signal path, battery vs mains, published speaker nominal impedance vs amp ratings, whole-system cost, sources and setup-first.
- The first named shortlist is now shown **above** the long technical report. It contains 12 editorial system examples (budget/step-up passive pairs, powered stereo pairs, two separate active monitor alternatives, open-back headphones, battery and mains party PA, a used watchlist) plus optional named subwoofer research leads, all with individual source links and candid cautions.
- Selecting an already-owned amplifier **without speakers** produces speaker pairs for that amp. The source-linked shortlist screens conservatively using published continuous-load ratings and explicit manufacturer restrictions. Check the full impedance curve and phase, amplifier manual, input path and listening level before connecting. If the visitor selects an incompatible architecture, the Builder offers reuse on a separate path.
- The short results preview shows up to **3 compact product cards** by default with model names, an individualized reason, a short model-specific sound description when sourced, and urgent incompatibility warnings. Open a native keyboard-operable disclosure for parts, dated price references when available, trade-offs and links. The compatibility audit and extra candidates have their own disclosures.
- The detailed ownership, headroom and bass audit is behind an accessible expandable section; a model and a claimed source input do not certify impedance, level or full-system compatibility.
- All outcomes qualitative and conditional; no product scores, scraping, retailer APIs, login, local storage or transmitted form data.
- Independent data can be cited as links under its reuse policy; numerical catalog scoring remains gated by rights and comparable methodology.

## Engineering ownership

The pure policy module `engine.mjs` adapts the private research `system-builder-prototype/engine.mjs` while preserving its eligibility functions. It is **not** a new power/headroom calculator. For electrical output at distance, visitors use existing `/system-check/`.

`catalog-adapter.js` is intentionally a classic script loaded *after* existing `gear.js` and `compare/specs.js`. It reads their global lexical `const` objects and creates a separate frozen `window.systemBuilderInventory`; it never edits the originals. No research-only products automatically become published recommendations. The 63 candidate research records and 18 pilot model sample remain private/unapproved.

Future normalized catalog data should carry model revision, evidence tier, method/test conditions, rights, currency, typical regional price (not isolated listing), availability date, safety recall scope, and actual user-configured subwoofer routing. The qualitative UI must remain usable if pricing is unknown.

## Test and earlier implementation notes

The dated implementation notes below document earlier preview revisions. Use the current price policy above when extending the Builder.

```sh
node --test tests/system-builder-eligibility.test.mjs tests/system-builder-data.test.mjs tests/system-builder-recommendations.test.mjs tests/system-builder-compact-results.test.mjs tests/system-builder-owned-amp.test.mjs
node --test tests/*.test.mjs
```

133 / 133 top-level Node tests pass with 16 new owned-amplifier matching tests (previous 117 unchanged). An additional headless Edge QA run on a local HTTP-served branch checkout submitted four real form scenarios successfully: CAD 200 wired desk, battery PA, passive dynamic with used watchlist, and battery headphone with suitable source required. The feature-branch Cloudflare preview is live. Additional headless Edge smoke checks confirmed 7/7 compact-display behaviours including first-three cards, closed native details, safety warning visibility, and expandable audit chapters, plus 7/7 owned-amplifier browser scenarios for A-720, budget filtering and R-S202 impedance caution. These tests verify the core gate invariants and read-only 130-preset import. They do not claim the 32 synthetic research acceptance fixtures have all been automated, nor do they replace a real browser/screen-reader QA or Cloudflare deployment check.

## Release barriers

1. Review preview language, evidence provenance and model revision handling.
2. Test responsive widths 320/390/768/1280 px, keyboard navigation, focus order, input validation, no-JS fallback and different form states in a browser.
3. Run all original System Check, Compare My Gear and general site regression tests.
4. Preview deployment already verified on Cloudflare, but production `main` is intentionally unchanged. Do not merge for public release without owner review.
5. Do not add 1–100 match ratings, global value rankings, auto-approved catalog expansion or third-party measurements without permission and method compatibility.

Research baseline: Recording to Room v0.9, Equipment Research Plan v1.6, Weighting Research v1.3 and Subwoofer Research v1.1 (private `thesoundquestion/research`, 2026-11-12). Source policy: https://www.erinsaudiocorner.com/measurement-data-policy/ (effective 2026-10-29).

## v0.5 · Explainable preference matching and sound descriptions (2026-11-12)

- `sound-profiles.mjs` provides reviewed, source-linked editorial notes for all 12 system examples and 12 owned-amp speaker leads. A fallback explicitly says when no dependable model-specific profile exists. An independent review impression is never represented as a guaranteed room result, nor is manufacturer marketing presented as independent evidence.
- `recommendationWhy()` names the primary goal only if the item was actually tagged for it; names only matching secondary goals; identifies the selected use case; identifies an already-owned amp without charging for it; and flags known incomplete input/budget conditions. This is a transparent editorial explanation, **not** a score, calibrated preference-to-sound relationship, or verified electrical pairing.
- The card keeps price, individualized reason, sonic description and urgent warnings visible. Detailed explanations, evidence links, parts and trade-offs remain in the existing native disclosures. The `character` choice is not yet a ranking input and the UI admits this explicitly.
- Review descriptions are original short paraphrases with links, not copied source charts or numerical rankings. The separate rights and comparability gate remains unchanged. Prioritization is unchanged.
- Check `node --test tests/system-builder-*.test.mjs`, full regression suite, small screens, keyboard access and live preview before merging. Production remains untouched.

## v0.6 · Owned gear is the starting point (2026-11-12)

- The ownership-first planner in `owned-gear-options.mjs` runs whenever **any** owned speaker, amplifier, source/DAC or headphones are entered. Every owned component is either included in the proposed path or named as retained for a separate listening use. The keep/setup checkbox does not disable ownership consideration.
- Owned speakers alone: shortlist actual catalog amplifiers, retaining the speakers. Owned amplifier alone: shortlist speakers, retaining the amplifier. Both: keep the actual pair first; assess published compatibility caveats and show partial-reuse alternatives if a concrete manufacturer load restriction is identified.
- Owned source: include and explain its output connection in new-system suggestions, without silently charging for or replacing it. Owned headphones: retain the headphones first in a headphone path; verify output/drive rather than assuming an RCA DAC line out is a headphone jack.
- Mixed equipment and an explicitly different system architecture (powered, party/PA or battery) still produce an acknowledged compatible reuse route, clearly labelled as **not** meeting that new format automatically.
- Complete new systems remain available **only as a collapsed comparison** under reasons that could justify replacement (load restriction, missing input, inadequate clean output, event/battery requirement or demonstrated listening limitation). Neither a model name nor a listening-preference tag proves a product sounds better.
- Unknown input voltage, speaker load curve, safe headroom, local purchase price or exact revision stay unresolved. No invented measured scores, no full speaker/amp pair compatibility certification, and no source/earphone direct-drive assumptions.
- Run `node --test tests/system-builder-*.test.mjs` and full site suite. Test presets and unlisted entries, four owned-component combinations, opposite architectures and low budgets in real browser before merging to main.

## v0.6.1 · Specific amplifier explanations (2026-11-12)

- In owned-speakers/missing-amplifier scenarios, each amplifier card now says **Why this amplifier**, based on its own documented continuous power and test load, the owned speaker's known nominal load, the user's requested connection type, and a clear statement of remaining unknowns. Individual details show the actual test-condition note and a link to the original catalog specification source.
- These are **initial checks**, not a claim that a published resistive-load rating certifies speaker compatibility, that power ratings predict vocal timbre/imaging, or that the suggested amp can play cleanly at the requested seat/level.
- For a keep-speakers amplifier recommendation, a non-verified listening profile is no longer rendered as a generic **Sound** statement about the amplifier. A model-specific *speaker* profile is labelled as such where actually available. Amplifiers receive electrical/source justification instead.
- Keep all original named product and source links, electrical safety cautions, ownership paths, and the optional full-system comparison.


## v0.7 · Source-linked owner experiences are a real recommendation fallback (2026-11-12)

**Problem addressed:** Missing standardized acoustic measurements or thin exact-model reviews must not cause the Builder to fail to recommend otherwise viable speaker candidates. The primary user experience remains 2–3 specific compact equipment cards, with technical detail behind disclosures.

- New `owner-evidence.mjs` contains a small **manually curated, exact-model** set of six passive speakers: Polk Signature Elite ES15/ES20, ELAC Debut 3.0 DB63, KEF Q150, Q Acoustics 3020i, Paradigm Monitor SE Atom. Each has independently written brief summaries, critical counterexamples/uncertainty, owner-discussion URLs and qualitative evidence-availability tiers. No copied user posts, username databases, API access, scraping or numerical preference scores.
- `sound-profiles.mjs` now prefers the manually reviewed **owner experience** notes for the precise speaker model over lab references that do not qualify a listening-preference claim. The UI says "Owner experiences" and links to multiple source discussions under **What is included, drawbacks & sources**. It still uses existing editorial/manufacturer descriptions when firsthand reviews are missing.
- `owned-amp-speakers.mjs` ranks candidates **lexicographically**, first by declared listening goal and use case, next by the availability of relevant repeat owner experiences, and finally by stable editorial order. The tier is evidence context, **not** an 0–100 sound-quality score or numerical weighting coefficient. Known 8 Ω-only amplifier restrictions still exclude a demanding speaker as a suggested pairing; review praise never overrides a hard safety gate.
- A missing speaker nominal impedance value is now **conditional rather than a silent exclusion**. It carries an explicit prominent **do not connect before verifying** notice. Fully known incompatible loads are still rejected for that pairing.
- Speaker cards with no credible model-specific sound evidence avoid an additional unhelpful "unknown sound" paragraph. That is a display simplification, not a reason to remove the model.
- Completely new system bundles, used equipment prices, active speakers and measurement-based quantitative scoring remain gated by their own sourcing/eligibility work. This is a **limited first pilot**, not evidence that the full catalog has been independently reviewed.
- The primary legal/provenance constraints from research Batch 06–08 continue to apply. Linked owner posts are not rehosted testimonials. Before commercial/affiliate reliance on third-party testimonial-based promotional representations, seek the appropriate rights and advertising-law review.

**Validation:** 14 new owner-fallback policy tests cover exact-model evidence, mixed positive/negative reports, priority-sensitive ordering, no-data recommendations, load restrictions, unknown nominal impedance, unpriced regions, and compact expandable source links. The full Node suite passed **176/176** after updating the earlier "unknown sound" visibility assertion. Headless Edge validated owner-first flows; R-S202 visible shortlist excludes KEF Q150 even though a separate owner source link **mentions** that model in a comparison. A follow-up headless Edge form-submission pass confirmed **9/9** browser checks for A-720 and R-S202 speaker selection, multiple owner-source links, collapsed details, load cautions and unpriced-budget fallbacks. Cloudflare feature-branch deployment succeeded; app, owner-evidence, sound-profile and owned-amplifier modules each returned HTTP 200. Full manual mobile/screen-reader QA and production approval are still pending.

Research authority: private `thesoundquestion/research/SYSTEM_BUILDER_OWNER_EVIDENCE_FALLBACK_BATCH_08_2026_11_12.md` and companion source-ledger JSON. The private research documents are not copied to the public repo, and this small linked editorial module does not import their raw content.

## Amplifier power, distortion and model-specific reviews (12 Nov 2026)

- `amplifier-fit.mjs` adds conservative ordering for amplifier suggestions paired with an owned speaker. Existing hard load and budget gates stay. The model weighs source connections, actual continuous amp rating **at the speaker's nominal impedance**, broad proximity to documented speaker handling, and evidence for full-band low-THD output. Never extrapolate 8-ohm power to 6 ohms.
- Use `speakerPowerNominal` ahead of `speakerPowerMaxInput`, whose test method can be unknown. A recommended amplifier maximum is not speaker power handling. A peak rating is not comparable to amplifier continuous watts. Extra power is not automatically dangerous or acoustically beneficial; safe volume, clipping and mechanical/thermal limits matter.
- A published full-band THD ceiling <=0.1% at matching load improves evidence, but non-identical conditions do not support precise comparisons and small numerical THD differences do not imply audibility. Missing THD evidence is uncertainty, not poor sound.
- Model-specific listening impressions are optional, attributed and labelled as uncontrolled listening experience. They do not create a Yamaha/Marantz/etc house sound or affect order without a meaningful, model-specific sound preference. Reviews of discontinued equipment are not evidence of current stock.
- The default stays three cards, with explanation first and detailed source/review links under disclosures. No visible numeric fit scores. Use System Check for listening-position headroom rather than inventing an extra power/SPL model.
- Background: FTC 2024 Amplifier Rule (https://www.ftc.gov/news-events/news/press-releases/2024/06/ftc-issues-final-amendments-amplifier-rule-make-testing-methods-more-useful-consumers); Crown (https://www.crownaudio.com/en-US/how-much-amplifier-power); JBL (https://jblpro.com/en-US/site_elements/danger-low-power).


## v0.8 · Expanded owner experience and real Canadian price references (2026-11-12)

- **12 exact passive speaker owner-context profiles** now cover Polk ES15/ES20, ELAC DB63/B6.2, KEF Q150, Q Acoustics 3020i, Paradigm Monitor SE Atom/Titan v3, Wharfedale Diamond 12.2 (original), DALI Oberon 1, JBL Stage 250B and Klipsch R-50M. Each has linked original analysis of firsthand setup reports; user disagreements, vintage condition, model revisions and missing evidence remain visible. No copied owner posts, numerical preference scores or third-party raw measurements.
- **Canadian pair-price source pilot:** new market-price-context.mjs distinguishes regular three-merchant Paradigm Monitor SE Atom pair prices around CAD 360, temporary sale observations around CAD 270, and vintage Titan v3 used asking examples of CAD 125–150 from two dated listings. These are **not transaction medians or normal used-price averages**. Additional single-listing ES20 and self-reported Wharfedale 12.2 examples appear in the expandable details, not as guaranteed typical prices.
- Monitor SE Atom now has an actual dated regular pair-price reference instead of unknown cost. Other unpriced models remain discoverable but are never assigned zero cost.
- When used equipment is enabled and a Canadian budget is especially tight, the used Titan can be a leading *conditional used discovery* candidate with refoaming/condition caveats. No availability or completed-sale price is promised. Missing comparable acoustic measurements do not remove otherwise sensible suggestions; known electrical and safety restrictions still screen the actual pairing.
- The top compact card names the specific speaker reason even if the user already owns an amplifier. Full source links and price observations remain inside the disclosure, not an expanded beginner-facing wall of warnings.
- Original System Check and Compare My Gear data and calculators are unchanged; no production merge.

**Validation status:** Earlier full website Node suite passed 176/176. This update adds 11 price-context test cases and 2 additional exact-model owner-evidence tests. A separate exact-current-GitHub-source evaluation against the original System Check speaker/amp catalog verified **14/14** cases including regular-vs-sale price separation, model identity, used budget path, and R-S202 load restrictions. A remote checkout using the mutable branch ref had stale module content during rapid updates; a **fresh exact-head full Node test run and responsive/manual accessibility QA are still required before release**. Do not claim a new all-tests-passed count without that run.

Private [Batch 09 research report](https://github.com/thesoundquestion/research/blob/main/SYSTEM_BUILDER_OWNER_MARKET_RESEARCH_BATCH_09_2026_11_12.md) and [machine-readable evidence ledger](https://github.com/thesoundquestion/research/blob/main/SYSTEM_BUILDER_OWNER_MARKET_EVIDENCE_BATCH_09_2026_11_12.json) document the 12 models, 32 linked discussion observations, and Canadian price/source classifications. Keep raw research private and evaluate advertising rights before monetized use of third-party endorsements.


## v0.9 · Realistic entry-budget options and automated regression (2026-11-12)

The user now receives usable named speaker options at much lower budgets, not only unpriced high-tier gear or generic "try used" advice. **Missing measurements are not an automatic rejection, but known safety and real price limits remain meaningful.**

- Two **Builder-only supplemental passive pairs**, Polk Monitor XT15 (regular CA$249 pair) and Polk Monitor XT20 (regular CA$349 pair), with source-checked manufacturer minimum impedance **4.1Ω / 4.3Ω** and independently sourced **8Ω nominal** listings. The supplemental file does not touch the 130 original System Check presets, calculations or Compare My Gear records. Both models can be selected as already owned inside Builder.
- XT15 has a carefully qualified independent listening review; XT20 has contrasting actual owner experiences in two discussions. The curated model-selection scope rises to **14 passive speaker suggestions**, with **13 exact-model source-linked owner-context entries**. We do not create a numeric fidelity, match or owner sentiment score.
- Canadian regular-price references for XT15 from three sellers at CA$249/pair and XT20 from three at CA$349/pair, with the maker's separate CA$279 XT20 promotion kept distinct.
- Paradigm Monitor SE Atom's **seasonal, multi-dealer CA$269.99 pair offer** is eligible while the externally announced Oct 16, 2026–Jan 4, 2027 promotion is in force, with at least two independent dealers corroborating the price. Its **~CA$360 regular asking benchmark** remains separate, and the seasonal price automatically stops qualifying after Jan 4. There is no ordinary-market "cheapest listing anywhere" rule.
- Vintage Paradigm Titan v3 research now contains three Canadian seller asking examples **CA$125–195**. None is called a completed-sale amount, an available listing or a representative used-price median. Low budgets below those examples do not receive a false affordable used-price claim.
- For a firm CAD budget, a priced new pair or validated broad seasonal offer ranks ahead of unpriced alternatives after listening-priority/room eligibility. Owner reports remain useful where prices/performance measurements are limited. Explicit manufacturer electrical restrictions still exclude unsuitable speaker/amp combinations (especially 8Ω-only R-S202 with near-4Ω-minimum Polk XT models).
- Cards remain compact, with the specific speaker's reason visible and further pricing/source evidence in collapsed details. Already-owned amplifier remains at zero incremental purchase cost.
- A small .github/workflows/system-builder-preview-tests.yml action now runs ALL Node site tests on pushes to this preview branch, replacing many resource-heavy remote desktop test sessions. The action does not merge or deploy production.

**Current head regression:** **211/211 tests PASS**, zero failures on GitHub Actions. Verified run [43316705547](https://github.com/thesoundquestion/website/actions/runs/43316705547). The earlier 176-test and 14 direct cases are superseded as release evidence. Cloudflare Pages also reported a successful feature-branch deployment. **Manual latest-revision small-screen, keyboard and screen-reader QA remains outstanding**; draft PR stays unmerged.

Private governing research: [Batch 10 affordable speaker coverage](https://github.com/thesoundquestion/research/blob/main/SYSTEM_BUILDER_AFFORDABLE_SPEAKER_COVERAGE_BATCH_10_2026_11_12.md). Original third-party owner review posts/measurements are never scraped or reproduced; commercial publishing of third-party endorsements remains subject to rights and advertising review.


## v1.0 preview · Practical US and UK budgets + actual frontend repair (2026-11-12)

**Purpose:** Move beyond Canada with real regional *ordinary advertised stereo-pair* price references and new source-linked models, without inventing measured acoustic ratings or a local market transaction average.

- **US:** Polk Monitor XT15 **US$179/pair**, Monitor XT20 **US$279/pair**, Signature Elite ES15 **US$299/pair**, with at least two genuinely independent seller/manufacturer sources at ordinary price per exact model. Individual sales do not become normal prices.
- **UK:** original Q Acoustics 3010i **£169/pair** (new isolated Builder-only source catalog record, 6Ω nominal/4Ω minimum); original 3020i **£199/pair**; original Wharfedale Diamond 12.1 **~£249/pair** (existing System Check preset, 8Ω compatible but 4Ω actual minimum). Explicitly separate later 3010c/3020c and 12.1i variants.
- **Buyer value:** A firm budget now puts a real within-budget named speaker ahead of five unpriced possibilities. Candidate selection still retains the owned amplifier (no new amp charge), declared listening goal, room caveats, and genuine load checks. US/UK/EU never inherit Canadian prices or inferred currency conversion.
- **Source standard:** international-price-context.mjs records two or more independent seller domains and close published regular pair asking prices. It segregates one-shop promotions, historic Wharfedale discounts and unknown used transactions. Price ≠ verified stock or amount paid.
- **Editorial evidence:** Wharfedale Diamond 12.1 and Q Acoustics 3010i have linked original summaries of actual owner experiences with relevant positives/limitations; quantitative audio preference scores are still forbidden.
- **Scope:** **16 curated speaker discovery models**, **15 exact-model firsthand-owner evidence records** (plus other limited editorial audition profiles) and **3 Builder-only supplemental speaker identity records**. The original 130 System Check records and engineering code are unchanged.

**Critical functional repair:** The previous app.mjs preview file had a malformed truncated price line and duplicated trailing content. It could not be parsed as a browser JavaScript module, even though old unit tests passed. The file was repaired and shortened to one complete event-handler/card renderer. Native Intl.NumberFormat now respects actual CAD, USD and GBP. The preview workflow now runs node --check on every Builder .mjs before full regression tests, so syntax errors can't hide behind passing logic assertions.

**CI:** An early current-turn run had 224/227 passing because three older assertions assumed outdated UI text or expected all models visible in a top-five shortlist with no budget. Tests were corrected to exercise actual firm-budget logic. The subsequent GitHub Actions run (2026-11-12; https://github.com/thesoundquestion/website/actions/runs/43321834985 was earlier failed and superseded) has **227/227 passing** at commit 4d92c07, as confirmed from job logs, along with the new module syntax check. Later exact source-link updates and subsequent changes must pass CI again at their final HEAD before release; don't claim head green until confirmed.

**Release boundary:** Feature branch only, PR #1 remains draft/unmerged. Production site and System Check calculators were not changed. Latest-revision real mobile, keyboard and screen-reader/browser-flow checks and rights/advertising review are still outstanding.

Private report: https://github.com/thesoundquestion/research/blob/main/SYSTEM_BUILDER_REGIONAL_PRICING_AND_BROWSER_FIX_BATCH_11_2026_11_12.md .

## v1.1 preview · Sourced gear library expansion, Batch 12 (2026-11-12)

The Builder's catalog now exposes **130 original read-only System Check records + 8 independent Builder-only passive speaker records + 2 Builder-only wired headphone records = 140 named selectable identities**. This batch added **five passive speakers and two wired headphones** without editing, renaming, or silently overriding System Check source records. The curated passive speaker recommendation set is now **21 models** (previously 16), with **18 linked exact-model owner-experience records** (previously 15). Further unapproved research-only candidates remain staged in the private research repo.

| New model | Field anchors and restrictions |
| --- | --- |
| PSB Alpha P3 | 8Ω nominal / 4Ω minimum; 85dB anechoic versus 87dB in-room; 10–80W suggested amp / 60W program. No numerical sensitivity value imported without an explicit comparable 2.83V or 1W basis. Ordinary Canadian stereo pair asking ~CA$449 from multiple independent dealers. |
| PSB Alpha P5 | 8Ω nominal / 4Ω minimum; 87dB anechoic vs 89dB in-room; 10–90W suggested amp / 60W program. The program rating is not a continuous damage limit. Ordinary Canadian pair asks ~CA$699. |
| Triangle Borea BR03 (passive) | 8Ω nominal, 4.2Ω actual minimum, 90dB/1W/m manufacturer basis, 46Hz–22kHz ±3dB. Current maker website reports 100W handling; an older Triangle technical sheet states 90W RMS. Therefore do **not** import one unconditional speakerPowerNominal number for amplifier headroom calculations until revision-specific evidence resolves the conflict. Ordinary CA pair asks ~CA$599; not the powered BR03 CONNECT. |
| Q Acoustics 3030i (original) | 6Ω average / 4Ω minimum, 88dB/2.83V/1m, 25–75W recommended stereo amplifier, not continuous speaker handling; different from 3030c. No representative regional pair price established, so unknown remains unknown. |
| Klipsch RP-600M II | 100W continuous / 400W peak manufacturer handling; maker says 8Ω **compatible** without verified nominal/minimum load. Its 94.5dB sensitivity is in-room/half-space, not anechoic. Do not fill `values.load` or `values.sensitivity` using those non-equivalent claims. |
| AKG K371 | Original wired 32Ω closed-back; 114dB SPL/V at 1kHz; selection as *owned* equipment, not an automatic buy recommendation. |
| FiiO FT1 | Original wired 32Ω closed-back; 113dB/V at 1kHz, equivalent separate 98dB/mW basis; different from FT1 Pro, never assume direct headphone compatibility with a line-level DAC. |

**Safety fix identified by full regression:** When an amplifier has an *explicit manufacturer speaker-load floor* (e.g. Yamaha R-S202's 8Ω nominal minimum), a speaker whose nominal impedance is unverified is excluded from that specific pairing's recommendations instead of passed through with a potentially overlooked warning. That does not ban the speaker from discovery with other amps, and missing evidence never becomes a made-up numeric value. This is especially relevant to the Klipsch “8Ω compatible” wording.

**Experience and prices:** Added linked original editorial paraphrases of model-specific independent reviews and contrasted firsthand owner accounts for Triangle BR03, Q Acoustics 3030i, Klipsch RP-600M II. New CA$449/699/599 prices are supported by at least two distinct independent seller/manufacturer domains and are **normal advertised stereo-pair price observations**, not lowest clearance, final transaction price, current in-stock guarantee, or a statistical national mean. US/UK/AU/EU amounts remain unverified for these models. No customer quotes, restricted measurement charts, scraped datasets or invented preference scores are republished.

**Test plan/results:** `node --check system-builder/*.mjs` (run per file), `node --test tests/system-builder-catalog-batch12.test.mjs` and the complete `node --test tests/*.test.mjs` passed **236/236** after adjusting two obsolete count tests and fixing the previously exposed unknown-load hard gate. Small-screen live browser, keyboard and current head GitHub Actions / Cloudflare preview remain separate release checks. Feature branch only; draft PR #1 stays unmerged. Do not modify the original System Check calculations or auto-release to production.

**Batch 12 final verification:** Following the historical BR03 90/100W rating conflict correction and symmetrical unknown-speaker-load gate on the owned-speaker → candidate-amplifier route, the final branch passed **237/237 tests** and all system-builder `.mjs` syntax checks. In-browser Chromium checks at 320, 390 and 768 px validated named owned PSB P3, Q Acoustics 3030i, AKG K371, FiiO FT1, owned A-720 budget discovery, explicit Yamaha R-S202 exclusion of unverified Klipsch impedance, and the inverse Klipsch-owned caution. **7/7** final scenario checks passed with the final Klipsch retest, no page JavaScript errors or horizontal overflow. Final source head at this checkpoint: `084de8bf186062ab21d393c99c9f95db0cb14d7e`. GitHub Actions latest-head job status and screen-reader accessibility remain separate validation work. No merge to production.

## v1.2 preview · Budget first and evergreen used amplifier watchlist (2026-11-13)

**Starting with nothing:** Added six new priced Canadian Edifier powered stereo pairs/variants (R1280T/DB/DBs, R1700BTs, MR3, M60), two priced Koss wired headphone starting points (KSC75, original Porta Pro), and one conditional complete compact passive amp/speaker combo (Fosi BT20A Pro 32V/5A + Polk Monitor XT15). List prices are observed Canadian **manufacturer/dealer asking references**, not a median paid or guaranteed available current stock. Known listed components (CA$438.99 for the passive example) omit relevant shipping, source, stands, cabling, tax and service. The passive pairing explicitly warns about the speaker's 4.1 Ω minimum and missing comparable amplifier clean RMS performance. Removed the old Yamaha R-S202 + PSB Alpha P3 pairing from the example catalog due to impedance concerns.

**Owned gear:** Added Fosi BT20A Pro, Fosi V3 Stereo and AIYIMA A07 MAX Stereo as source-checked Builder-only amplifier identities, and Fluance SX6-BK as a source-checked passive speaker identity with no invented Canadian market price. Also added the two Koss headphones as exact owned-gear identities. The existing 130 System Check records are unchanged. The Builder now has **146 selectable owned component identities** (130 original + 9 Builder-only passive + 4 Builder-only headphones + 3 Builder-only amplifiers), plus six new powered stereo complete systems. All mini-amp maximum watt marketing is explicitly excluded from certified continuous power. The illustrative complete system set is **19 named examples** after removing two obsolete/weak combinations and adding nine new starts.

**Used products:** Replaced automatic vintage bundled purchase examples with a separate **collapsed, optional evergreen watchlist** of eight manufacturer-manual-linked stereo amplifier models: Yamaha RX-497, RX-596, A-S301, NAD C 316BEE V2, Denon PMA-600NE, Onkyo A-9010, Cambridge Audio Topaz AM10, Yamaha R-S202. No model carries a current individual classified, a declared second-hand typical asking price or a guaranteed in-stock claim. Each model gives its likely use and what to check (regional voltage, load restrictions, noisy controls, service history, relays, working demo). This section appears only when used equipment is allowed and the listening route is mains home/passive stereo. The old used RX-485/Titan new-system bundle was retired, and historical used speaker asking-price snippets are no longer shown as buyer-facing recommendations, even though dated historic research remains stored with evidence labels in research-only price files.

**QA:** All `system-builder/*.mjs` syntax checks passed; the full automated Node suite **249/249 passed** at code commit `bc8375a4d478791c2aa0f34a6b2c9781a21f026c`. **9/9 initial** real browser cases covered $100-$450 budgets, source connectivity and used opt-in; after removing historical used classified price display, **4/4 final browser cases passed** with zero JS errors or horizontal overflow at 320/390/768. Full automated tests are not the same as screen-reader accessibility or a production release. Do not merge the draft preview branch without user approval.

Private research handoff: https://github.com/thesoundquestion/research/blob/main/SYSTEM_BUILDER_BUDGET_AND_USED_AMP_WATCHLIST_BATCH_13_2026_11_13.md

## 2026-11-13: high-sensitivity party speaker policy

- Choosing **I just wanna party, man!** now changes passive speaker ordering, not just the descriptive label. The shortlist favors explicitly documented high-efficiency, larger high-output candidates already present in the read-only System Check library: Cerwin-Vega XLS-215 (95.3 dB), XLS-15 (92.3 dB), XLS-12 (90.8 dB), with compact horn-speaker options as conditional fallbacks. These three sensitivity references are manufacturer-reported 1 W at 3.28 ft; there is **no inferred clean-maximum-SPL**.
- A user keeping an amplifier sees party-oriented speaker-only candidates subject to that amplifier's existing nominal-load, minimum-load and pricing gates. A 6 Ω XLS tower does **not** become eligible for an 8 Ω-only Yamaha R-S202 merely because it is efficient. Existing equipment is never silently replaced.
- With no owned equipment, the **open** party route still shows self-powered/PA choices first and then a distinct, unpriced high-efficiency passive-speaker research list for mains-powered setups. Explicit **passive separates + party** uses conditional passive concepts listing the missing amplifier, source and cables, not the generic compact bookshelf complete-system examples.
- The source-only ownership pathway also uses party-specific passive concepts when explicitly selected, retaining the source. Used-only vintage products are not converted into a current used-listing recommendation.
- Sensitivity at 2.83 V can be approximately power-normalized only with a documented nominal impedance and suitable measurement convention. Manufacturer room/half-space Klipsch figures are flagged as **not directly comparable**, not promoted by the headline number. Peak power-handling figures are not continuous output or a noise-safe event SPL rating. A full clean-output recommendation still requires compression/distortion/headroom, venue coverage and amplifier load evidence.
- Tests in `tests/system-builder-party-speakers.test.mjs` cover selection priority, evidence basis, R-S202 restrictions, unpriced incomplete-path warnings, owned source retention, battery gating and unchanged non-party behavior. Feature-branch automated regression check passed **256/256** on [run 43427020524](https://github.com/thesoundquestion/website/actions/runs/43427020524), before this documentation-only addition. Production `main` remains unchanged.

## 2026-11-13: combination-aware recommendation policy

The Builder now uses `decision-context.mjs` to apply **primary goal → firm-budget evidence → high-output-distance and no-sub bass caveats → venue → native source connection → secondary editorial goals**, with the pre-existing battery, architecture and electrical incompatibility gates remaining absolute. This is **lexicographic prioritization**, not a fake numerical sound-quality score. Regional price evidence remains a partial component subtotal rather than a cheapest-listing or full-system estimate.

For party goals, an already-owned compatible stereo amplifier is no longer automatically treated as unusable just because the desired listening style is loud; explicit PA architecture and battery mandates still require an appropriate separate route. The results now expose an expandable explanation of how combined answers affect suggestions, with candidate-specific source/venue/secondary-goal notes under each product's details.

The current rules, example combinations, non-implemented measurement gates and follow-on research are documented in [INPUT_INTERACTIONS_POLICY_2026_11_13.md](./INPUT_INTERACTIONS_POLICY_2026_11_13.md). Regression: [GitHub Actions run 43428427642](https://github.com/thesoundquestion/website/actions/runs/43428427642) passed **266/266 Node tests** at the documented feature-branch commit, including syntax checks. Production `main` is unchanged; UI/device and Cloudflare deployment review are still required before merging.

## 2026-11-13 · Stereo with one subwoofer

Choose **I want to add a subwoofer / 2.1** to see the parts list for your source. **Edifier R1280DBs + T5** uses the speakers’ sub output. **Kanto ORA + T5** includes a USB-C data lead and uses the original ORA’s automatic 100 Hz crossover. **WiiM Amp + Polk XT15 or Q Acoustics 3010i + T5** gives analog, optical, HDMI ARC and Bluetooth options and uses the original WiiM Amp’s selectable routing. Review package contents and exact versions before updating `stereo-subwoofer-examples.mjs`.

The firmware or manual must support the way the main speakers are filtered. The Edifier manual confirms bass reduction with a connected sub and gives no cutoff. Use the documented ORA or WiiM path for a specified high-pass. The Builder includes the stereo-only Edifier or ORA option alongside the corresponding 2.1 setup where applicable. Selection still checks the venue, source and listening level.

Choose an owned R1280DBs or original ORA in the speaker list to keep its built-in amplifier. An owned WiiM Amp or North American Denon AVR-S650H can also get a subwoofer connection path. If buying a sub, the price shown for the addition covers only the sub and its listed cable. Reuse an owned sub when it has the appropriate input. Used model leads link to manufacturer documentation and carry no classified offers or prices.

Run `node --test tests/system-builder-stereo-subwoofer.test.mjs` for regional price, routing, source and reuse checks. The full site suite runs with `node --test tests/*.test.mjs`. See the [private 2.1 research handoff](https://github.com/thesoundquestion/research/blob/main/SYSTEM_BUILDER_STEREO_SUBWOOFER_RESEARCH_BATCH_14_2026_11_13.md).


## Production integration note (13 November 2026)

Prepared for production from the latest main through an independent branch, preserving newer Decoder lessons. Navigation, homepage, System Check and Compare My Gear link to the Builder. Node and syntax checks are release gates. Builder does not replace the validated System Check headroom model.

**Catalog coverage:** System Check has 59 speakers, 42 amplifiers, 19 sources and 10 headphones (130 total). Builder reads these but supplements them with 9 passive speakers, 4 amplifiers/receivers, 4 headphones and powered speaker examples. These identities are not automatically inserted into System Check when comparable ratings are absent; powered PA and headphone devices require separate evaluations. See CATALOG_COVERAGE_2026_11_13.md.


### Headphone / IEM amplifier choice (2026-11-20 draft)

The Listening Builder asks **Would you also like a headphone amplifier?** on the headphone intent and on any manually selected headphone-first system route. The user chooses Yes, No or Not sure, then can specify the playback-source output. **Yes** includes a named DAC/headphone amp or analogue-only headphone amp only when a manufacturer-linked catalogue record supports the source path: FiiO Q11 for USB phone/tablet, FiiO K11 for USB computer, and JDS Labs Atom Amp 2 for a genuine RCA line output. If the user only identifies a headphone socket or unknown source, the report explains what must be established instead of pretending an amp is automatically compatible. Each suggestion includes "How will this setup work?" with USB digital conversion or RCA line-level wiring, headphone-output plugs, noise/gain checks, and explicit exclusion of the added amp's unverified local price from headphone-only subtotals. **No** does not add a separate amp and notes when line-only/USB-only outputs still require a suitable headphone-output device. **Not sure** offers an evidence-first drive/noise checklist before buying. Nothing asserts a headphone electrical match from impedance or brand alone. Changing tasks discards hidden headphone-amp purchase preferences. Unit and desktop/mobile browser smoke tests cover the three choices.

### Headphone electronics in visible results (2026-11-20)

Two required task-level questions now ask whether the listener would like a headphone amplifier **and** whether they want no DAC, a standalone DAC, one combined DAC/headphone amplifier, or help choosing. A combined unit automatically selects Yes for the amplifier; changing the amplifier to No clears the incompatible combo option. Both questions disappear for speaker-only routes. Source context determines a real signal chain: analogue RCA line out -> JDS Labs Atom Amp 2 (with documented analogue amplifier alternatives); USB computer -> FiiO K11 DAC/amp, or separate Schiit Modi+ standalone DAC -> JDS Labs Atom Amp 2; USB phone/tablet -> FiiO Q11 combo when source compatibility is confirmed. A standalone DAC does not drive wired headphones and its report explicitly requires an existing suitable downstream headphone amplifier. USB-only source with amplifier-only choice cannot claim a native connection. The report renders electronics in distinct **visible model recommendation cards** with manufacturer documentation, alternative electronics, and unpriced-equipment notes, as well as listing the selected electronics on each headphone recommendation card. No new device counts toward the quoted headphone-only subtotal until a current sourced price exists. Use the manufacturer links, not inferred device capabilities, and preserve truthful uncertainty when the user does not specify a usable source. This route has unit and desktop/mobile browser smoke tests.


### Evidence-grounded alternative comparisons shown on the main result (2026-11-20)

Every shortlist alternative now has an explicit **Compared with [primary choice]** comparison visible directly after the primary recommendation, before the closed **Alternative setups** disclosure. Each comparison states what changes, when the visitor may prefer that change, and an actual trade-off or verification step. The detailed alternative cards repeat the paired comparison at the top, outside their technical details. Compare across passive speakers/amplifiers, powered stereo systems, studio monitors, party/PA, headphones/IEMs, DACs/combos, complete replacements to owned gear and subwoofer setups. Electronics alternatives use their documented functional roles and connections, not invented DAC timbre. Identical headphone form factors may differ in comfort/tuning and any *comparable* manufacturer impedance/sensitivity figures; compare sensitivity only where reference units match. Speaker sensitivity, box size, brand, watts and price must never be represented as proven superiority or clean output. Speaker/sub crossover statements must be supported by the existing documented plans. Dedicated main-result notes also compare optional sealed versus ported subwoofer choices; closed disclosures remain available only for more detailed wiring/source verification. Regression tests protect initial visibility, differentiated factual explanations and all equipment families.


### Real listening impressions in alternative comparisons (2026-11-20)

In addition to the objective connection and headroom differences, the main results now show short, sourced **How the sound may differ** summaries between alternate speaker/headphone models. The descriptions are pulled from exact-model, manually reviewed independent listening reports and existing owner discussions, including frank disagreement about bass punch or treble emphasis. The summaries are speculative listening expectations, not measurements, averaged ratings, sentiment percentages or guaranteed traits. Display the source links without requiring the user to expand Alternative setups. When two chains share identical speakers/headphones and change only the DAC/amp, never manufacture a transducer tonal comparison. Where only the alternative has reviewed impressions, explain its reported character without inventing the unknown baseline. Manufacturer-only marketing is not promoted to independent listener consensus. Newly added headphone reviews cover FiiO FT1, AKG K371, Grado SR60x/SR80x, Koss KSC75/Porta Pro, ATH-M50x, and Sennheiser HD 560S/600.


### Compact main-screen comparisons and primary sound profile (2026-11-20)

The first choice now displays a short, source-backed **Sound character · listener impressions** block in the visible recommendation card. No more hiding it in the technical-details disclosure. If verified exact-model listening impressions are unavailable, the first card says so briefly without inventing a tonal character. Every visible secondary recommendation now gets at most two short lines: **Compared with [first choice]** (one practical/technical change) and **Sound** (one short attributed impression where genuine model evidence exists), with small review links. Detailed uncertainty, numeric rating conditions, verification and wiring stay under the existing optional setup details. The visible alternatives no longer repeat three labelled paragraphs, a long tonal biography or blanket caution text. Applies to headphone, speaker, amp, PA, active/passive and full-system routes.


### One alternative per visible card (2026-11-20)

Remove the redundant **Alternative setups** mega-dropdown and second product list. The main recommendation stays prominent. Each alternative appears **once** in the main visible comparison list with a short relative note, its own review sources, and a small **Connections, headroom & full specifications** disclosure containing its model-specific setup, headroom and source/price verification. No separate full-card menu repeats the same products. Reused/owned equipment replacement comparisons follow the same pattern, with distinct keep-or-replace criteria available separately. Extra event-speaker research and powered monitor catalogue entries remain separate research sections because they are not duplicates of the main shortlist. Maintain mobile/desktop keyboard access, preserve the initial results scroll target and never discard full technical verification.
