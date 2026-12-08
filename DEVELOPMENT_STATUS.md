# Project Everlasting development status

| Milestone | State |
| --- | --- |
| DEV.1 Repository audit | Complete for repository and read-only production metadata. Base commit is `5283cd6`. The scheduled account release is December 14, 2026 at 7 p.m. Eastern. |
| DEV.2 Control room | A playable 2.5D room is in the review branch. Chromium viewport tests cover desktop, portrait, compact phone, and landscape. Manual device verification remains open. |
| DEV.3 Game engine | Deterministic room state, maintenance tools, optional experiment controls, archive replay, and three relays are implemented. The directive’s full physical interaction list and cross-ending puzzle chains remain open. |
| DEV.4 Narrator | Interruptible subtitles, prioritized narration, situational dialogue, saved reactions, George recordings, and on-device George speech for new lines are implemented. Captions cover unavailable audio. The requested depth and volume of original dialogue remain open. |
| DEV.5–DEV.10 Optional endings | The existing 625 records retain their IDs and routes. All 625 registered triggers were exercised by the room engine. The requested classification totals and individual reviews for puzzle depth, identity, art, sound, and dialogue remain open. |
| DEV.11 Ending 626 | The new server path and playback of an existing vault payload are implemented. The source contains a private narration field for the scripted introduction. Real gift playback, original recording playback, and private introduction provisioning require an isolated authenticated rehearsal. |
| DEV.12 Director console | Unified command, separate rehearsal, private finale preview, optional ending search and playback, release controls, save summaries, and audio verification are implemented. Test account management and the full diagnostics suite remain open. |
| DEV.13 Security and persistence | Local database tests cover the migration, release and role boundaries, stage progression, replay, save conflict handling, and archival data. Connected staging and authenticated account verification remain open. |
| DEV.14 Optimization | The room uses lightweight room artwork and loads no video or WebGL engine at entry. Initial rendering and device layout checks are recorded in the test report. Real Chromebook measurements remain open. |
| RC.1 and RC.2 | Open. See the test report and release checklist. |
| Final release | Pending content completion, staging verification, and Wyatt’s approval. |

The review branch uses the existing GitHub Pages entry and private Supabase account records. The additive migration defaults to rehearsal mode. Production deployment and migration were left pending for release review.
