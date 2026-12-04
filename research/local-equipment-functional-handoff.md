# Current recovery instructions for draft PR 51

Read **BUILDER_RECOVERY.json** on main in the private TSQ research repository before doing any work. It records the exact website SHA independently of this branch, the last validated catalogue, the identity ledger, reviewed sources, pending operations and the next action. Compare it with the live PR head and bridge receipts before resuming. If interrupted between a website push and manifest update, reconcile that gap first. Never dispatch a second job on the strength of a missing receipt.

Use [the reconciliation ledger](local-equipment-reconciliation-2026-12-02.json) for current per-model admission status. Save independent source checkpoints every 5–10 reviews or sooner. Reserve jobs in the private manifest before launch and update it on results. Keep partial work isolated. Only validated changes may enter catalogue mirrors. All existing review and release restrictions continue.

The dated and sequential entries below describe earlier checkpoints. Their counts and next actions are historical.

# Local equipment integration on draft PR 51

Resume from the remote draft head. The admission ledger in this directory lists all 339 identities, with 48 of 302 new candidates admitted, 254 pending, four existing matches and 33 holds. Canonical catalogue size is 284. Prior comparison-only decisions remain the default for general-purpose calculations. A limited, exact-model permission for an owned-equipment check is tracked separately from admission and shopping eligibility.

## Owned headphone checks, first eight

The reviewed source record fingerprints and allowed uses are in equipment/headphone-use-reviews.mjs. The permanent equipment entry ledger maps each fingerprint to its model-specific sources and claims. Six headphones qualify for an illustrative electrical demand using nominal load and an explicit sensitivity reference. The HD 6XX (1 V with no RMS condition in the saved source) and Edition XS (sensitivity reference missing) qualify for a nominal-load comparison only. No general-purpose preset, product recommendation or shopping price is added. A matching amplifier test load does not confirm a cable, available clean level or safe listening time.

Validated locally with 38 passing tests across owned-headphone qualification, the headphone chain checker and community integration. Base c5857e6d286615e6d282bfd745a068612e973512 had successful browser/audit jobs and a failed full-suite lesson-tutor concurrent-reservation test (run 46981174675). Use git log for the exact commit containing this checkpoint. Next: extend the scoped review to the seven remaining admitted headphones, then verify a real Builder-to-System Check handoff on desktop and mobile. Remaining additions and holds stay in local-equipment-reconciliation-2026-12-02.json.

## Owned headphone checks, remaining seven and System Check

All 15 admitted headphones are now reviewed for matching an amplifier rating at the published nominal load. Eight qualify for the illustrative electrical-demand calculation. Seven remain load-only (HD 650 and HD 6XX lack an explicit RMS reference in the saved claims, four manufacturer sensitivity references are unspecified, and ATH-R70x has conflicting values). Connector compatibility stays conditional without a reviewed cable-to-socket match. The Listening Builder now transfers both exact IDs to an editable headphone check in System Check. Changing the selection recalculates the result. The existing specialist goal Builder uses the same chain engine.

First checkpoint e2b0af5f9bdfa76528bdb2b23cef0358fea97963. Second checkpoint: local full suite 1,168/1,168, including 45 focused checks. Static packaging passed with both new modules present. An actual desktop/mobile transfer test is in tests/community-browser-smoke.mjs; consult this commit's Actions results for execution status. Next category: remaining separate phono preamps from the private intake, using model-specific MM/MC routing and separate regional cost gates. No new shopping approvals or price quotes.

## Eight phono preamps admitted to the Vinyl Builder

Previous verified head 574ee47a91633408d486a8adb2a697a3abe62189 (tree 6dd5d3f1b2b812f8cf405a8ba11644aaef9a9017) passed GitHub Actions, including the new exact headphone handoff on desktop and mobile. All eight remaining separate phono preamps are in research/reviewed-phono-stages-2026-12-02.json with their individual primary evidence, revision and loading notes. The Trigon documents disagree on starting capacitance. That field stays unknown. MM wiring is supported. A changed cartridge, MC loading, gain headroom, package contents and a complete purchase total require separate checks.

Catalogue 292, 56/302 newly admitted, four previous matches, 246 pending, 33 held. The eight new records support comparisons and an actual Vinyl Builder signal route. Fresh prices and newly certified shopping recommendations for these eight: zero in all five markets. The previous 284 normalized records and legacy and price projections were preserved. Eight dedicated scenarios each verify a working route, wrong input, passive-speaker block, unknown cartridge, exact comparison handoff and missing local prices. Full local suite 1,176/1,176. Separate source, entry, certification and static package checks passed. The generator was rerun after a partial attempt and a completed run. Source-only desktop/mobile CI now also clicks a new phono stage through to its exact Compare selection. Run node scripts/admit-reviewed-phono-stages.mjs from an isolated checkout to regenerate this batch. Next: qualify factory turntables and supported speaker destinations, then continue pending categories.

## Factory RT85 and four powered speaker destinations

Eight-stage admission commit 70b5820c58b728052579fc3447e040494b6031a3 was verified at tree 8812a061c9548e44734d343a343c14db4a1007b3. Its GitHub equipment and desktop/mobile jobs passed. The sole full-CI failure repeated the lesson-tutor test's 100-tick readiness race. The fixture now waits for both provider calls to begin, with the same quota assertions and a bounded test timeout. No tutor runtime changes.

The RT85W factory Ortofon 2M Blue can now be routed through a separate phono stage to R1700BTs, R1280Ts, R1280DBs or ORA4. Select the installed cartridge and use a line input. Direct PHONO-to-LINE and LINE-to-PHONO paths are blocked. Subwoofer Check and the Listening Builder distinguish the original Kanto ORA's 100 Hz crossover from the ORA4's 80 Hz crossover. The manufacturer's ORA/ORA4 manual p. 8 documents the RCA subwoofer lead (https://www.richersounds.com/content/product_files/ORA_ORA4_EngManual_2024_08_01linear.pdf#page=8). The new route tests and the full local suite passed, 1,181/1,181. Next: reference-deck admissions. For all 339 identities the private equipment-intake-2026-12-02/reviewed-local-fields-and-exceptions.json now preserves the local inherited fields, source locators, held-model limitations and next actions. Verified private commit e02790569b1a6bd955ec6a1d91d73c8073c45ea9.

## Reference-deck admissions (continuation after Work cutoff)

Eight additional intake identities admitted; 300 canonical records, 64/302 admissions, 238 pending, four previous matches, 33 held. Factory wired MM routes for AT-LP60XBT, AT-LPW40WN, Sony PS-LX310BT, Fluance RT80 and RT83; Rega Planar 1/2 and Technics SL-1200MK7 comparison-only (output or installed cartridge unresolved). Exact manufacturer claims stored in reviewed-reference-decks-2026-12-02.json. Run node scripts/admit-reviewed-reference-decks.mjs in an isolated checkout. All prior 292 records unchanged; no shopping or regional price approvals. Actual full local suite 1189/1189 after regenerating checkout-local tutor-bank line endings; no intended tutor edits. Entry, source and certification gates passed. Next: remaining 12 turntable identities or priority audio interfaces/receivers. No production merge or Cloudflare deployment.


## Bulk intake: eleven turntables and nine recording interfaces

Twenty additional intake identities admitted, 320 canonical records, 84/302 admissions (62 comparison-only, 13 vinyl-route, 9 recording-capacity), 218 pending, four previous matches, 33 held. Eleven additional turntables support exact comparisons; installed cartridge, regional configuration or output remains conditional, so no automatic vinyl route. Nine interfaces support owned-equipment recording-capacity checks in Creating Builder/System Check; new scope explicitly excluded from automatic shopping examples. SSL 2 is the original MK I, not MK II; SSL 2+ and Debut Carbon Esprit SB remain pending exact-variant review. ADAT channel counts depend on expansion and rate, and additional line inputs do not equal mic preamps. Source evidence and constraints saved in research/reviewed-bulk-intake-2026-12-02.json; restartable script scripts/admit-reviewed-bulk-intake.mjs verified by rerun. Previous 300 normalized records and legacy/price projections unchanged. Full local suite 1210/1210, entry/certification/mirror checks passed. No new shopping approval or regional price. Next: unresolved variants, priority AV receivers, speakers and subwoofers. No production merge/deployment.

## Receiver, passive speaker and subwoofer comparison intake

Six exact-model additions: Denon AVR-X3800H, Onkyo TX-RZ50, DALI Spektor 2, SVS PB-1000 Pro, Edifier T5 and REL T/5x. Catalogue 326; 90/302 admissions, 212 pending, four existing matches, 33 held. All six comparison-only. Distinguish receiver two-channel ratings from one-channel high-distortion figures; DALI nominal impedance is not a minimum; T5 range has no tolerance; REL extension is -6 dB, not +/-3 dB. No new automatic wiring, purchasing, acoustic output or regional-price approvals. Model-specific primary-source evidence, exact comparison regressions, entry/certification ledger and restartable generator are included. Existing 320 normalized records and legacy/price projections unchanged. Beginner-facing notes give practical next steps without asserting a required purchase. Automated comparison tests pass; new desktop/mobile output-state review remains pending CI/manual review. Next: continue pending receiver/speaker/subwoofer categories, then separately qualify safe owned routes. No production merge/deploy.

## Large receiver/speaker/subwoofer comparison batch 2

Nineteen additions: 12 receivers, 3 passive speakers and 4 subwoofers; 345 canonical, 109/302 admissions, 193 pending, 4 existing matches, 33 held. Manifest research/reviewed-receiver-speaker-sub-batch2-2026-12-02.json and restartable generator scripts/admit-reviewed-receiver-speaker-sub-batch2.mjs. Source-specific front stereo test conditions retained, not all-channel output; CINEMA 40 and X3500H manual values take precedence over different product-page THD headings. Triangle BR02 has a published 3.6-ohm minimum; Paradigm compatible-with-8-ohms is not a measured minimum. Polk T50 conflicting sensitivity/load figures withheld; Polk XT12 50 W continuous vs 100 W peak/marketing distinguished. Klipsch RP-1200SW acoustic output lacks test distance; REL -6 dB is not +/-3 dB. No newly certified shopping, automated headroom or wiring approvals. Default comparison notes explain what to check with existing gear, without implying a purchase. New exact comparison tests pass; manual desktop/mobile output-state review remains outstanding. Previous 326 records and legacy and price projections unchanged. No production merge/deploy.


## Bulk intake 3 via TSQBridge

Sixteen exact comparison-only additions, 361 canonical, 125/302 admitted, 177 pending, four existing matches, 33 held. Four receivers, seven passive speakers, five powered speakers. Kanto YU4/YU6 first-generation power ratings retained separately from second-generation. Onkyo both-channel test retained despite table heading; Yamaha RX-A670 North American conditions only; Wharfedale 220 4.1 ohm minimum. No automatic compatibility, purchasing, price or headroom approval. All earlier records and legacy/price projections preserved. Beginner-facing practical notes; manual desktop/mobile output-state review pending. Restartable manifest and generator committed. No production merge/deploy.


## Bulk intake 4 via TSQBridge

16 comparison-only additions; 377 canonical, 141/302 admitted, 161 pending, four matches, 33 holds. Primary manufacturer product tables and original Onkyo/Kanto manual pages visually checked. R2750DB and S880DB original versus MKII distinguished; ADAM pair SPL not single monitor output; Kanto ORA is not ORA4; Wharfedale 12.3i minimum 5 ohms. No automatic pairing, price or headroom approvals. Previous records unchanged by generator guard; manual desktop/mobile output-state review outstanding. No production merge/deploy.


## Bulk intake 5 via TSQBridge

18 comparison-only additions; 395 canonical, 159/302 admitted, 143 pending, four existing matches, 33 holds. Eleven amps/receivers, three cartridges, four passive speakers. Cambridge AXA25 8-ohm-only manufacturer restriction and power-only USB retained; Fosi maximum ratings not treated as continuous; AT-VM740xML and 745xML separate output and cantilever; ELAC Carina exact BS243.4 and 4.8-ohm minimum. Manufacturer manual PDFs visually checked where cited. No automatic pairing, shopping, price or headroom approvals; manual desktop/mobile review outstanding. Prior records unchanged by generator guard. No production merge/deploy.


## Passive speaker intake 6, December 3

Five exact comparisons bring the draft to 400 canonical records and 164/302 admissions. There are 138 pending, four matches and 33 holds. See reviewed-passive-batch6-2026-12-03.json, scripts/admit-reviewed-passive-batch6.mjs and the matching test. The KEF centre dips to 3.2 ohms. The ES10 has conflicting sensitivity, response and crossover figures, so those values remain unknown. JBL uses a −6 dB limit. No shopping, wiring, pairing, price or acoustic headroom approval. Model-level comparison tests cover known and missing figures. Manual desktop/mobile output review remains open. See the private recovery manifest for the exact push, receipts, CI and next action.


## Speaker intake 7, December 3

Eleven comparison-only entries bring the draft to 411 canonical, 175/302 admitted, 127 pending, four matches and 33 holds. Five passive models include a studio monitor. Six internally amplified products include a wireless speaker and a 2.1 set. See reviewed-speakers-batch7-2026-12-03.json and scripts/admit-reviewed-speakers-batch7.mjs. The comparison checks cover missing minimum loads, sensitivity references, conditional inputs and practical model notes. The Era 100 analogue adapter is separate, the Ruark sub output is full range, and the Micca requires a 4-ohm capable amplifier. No new automatic pairing, headroom, wiring, shopping or price approval. Manual desktop/mobile editorial review remains open. Read the private recovery manifest for exact CI and receipts.


## Microphone intake 8, December 3

Eight comparisons bring the draft to 419 canonical, 183/302 admitted, 119 pending, four matches and 33 separate holds. The intake manufacturer link identifies the MD 441-U. The NT1-A needs phantom power, but sources differ on whether 48 V is mandatory. Its yes/no field remains unknown and the power note explains why. Loud-source figures stay attached to distortion and pad conditions to avoid ranking unlike tests. See reviewed-microphones-batch8-2026-12-03.json and scripts/admit-reviewed-microphones-batch8.mjs. Model-level comparisons test uncertainty, output and scope. Manual desktop/mobile review and separate functional qualification remain open. No automatic pairing, gain, power setting, price or shopping approval. See the private recovery manifest for exact push, receipts and CI.


## Source intake 9, December 3

Eleven source comparisons bring the draft to 430 canonical, 194/302 admitted, 108 pending, four matches and 33 separate holds. Preserve output direction, measurement conditions and explicit unknowns. Merak preliminary manufacturer evidence is marked as such. No routing, gain, headphone drive, price or shopping approval. Manual desktop/mobile review and separate functional qualification remain open. See the private recovery manifest for exact receipts and CI.


## IEM intake 10, December 3

Six comparison-only IEMs: 436 canonical, 200/302 admitted, 102 pending, four matches, 33 separate holds. Sensitivity reference mismatch and unspecified S12 Pro reference explicitly tested; no listening level, power, pairing or shopping approval. Manual review and functional qualification remain open. See private recovery manifest.


## Headphone intake 11, December 3

Five listening comparisons: 441 canonical, 205/302 admitted, 97 pending, four matches, 33 separate holds. Castor bass variant impedance range retained rather than a fabricated nominal value; exact 2021 LCD-X ratings unverified, current table contextual only. No microphone wiring, pairing, power, shopping or price approval. Manual review and functional qualification remain open.


## Headphone amplifier intake 12, December 3

Five comparison-only DAC/headphone amplifiers: 446 canonical, 210/302 admitted, 92 pending, four matches, 33 separate holds. Output path and distortion conditions retained; incomplete power ratings contextual only. No pairing, listening level, power calculation, shopping or price approval. Manual review and functional qualification remain open.


## Headphone amplifier intake 13, December 3

Six comparison-only DAC/headphone amplifiers: 452 canonical, 216/302 admitted, 86 pending, four matches and 33 separate holds. Topping jack-specific power ratings preserve distortion and test conditions; SMSL path/threshold unknown, structured ratings withheld. No automatic pairing, listening level, power, price or shopping approval. Manual browser and functional review open.


## Integrated amplifier intake 14, December 3

Five comparison-only integrated amplifiers: 457 canonical, 221/302 admitted, 81 pending, four matches and 33 separate holds. Maximum versus RMS claims and separate distortion conditions retained. HTA100 and HTA100BT distinct. No pairing, headroom, wiring, price or shopping approval. Manual browser and functional review open.


## Stereo amplifier intake 15, December 3

Six comparison-only stereo amplifiers and receivers: 463 canonical, 227/302 admitted, 75 pending, four matches and 33 separate holds. Original CA-1000 service manual resolves Class A rating; AX-592 source recovered; SR4320 headline withheld from structured power. No automatic pairing, wiring, headroom, price or shopping approval. Manual inspection deferred to final intake review.


## Mixed intake 16, December 3

Seven comparison-only records: 470 canonical, 234/302 admitted, 68 pending, four matches and 33 separate holds. Five speakers, one DAC and one subwoofer; actual minimum impedance versus nominal, in-room response versus tolerance, original generations and conditional source levels retained. No pairing, routing, headroom, price or shopping approval. Manual inspection final stage.


## Existing-evidence intake 17, December 3

Ten comparison-only records: 480 canonical, 244/302 admitted, 58 pending, four matches, 33 separate holds. Seven passive/centre speakers, two subwoofers and one CD player. Reused prior source-review records and original Dec 2 evidence; Pioneer PDF text retrieved but screenshot unavailable, sensitivity basis and other incomplete conditions withheld. No automatic pairing, routing, headroom, price or shopping approval. Manual inspection final stage.


## Recovered original research intake 18, December 3

18 comparison-only records: 498 canonical, 262/302 admitted, 40 pending, four matches, 33 separate holds. Original recovered field records used; source-specific checks confirm retained facts and withhold unverified connector, tolerance, regional or power assumptions. No pairing, routing, headroom, price or shopping approval. Manual inspection final stage.


## Recovered receiver intake 19, December 3

Three comparison-only receivers: 501 canonical, 265/302 admitted, 37 pending, four matches and 33 separate holds. Preserve historical power conditions and unresolved Marantz table alignment. No safe-load, acoustic output, wiring, price or shopping approval. Manual and functional reviews remain open.


## Source intake 20, December 3

Four comparison-only source records: 505 canonical, 269/302 admitted, 33 pending, four matches and 33 separate holds. P3 is a line preamp, not speaker amplification; original PL200 revision and Denon SACD output caveat retained; Sony output evidence limited. No automatic routing, power, price or shopping approval. Manual and functional reviews open.


## Speaker intake 21, December 3

Four comparison-only speaker records: 509 canonical, 273/302 admitted, 29 pending, four matches and 33 separate holds. Original 685 revision, OSD incomplete SPL conditions, Newton M50 unknown sensitivity, AV40 powered pair topology retained. No pairing, acoustic output, wiring, price or shopping approval. Manual and functional reviews open.


## Consolidated mixed intake 22, December 3

Twelve comparison-only records: 521 canonical, 285/302 admitted, 17 pending, four matches and 33 separate holds. Exact manufacturer manuals reused and targeted gaps checked. Unspecified power, headphone sensitivity and speaker load conditions remain unknown. No automatic pairing, wiring, output, purchasing or price approval. Manual and functional review open.


## Final consolidated intake 23, December 3

Twelve comparison-only records: 533 canonical, 297/302 admitted, five individually documented exceptions, four matches and 33 separate holds. TASCAM is comparison-only; count assertion updated from 8 to 9 mixers, actual routing and capacity qualification withheld. No pairing, wiring, purchasing or price approval. Manual and functional reviews open.

## Final Builder qualification, December 3, 2026

The admission ledger contains 297 admitted identities, four earlier matches, five documented exceptions and 33 separate holds. The canonical catalogue contains 533 records across 13 equipment categories. No new admission, evidence rewrite, pricing change or legacy projection change was needed for this pass.

Run `node scripts/audit-builder-qualification.mjs --matrix` beside the normal mirror, entry and certification gates. It uses the actual comparison and checker modules and prints the evidence URLs, applicable uses and certification fingerprint for each admitted identity. The exhaustive comparison sweep exercised 24,807 same-category pairs, including self-pairs for every model and the single sound-card record. It checked all 569,148 value cells for explicit unknowns and malformed output. The entry and certification gates found zero unresolved fingerprint reviews. The audit reconciled 338 scoped catalogue certifications and 195 unchanged legacy entries with the risk register.

| Pathway | Qualified software behaviour and scope | Withheld or conditional |
| --- | --- | --- |
| Compare and equipment discovery | All 533 records render stored facts, conditions and explicit unknowns. Nineteen public choices include four classic comparisons and 15 catalogue views. Evidence remains tied to exact records. | Comparison cannot establish system compatibility, independent measurements, listening preference or a price-based ranking. |
| Listening Builder and passive System Check | Existing owned and new-system paths, input role checks, source matching, passive load safeguards, listening-distance estimates and model-specific handoffs. Covered by the existing 17,116-scenario release matrix, full regressions and packaged browser checks. Separately verified that 206 comparison-only legacy-adapter projections withheld numeric inputs and power ratings. | Existing source-backed inputs retain their original scope. Unknown load, sensitivity basis, power conditions or connection data cannot qualify an unsupported calculation or recommendation. The estimates do not measure actual room output. |
| Owned headphones and headphone output | 3,337 load/output scenarios. Fifteen comparison records have a separate owned-use review. Seven provide load references only and eight also support an electrical-demand example. Power output stays tied to its published load and output path. | No unmatched-load extrapolation, unverified balanced-cable approval or safe-volume claim. An unknown sensitivity basis withholds a demand result. |
| Powered loudness | 36 scenarios across the four current model-specific evidence profiles. QSC K12.2 uses its published continuous and peak values. Kali LP-6 V2 and Yamaha DZR15 retain their peak-only tier. JBL 305P MkII keeps the published figures and withholds seat estimates. | JBL measurement distance is unconfirmed. The peak-only models have no qualified continuous rating. Other models need their own measurements, and user-entered ratings remain conditional estimates. |
| Subwoofer connection and bass routing | 189 combinations across eight documented output models, six documented input models and unlisted controls. Verified line-level routes, lead type, original ORA versus ORA4 crossover, and configurable full-range modes use the exact route evidence. | No unverified high-pass or wiring approval. Speaker-level routes, bridges and manually entered details require model-specific confirmation. |
| Vinyl Builder | 20,880 route scenarios. All 13 scoped admissions can participate in a documented route. The separately reviewed RT85 factory-cartridge route and known downstream receiving inputs retain their existing limits. Tested change-of-cartridge, line into phono, missing stage and passive-speaker branches. | Comparison-only decks and stages, unknown cartridges or settings, low-output moving-coil routing, and incomplete downstream connections remain conditional or blocked where the evidence requires it. A reported signal path does not establish cartridge loading or speaker safety. |
| Creating Builder and recording | 4,500 capture scenarios and 112 Creating Builder scope scenarios cover preamp counts, known and missing phantom requirements, connectors, USB channel counts, stereo mixes and separate-track requests. Nine reviewed interfaces qualify for owned capacity checks. Desktop and mobile covered each of the seven Creating goals and the podcast workflow. | A count alone cannot prove independent input routing, safe phantom switching, simultaneous tracks, software routing or hardware operation. Comparison-only mixers and interfaces receive no new shopping or recording approval. |
| Cost and ownership | Existing regional price projections and legacy data were preserved. Browser checks exercised dated vinyl subtotal, owned-item exclusion, a budget overrun and the existing recommendation and reuse flows. | Missing prices and accessories leave totals partial. Published and dated amounts are not live quotes or proof of budget fit. |

Desktop and mobile editorial inspection used 60 representative packaged states at 1365 px and 390 px, including every catalogue category, passive and powered speaker types, missing and unmatched sensitivity, variant-specific specs, mixer tracks versus microphone inputs, USB and line connection roles, vinyl and subwoofer routing, passive headroom and all Creating goals. Inspected rendered results and screenshots for readable hierarchy, warnings, optional detail, source links and mobile overflow. Wide comparison tables scroll inside their own focusable region.

Corrections retained published values while replacing internal labels in comparisons, using the actual sensitivity reference and suppressing empty or duplicate comparison sections. Unavailable comparison and powered checker links no longer substitute a different model. The powered estimator uses exact model labels and explicitly reviewed card names. The vinyl checker withholds confirmation for the two comparison-only phono stages, and the subwoofer checker describes the actual direction of a signal-level mismatch. Creating Builder leaves comparison-only equipment out of its shopping options and withholds wiring steps when the microphone output or recorder capacity is unsuitable. The packaged browser suite now checks the complete comparison inventory and currently displayed uncertainty messages.

The five exceptions remain in the reconciliation ledger. SSL 2+ revision is unresolved. Audio-Technica AT-VMN95ML is a replacement stylus and Audient EVO SP8 is an ADAT expansion preamp, both outside the current standalone categories. JBL 306P and ATC SCM12 lack exact model revisions. The original 33 holds remain outside the intake. See the live private recovery manifest for the verified final commit, validation receipts and CI status. This handoff is for draft owner review.

## Superseding product acceptance correction (2026-12-03)

The previous qualification above measured existing implemented behavior. It did not establish that a novice can assemble every essential component of a complete system. Owner found that the 15 existing cartridge records are not exposed as a normal exact-model selector, and the conditional vinyl planner assumes MM. Treat this as a confirmed release blocker, not an acceptable comparison-only limitation. The authoritative open/closed ledger is now `research/builder-product-acceptance.json`; process and acceptance rules are in `docs/BUILDER_PRODUCT_ACCEPTANCE.md`. Read both before resuming. No further broad catalogue expansion until core workflow defects are corrected. Do not report the Builder as qualified until each row has executable end-to-end coverage and the exact current candidate passes. Earlier scenario counts and passing catalogue gates do not close these items.

## Repeated missing R-S700 report — December 3

The owner again cannot find Yamaha R-S700 in the amp list. Verified exact legacy/amp/yamaha-r-s700 record in the 533-model draft; main has 197 records and no R-S700. The source menu already includes every amp-category entry, but the shared loader used force-cache and old static version keys. Revalidate the catalogue, bump Builder runtime URLs, and test full amplifier dropdown parity, exact R-S700 ratings, regional price reorder and reload. Do not claim the viewed preview has been updated without checking its actual revision. This remains open pending browser CI and owner-facing preview parity. No deployment authorized.

## Continued product acceptance repair

Prioritize the still-open vinyl chain. Exact passive speaker endpoint selection, quantity, ownership, source-backed nominal conflicts and selected-component cost/handoff added; cartridge model retained on deck changes and conditional result choice synchronized to primary picker. New tests exercise real PSB Alpha P5 and KEF R6 Meta, powered endpoint exclusion and reload. No qualification credit until actual CI passes. Latest visible green workflow predates the product gate (72e8e26); newer workflow results not yet returned. No deployment.

## December 4 Vinyl implementation

Use the private BUILDER_RECOVERY.json for the exact validated commit and test receipts. Manual components are tab-local and conditional. Never send a typed model name through a comparison link. The cartridge settings panel estimates reference voltage, compares available resistance and includes arm wiring in total capacitance when supplied. Check the applicable mode and overload limits separately. Matching package cartridges have no extra charge unless a replacement is requested. A known subtotal above budget triggers a warning even when other prices are missing.

Keep the workflow blocked. Verify all missing component choices, controller routing, accessory prices and return paths. Recheck actual mobile and desktop submissions before qualification. No deployment or inventory expansion.

## Vinyl component continuity and wiring

The bare-deck form lets the visitor choose an exact cartridge, receiving device, phono stage, volume controller and passive speakers. The candidate test walks a Technics SL-1200MK7 through an Alva Duo, Yamaha A-S301, an alternate line-controlled power amplifier and PSB Alpha P5 speakers. The browser checks component changes, fixed-output blocking, direct MM gain evidence, regional quote isolation, partial ownership, tab-local transfer and reset. The Carbon EVO's two factory cartridges require an exact package selection. Ownership and prices feed separate purchasing quantities. Used decks can have missing factory leads, and a price on a conditional route stays conditional. The Technics and Denon sources establish cartridge weight and tracking force within the listed ranges with the standard headshell. Clearance, alignment and resonance still need checking.

Validation and the exact commit are recorded in the private recovery manifest. Vinyl remains open pending further independent product acceptance, including wider integrated-stage and package-variant evidence.
