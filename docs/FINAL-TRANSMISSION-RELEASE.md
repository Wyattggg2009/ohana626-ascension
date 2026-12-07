# The Final Transmission release guide

The finale reuses Ascension’s existing Supabase Auth, role lookup, Storybook unlock, case stamps, GitHub Pages document root and hash routes. Changes in this branch have no scheduled deployment. Pages currently publishes `main`.

| Route | Purpose |
| --- | --- |
| `#/everlasting` | Eastern countdown and device checks |
| `#/everlasting/play` | Authenticated player with twenty cases and an unsealed Storybook |
| `#/everlasting/command` | Director configuration, content and live controls |
| `#/finale-rehearsal` | Director rehearsal, separate from player progress |
| `#/everlasting/rehearse/0` | Begin the current private version from its opening |
| `#/everlasting/archive` | Private collection and replay for a completed player |
| `#/legacy-finale-rehearsal` | Original Director film rehearsal |

The [verification report](FINAL-TRANSMISSION-VERIFICATION.md) records the checks run in the isolated rehearsal.

## Staging

1. Use a separate Supabase staging project or local database with the existing OHANA schema and rehearsal baseline. Keep the production keys and data out of its frontend configuration.
2. Confirm the `everlasting_private` schema, `public.everlasting_call`, `public.everlasting_signal`, `public.ohana_private_role` and player progress contract. The hosted project already has the baseline objects under migration history version `20261205020559`. Its private function bodies matched the baseline in this checkout. Do not blindly replay the earlier migration against that project.
3. Apply only the new additive SQL migration to an environment where the baseline exists. Existing OHANA roles, case completion, private text, saved rehearsal versions and checkpoints are preserved. Use the existing migration process to reconcile the baseline history before a future bulk migration push.
4. Import the private kit through Director Command. Use **Save private draft** and **Publish to rehearsal** to create a version. An existing player run remains attached to its original version. Choose **Reset my rehearsal**, then **Start at the opening** when you want a clean rehearsal of the latest version.
5. Upload the private kit’s artwork using the paths in its setup guide. In the scene editor, add Wyatt’s recorded narration and its verbatim transcript. Review the draft letter and add any optional photos or memories approved for inclusion.
6. Use the private walkthrough and recording script to check each act at the intended difficulty. Time a normal run on the target devices before approving release.

## Rehearse the 3D ending

- The updated private scene package enables live 3D during the transformation, reveal and post-credits scenes. Open the transformation from Director Command or use `#/everlasting/rehearse/24` for this cut.
- Start playback to enable the film score and timed audio cues. The camera follows the scene automatically. Use the camera controls or drag the scenery to look around. The light interaction is available in selected scenes.
- **Reduce motion and effects** holds the camera steady. **Use 3D scenes when supported** enables the WebGL 2 renderer. Unsupported devices and Director **Lightweight mode** use the illustrated version and the same checkpoints.
- The site serves a pinned Three.js 0.187.0 browser bundle under its MIT license. The private scene release supplies the scene arrangements and figure geometry.

## Director Command

- **Premiere settings** accepts a timestamp with an offset. On December 14 in New York use `-05:00`. For example, `2026-12-14T19:00:00-05:00` means 7:00 p.m. Eastern. The countdown consults the server’s clock.
- **Publish to rehearsal** creates a version while the premiere is closed. It does not start a player run. **Arm premiere** requires the typed approval phrase and enables eligibility at the configured server time.
- **Player session** shows available metrics only after the player opts into sharing. Choose the session to send a hint, text message, music cue, narration cue, or approved effect. You can jump, advance, restart, bypass or restore a checkpoint.
- **Pause** and **Resume** apply in synchronized sessions. The player can choose **Continue in standalone mode** from a remote pause. Standalone play still validates answers and checkpoints with Supabase.
- **Lightweight mode** switches live sessions to lower graphics. The player can choose lower graphics or reduced motion on their own device. Captions, the transcript and core controls work if the artwork or score cannot load.
- **Media and recovery** accepts audio and JPEG, PNG or WebP files up to 25 MB in the private bucket. Use a new path for updates to material used by an earlier release. In the scene editor, enter the media path after upload and a corresponding caption or transcript. **Restore and disarm** returns configuration to a saved revision and keeps sessions and content.
- **Shared collection** opens for the Director when the player finishes. It accepts shared letters, memories, gifts and dated capsules. To attach a photo, upload it to the private bucket under `collection/` using **Media and recovery**, then enter the same path on the shared entry. The player’s private entries stay in their own archive. The server withholds a dated capsule’s message and photo until its Eastern opening date.

## Release checklist

- [ ] Wyatt reviews the letter, photos, agreed conversations, credits, recordings and subtitles in the private package.
- [ ] Test the intended Chromebook and phone with Bella’s browser configuration, volume and available network. Record the finished run time.
- [ ] Verify the case stamps in the intended account’s completed Storybook. Use staging for simulations.
- [ ] Confirm the production relationship between GitHub Pages, Supabase Auth, Storage policy and the exact scheduled date and time. Confirm the private bucket remains private.
- [ ] Verify that unsigned visitors, a cleared but early player, and an uncleared account receive only their permitted state.
- [ ] Review private media with the actual Director and player roles. Test a file replacement, a missing narration file and a shared photo with a future capsule date.
- [ ] With Wyatt’s explicit deployment approval, apply the additive migration, then publish the reviewed generic frontend through the existing Pages process. Upload private content through Director Command. Confirm that the premiere remains closed after the deployment.
- [ ] With Wyatt’s explicit live-release approval, sign in to Director Command and type **ARM PREMIERE**. Server time and the old Storybook clearance still apply.
- [ ] Open the station and test the readiness checks again. Keep the recovery options available during the event.

## Recovery

- If audio fails, use **Play narration** after a press or tap, verify the voice volume, or open the transcript and continue. Review a replacement file in rehearsal first.
- If a puzzle stalls, send a hint or use **Skip objective**. **Restore checkpoint** returns to the last saved checkpoint. A player in standalone mode can complete the experience with the in-game hints.
- If the browser loses connection with the event tab open, keep the tab open while the pending action retries. On refresh or a fresh sign-in the last acknowledged checkpoint is loaded. Continuing clears the optional reflection and sends only the checkpoint. Unsent actions and mid-scene timing stay with the old tab.
- If Director access drops, the player can continue independently. For a sustained Supabase outage the current loaded scene is still readable. New secure checkpoints and private media require the connection to return.
- If the build must roll back, close live access in Director Command and redeploy the previous verified Pages revision after approval. Retain additive tables, private assets and state for recovery. The archive remains available to completed players while the event is closed.

The real narration and optional personal uploads come from Wyatt. A private rehearsal package provides the initial content, two original illustrations and the complete recording script. Original score files are bundled with the generic engine. The 45–60-minute estimate depends on exploration, puzzle solving and the player’s playback choices.
