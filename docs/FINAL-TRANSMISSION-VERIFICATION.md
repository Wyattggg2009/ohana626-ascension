# The Final Transmission verification

Verification used the branch’s real frontend and migration in an isolated PostgreSQL 17 fixture. The fixture used synthetic OHANA users, stamps and progress. Hosted Supabase inspection was read-only. The private artwork and story package were served only in the owner-authenticated rehearsal preview.

| Check | Result |
| --- | --- |
| Chromium 156 desktop | Director Command, scene edit fields, countdown, audio test, opening transition and checkpoints passed |
| Chromium 156, 390-pixel Android touch emulation | Completed all 38 scenes, the puzzle path, in-game time capsule, archive and replay. Verified the layout at mobile width, device checks, and reduced-motion playback |
| WebKit 26.5, iPhone profile | Countdown, audio test, opening captions, scene transition and settings passed |
| Firefox 153 | Unverified. The headless browser could not initialize in the Cloud environment |
| Temporary disconnection | Verified retry of an unsent action while the tab remained open, then refreshed and recovered the saved checkpoint |
| Artwork unavailable | Blocked the private image response and verified the illustrated scene fallback remained visible |
| Director pause or disconnect | Verified a synchronized pause and return to play by switching to standalone mode |
| Time calculations | Passed Eastern midnight, calendar-month, leap-day, month-end and anniversary-day checks |
| Release enforcement | Verified denial before the configured date, denial for an uncleared test player, Director-only rehearsal, and typed approval requirement. Confirmed that configuration saves cannot arm the event |
| Private content and assets | Anonymous RPC denial, authorized current-scene media, early media denial, omitted puzzle solutions, and pre-completion archive denial passed |
| Collection | Verified all Easter eggs, replay, certificate availability, private versus shared memories, dated capsule withholding, Director entries and the bunny game |
| Database migration | Reapplied both baseline and additive migrations from a clean schema. Matched the hosted baseline function hashes and exercised the new role and release logic locally |

## Still to verify before the live event

- Physical Chromebook and target phone, actual iOS Safari audio and volume behavior, mobile screen lock, and a timed rehearsal with normal playback choices. Browser emulation covers the interface and core logic.
- Real sign-in and signed media through the final production Pages build after approval. The isolated preview used a fixture for the Supabase HTTP client and enforced PostgreSQL policies on its storage model.
- Wyatt’s own voice, photograph uploads, final letter approval and any agreed memories. The source package includes a draft, private artwork, narration scripts and placeholders for optional additions.
- Browser closure ends playback within that tab. Reopening resumes the last server-acknowledged scene. A sustained backend outage pauses new secure checkpoint writes. A transfer link that has already been signed can remain usable for up to two minutes.
