# Equipment ABX review · 10 December 2026

Development candidate based on c132746. No release, live scoring change, Worker change, new media, database write or deployment. The earlier preparation inventory remains historical. Use this record for current scope.

## Try the candidate

Run `node scripts/build-public-site.mjs` then `python scripts/preview-abx.py`. The launcher serves only site-dist on a random loopback port. The separate Windows review ZIP includes the built site and Start-ABX.cmd (Python 3). Extract it before running. Localhost and HTTPS support the digest check. Equipment playback works from the included files. Legacy remote sources still need network access. Preview scores stay private.

[Desktop player](review/1280.png) · [Mobile player](review/390.png) · [Test output](review/checks.txt) · [PCM matrix](../abx-equipment-pcm.csv) · [Switch errors](review/render-errors.txt)

## What changed

The original nine IDs and mode combinations remain in the default category. Amplifiers, DACs and Headphones add 21 pairs in nine topics. Choose the experiment and pair only when there is a choice. The original lesson opens on the right topic and first option, with the matching return link marked. The links use fixed curated pairs, independent of any custom settings in the sighted player.

All 21 support immediate Training feedback and private 10 or 20 round games. The shortlist's suggested grouping is retained as metadata. Listeners can repeat the same pair in any mode without an implied audibility ranking. Training follows the listed order. Longer games shuffle references and assign X independently. End practice unlocks settings. No new pair offers consent or sends answers. The existing four format combinations remain the only public entries on the canonical origin. EQ stays private. Mystery stays outside the catalogue and has no comparison links. Speaker, positioning and remaining candidates are deferred.

## Evidence and limits

* The [generator](../../scripts/validate-abx-equipment.py) reads only shortlisted IDs from the pinned inventory and checks the pinned Equipment catalogue. Run without flags to verify the registry and CSV, or use --write after reviewing a change. Requires FFmpeg/ffprobe, NumPy and SciPy. Keep assertions enabled. Bump IDs when audio, excerpt, conditions or gains change. Preserve past statistics.
* All 42 references matched SHA-256, bytes, stereo 44.1 kHz and 264600 or 529200 frames. Full-channel cross-correlation peaked at zero lag for each side. Every effective float pair differed. The CSV gives per-pair gains, channel-pooled RMS, A minus B RMS and a 4× interpolated peak estimate. No over was detected. This measures signal differences, without establishing listener thresholds.
* Exported matching is retained. Noise restores the original guitar level. Fixed-volume headroom keeps loss at peaks. The 1812 pair applies the shared reference correction minus each export trim in dB. Both headphone loads use the existing variable 32 and 250 Ω models, with 0 against 10 or 32 Ω. No 300 Ω substitution.
* Existing credits remain beside the original lessons. These are processed AlbumDB excerpts (Tom McKenzie, dataset by McKenzie, Moliner and Wright, CC BY 4.0) and the credited US Army Band 1812 excerpt (US government recording identified as US public domain by Wikimedia). See the source links and qualifications in the Equipment Lab. No new licence or independent international clearance is claimed.
* Preparation verifies both FLAC digests and decoded lengths. Two PCM buffers feed three independently switched slots on one clock. Even an identical X uses a separate gain path. Switching never consults the answer or requests audio. A 12 s pair costs 9,216,000 decoded bytes at 48 kHz. Existing 14 MiB download and 48 MiB decoded limits apply. Unsupported equipment preparation fails closed. Legacy fallbacks and the existing scored transport remain separate.
* The first rendered test exposed incorrect gain ramps. The shared engine now anchors each 4 ms linear fade at the current interpolated mix and replaces any pending start selection. Chromium OfflineAudioContext rendered the first second at 48 kHz for both X assignments on every pair, including a switch before start and another inside a fade. Maximum absolute sample error versus the expected mix was 1.141e-7 or less. This checks digital output, excluding physical devices and listener judgement.
* Chromium 158 exercised actual FLAC playback at 1280×900 and touch-emulated 390×844. Both ran every pair, shared starts, rapid switches, same-button pause and resume, feedback, lesson navigation, privacy, retry and focus checks. The launcher also passed at 320 px with cancellation, invalid audio, retry, end and replay. Screenshots show the prepared player. Mobile emulation does not establish iOS or Android hardware behaviour.
* The recursive Node suite passed 1737/1737, including Worker authorization, atomic answers, retries, threshold, retention, existing player and registry drift tests. The candidate public build passed with its nondeployable marker intact. The legacy browser mock passed using the installed Chromium executable and a local port override. The scored browser test intercepts every request and exercises opt-in and opt-out, one interrupted response per game, resume and statistics. It tests protocol behaviour only. No production score or live smoke was sent.

Reproduce after staging runtime files with Git. Browser scripts need Python Playwright and Chromium (set CHROME to an executable if needed).

```sh
node --test --test-concurrency=4 $(find tests -name '*.test.mjs' | sort)
node scripts/build-public-site.mjs
python scripts/validate-abx-equipment.py
python tests/abx-equipment-browser.py
python tests/abx-switch-render.py
python tests/abx-preview-lifecycle.py
python tests/abx-scored-isolation.py
```

## Editorial and release gates

The aim is to help listeners form their own opinions. The former general introduction now gives way to a listening cue, a model qualification, comfortable-level guidance and a nearby lesson link. For example, the noise cue follows the guitar between notes. The headroom cue keeps the level consequence explicit. The percentage labels describe calibration where applicable. The site voice and presenter guidance informed these changes. Review covered both rendered player layouts and automated feedback states. Owner read-aloud, physical listening and final editorial acceptance are open.

For every new or revised Listening Lab experiment, record **eligible**, **excluded** or **pending** with a reason, rights, source version, controlled conditions, gain, PCM evidence, lesson links and separate practice/public decisions. Missing evidence stays pending. Discussion, intentional reveals and identical pairs are excluded here. Recheck the built candidate, physical phones and desktop output before release.

Public equipment scoring remains blocked. The Worker lacks these sources and the current scored player uses native source changes. Private X reuses decoded PCM and cannot protect the server secret. A future isolated trial needs independently opaque, aligned A/B/X, reference reuse and fresh X, uniform preparation and switching, gain-correct audio without identity hints, bounded memory, recovery, versioned opt-in isolation and independent device/listening checks. Do not enable via an allowlist edit alone.

Require explicit owner approval before production merge or deployment. Keep automatic deployment disabled. Roll back the complete static change together, including the shared engine and both lesson routes. No Worker or D1 migration needs reversing.
