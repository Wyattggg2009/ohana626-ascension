# Project Everlasting release notes

The current finale and staging instructions are in [The Final Transmission release guide](FINAL-TRANSMISSION-RELEASE.md).

The integration branch starts at Ascension commit `4e5fd40`. The release includes a Director rehearsal at the existing Pages route. The static frontend keeps the existing GitHub Pages document root and uses hash routes.

| Route | Audience |
| --- | --- |
| `#/everlasting` | Premiere teaser and device checks |
| `#/everlasting/play` | Cleared players after server authorization |
| `#/everlasting/command` | Director settings and rehearsal |
| `#/finale-rehearsal` and `#/everlasting/rehearse` | Isolated Director session |
| `#/legacy-finale-rehearsal` | Original Director rehearsal |
| `#/everlasting/archive` | Players with a completed event |

## Cinematic cut

- Added a full-stage film presentation with paced dialogue, optional transcripts, four original instrumental cues, and private illustrated backgrounds.
- Seven former lock sequences became guided light interactions. The date scene uses a dial in the first four difficulty levels. The final reflection can be kept private with a single action.
- The existing 42 checkpoint positions and recovered fragment keys let the Director resume an existing rehearsal or start at the opening. The private scene package and cinematic artwork live in Supabase.

## Changes

- Added an illustrated teaser, server-clock countdown and audio, input, and device checks.
- Added a Canvas and HTML event player with captioned scenes, interactive maps, multiple puzzle mechanics, five difficulty levels, adaptive graphics, local accessibility settings, and optional fullscreen and sound.
- Added versioned scene releases, idempotent checkpoint writes, private media, Director controls, isolated rehearsals, archive unlock, and replay.
- Added a non-destructive migration. It creates new tables and a private Storage bucket and reads the existing database role and the signed-in player’s progress row for identity and clearance. It does not change legacy progress, auth users, or day logic.
- Kept the existing player vault and movie routes. The original rehearsal is available from the Director deck.

## Branch and data recovery

The website change can be rolled back by redeploying the previous verified site revision through the repository's existing Pages process. First close live access in Director Command. Leave the additive tables and private assets in place to retain any checkpoints. Restoring a configuration snapshot disarms live access and retains the assigned release for each session.

Apply any database changes to an isolated staging target and check the existing Supabase function signatures and Storage policies before seeking approval for production. Store the Director scene package and release assets separately from this public checkout.
