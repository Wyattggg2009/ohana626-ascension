# The Final Transmission verification

The December 6 rehearsal ran the branch’s frontend and both migrations in a PostgreSQL 17.5 fixture with synthetic OHANA accounts, case stamps and progress. The fixture used the actual SQL policies and RPCs with a local browser transport. The development preview requires the owner’s Cloud preview session.

| Check | Result |
| --- | --- |
| Chromium 156 on desktop | Countdown, audio signal, device checks, draft validation guard, and Director rehearsal passed. |
| Chromium 156 with Android touch emulation at 390 CSS pixels | Completed all 38 scenes, including the wrong-answer and hint paths, the Director pause, standalone continuation, optional capsule, archive, theme switch, bunny game, certificate and replay. Checked for horizontal overflow in each scene. |
| WebKit 26.5 with an iPhone profile | Countdown, audio signal, opening captions, scene advance, and reduced-motion settings passed. |
| 3D ending in Chromium desktop and a 390 CSS-pixel Android touch profile | Verified WebGL 2 playback, the timed portal crossing, score loading, camera controls, the light interaction, pause and resume, a steady reduced-motion view, and switching to the illustration. The illustrated scene also advanced with WebGL disabled. |
| 3D ending in WebKit 26.5 with an iPhone profile | The 3D reveal loaded and captions advanced. |
| Network interruption, throttling and browser closure | Retried a queued checkpoint after reconnecting and recovered a saved checkpoint after a reload. With a throttled connection, reached a checkpoint, closed Chromium and recovered it in a fresh session. Loaded the illustrated fallback with private artwork blocked. |
| Calendar counter | Verified Eastern midnight on the premiere date, calendar-month boundaries, February 29, end-of-month dates and the anniversary-day countdown. |
| Release and identity | Verified refusal of early player access, refusal of uncleared play, Director-only rehearsal, typed approval and a server-clock eligibility check. Confirmed an ordinary settings save leaves the launch disarmed. |
| RLS and private content | Verified anonymous RPC denial, denial of direct table reads, checkpoint-scoped media, omission of puzzle solutions, and archive access after completion. |
| Progress sharing and archive entries | Verified opt-in Director metrics, a local-only reflection, independent same-title entries, dated withholding for both capsule text and photos, and archive access after closing the live event. |
| Post-event media | Uploaded a photo from Director Command, added it to a shared entry and rendered the signed photo in the completed player’s archive. Verified denial for an uncleared account. |
| Archive games | Completed the pawprint trail and used the distance clues to find Bunny. |
| Hosted checks | Inspected the existing schema and migration history read-only. Confirmed the private bucket, disarmed release and current Pages frontend. |

## Remaining release checks

- Time a normal 45–60-minute private rehearsal with Wyatt’s intended puzzle difficulty and actual narration. The automated run advanced captions manually.
- Check on the physical Chromebook and phone, including Safari voice playback, screen lock, audio interruption and actual sign-in after browser closure. Firefox was outside this rehearsal run.
- After deployment approval, confirm live sign-in and signed files through the final GitHub Pages and Supabase build. The fixture uses the SQL policy model and synthetic sessions.
- Review the draft letter and add Wyatt’s recordings and optional photos, jokes and agreed memories in Director Command. Keep the package and the walkthrough in private storage.
- A sustained database outage leaves the loaded scene available. New checkpoints and protected files resume with the connection. A signed link already issued can remain valid for up to two minutes.
