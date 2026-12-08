# Project Everlasting validation

## Results

| Check | Result |
| --- | --- |
| Node and isolated PostgreSQL | 48 passed across the existing suite, new room tests, audit conditions, and an isolated PostgreSQL migration test. |
| Optional production registry structure | Read-only metadata returned 626 unique IDs, titles, and narration strings. The existing 625 optional triggers were all reached through the new engine’s player action interface. |
| Existing gift and recordings | The vault metadata showed one private final record and all ten expected audio objects with data. |
| Isolated SQL authorization | Passed anonymous, regular-player, and administrator checks against a synthetic fixture. Verified pre-release sealing, ordered relay stages, completion without the optional collection, private audio access, finale replay, isolated Director runs, and save revision conflicts. |
| New room browser | Passed Chromium at 1366×768, 390×844, 320×667, and 844×390. Tested record discovery and replay, accessible settings, reduced motion, refresh or remount recovery, offline recovery, and sealed player entry. Ran the complete relay and finale path at desktop and portrait sizes with a synthetic gift and a real public audio clip. Also passed the normal Pages routes for the player and Director with a mocked Supabase client. |
| Recorded narrator audio | 323 of 323 public clips decoded and passed the non-silence check. The 71 new George recordings cover all ten opening lines and the authored room reactions. A mobile-profile Chromium test played the first opening line 389–458 ms after the tap. Two new lines synthesized in Chromium with locally mirrored model assets took 25.9 s and 13.7 s and decoded to non-silent audio. |
| Legacy browser fixture | The desktop smoke flow passed. A pre-existing layout issue intercepted the voice-upload toggle in the phone fixture. |
| Pages storage | 665.30 MB of the 1 GB Pages limit, including historical assets. The room entry loads no historic film. |

The production audit used metadata and a temporary optional rule projection. The SQL test ran in PGlite against a synthetic legacy schema. Browser checks used a synthetic release and did not authenticate as Bella or Wyatt.

## Cloud performance sample

Three cold-cache Chromium fixture loads at a 1366×768 viewport with 4× CPU throttling transferred about 226 KB each before audio. First contentful paint was 832, 848, and 1,160 ms. The fixture loaded 16–17 resources before audio. These measurements describe the local fixture. Authenticated production data and device measurements remain separate checks.

## Reproduce

Run from the repository root with Node.js 24. Use Playwright 1.56.1 and PGlite 0.3.14 for the optional browser and SQL commands.

```sh
node --test scripts/everlasting.test.mjs scripts/control-room.test.mjs
node --test scripts/control-room-db.test.mjs
node scripts/control-room-browser.mjs
node scripts/check-pages-size.mjs
```

An authorized optional audit projection can be supplied with `OHANA_QA_CATALOG`. It is kept outside the repository. The browser test provides `OHANA_CHROMIUM` for an installed Chromium executable.

## Pending verification

- Authenticated Supabase staging with the actual storage configuration and policies.
- Full gift and original recording playback in an authorized Director session.
- All specified devices and mobile browsers, including physical Chromebook and iPhone Safari.
- QA of the authoring specification across all 625 optional endings, especially category quotas and cross-ending puzzle depth.
- Security advisors on the staged project, browser timing on physical hardware, and final production verification after Wyatt approves deployment.
