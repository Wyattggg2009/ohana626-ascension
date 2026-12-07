# Project Everlasting release notes

The integration branch starts at Ascension commit `4e5fd40`. The release includes a Director rehearsal at the existing Pages route. The static frontend keeps the existing GitHub Pages document root and uses hash routes.

| Route | Audience |
| --- | --- |
| Site home and `#/everlasting` | Premiere countdown, sign-in, and device checks |
| `#/everlasting/adventure` | Public branching video story with 27 routes and 12 endings |
| `#/everlasting/practice` | Six interactive scenes using the public 3D assets |
| `#/everlasting/practice/scenes` | Scene picker with direct links to each practice stop |
| `#/everlasting/practice/expedition` | Start at the grotto and continue to the observatory |
| `#/everlasting/play` | Cleared players after server authorization |
| `#/everlasting/command` | Director settings and rehearsal |
| `#/finale-rehearsal` and `#/everlasting/rehearse` | Isolated Director session |
| `#/legacy-finale-rehearsal` | Original Director rehearsal |
| `#/everlasting/archive` | Players with a completed event |
| `#/everlasting/original-film` | Original film for players with a completed event |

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

## Premiere preparation

- Open **Play the 3D device rehearsal** at the Premiere station. The route uses sample scenes to check the bridge relays, the portal transition, the valley light, courtyard exploration, the Tideglass Grotto chimes, and the Farline Observatory telescope. It uses the same 3D renderer and playback settings as the premiere. It works without a Supabase session and offers illustrated playback and captions on devices without WebGL 2.
- In **Director Command → Media and recovery**, select multiple narration or image files and enter a destination folder, such as `narration/premiere-v2/`. The private bucket accepts files up to 25 MB each. The results list shows each uploaded path and any file that needs to be retried. The single-file form also accepts an exact path. Use a new path for updated media used by a saved release.
- Select **Add bonus expedition** to put the grotto chime puzzle and observatory telescope before the ending of the current draft. The two stops are added in the editor. Save and publish the private draft to rehearsal to try them alongside the rest of the event. Existing runs stay attached to their published release.
- For a scene without existing 3D scenery, select a location under **Add 3D scenery** in the scene editor. Preview the saved release to check the lighting, camera and timing alongside the scene's dialogue.
- Add the returned paths to the appropriate scene fields, then choose **Check draft media**. It checks the paths in the current editor, including narration, artwork, and photos, and identifies scenes that reference unavailable files. Rehearse the saved release with the actual recordings to confirm playback and check that captions match.
- Grotto and observatory artwork and ambient audio load when the player reaches those scenes. Low graphics uses smaller panoramas and floor textures. The device rehearsal ends with downloadable panorama artwork.
- Open **Watch cinematic** in a supported chapter or select any of the six clips from the end of the event. Each clip defaults to 720p and starts muted. The 4K UHD option loads only when chosen. The shipped MP4s must total at least 400 MB, and the test suite checks that budget independently of the rest of the site.
- The device rehearsal covers the public visuals. Before the premiere, verify the private release and media with actual Director and player logins. Confirm the intended Eastern launch time and run the private rehearsal on the devices that will be used for the event.

## Interactive premiere

- The live event and private Director rehearsal put video first in every scene. Use the video controls or read the scene captions. Supported scenes also offer 3D exploration.
- Three choices change the cinematic route and select one of twelve filmed endings. The route is remembered in the browser. Your private puzzle answers and progress still use the saved event checkpoints in Supabase.
- The public interactive video lets you try the same 27 routes before the premiere. Use **Back one choice** or **Restart adventure** to look for another ending.

## Branch and data recovery

The website change can be rolled back by redeploying the previous verified site revision through the repository's existing Pages process. First close live access in Director Command. Leave the additive tables and private assets in place to retain any checkpoints. Restoring a configuration snapshot disarms live access and retains the assigned release for each session.

Apply any database changes to an isolated staging target and check the existing Supabase function signatures and Storage policies before seeking approval for production. Store the Director scene package and release assets separately from this public checkout.

## Development checks

Use Node.js 24 from the repository root. The checks run without a Supabase login.

```sh
node --test scripts/everlasting.test.mjs
node scripts/check-pages-size.mjs
```

GitHub Actions runs both commands and checks JavaScript syntax on pull requests and pushes to `main`. The test suite checks the rehearsal imports, project artwork and audio, the Director's draft insertion, and the private media upload and lookup logic. Start a static file server and open `#/everlasting/practice` to verify playback and controls in a browser.
