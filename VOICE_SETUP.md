# OHANA-626 Private Recorded Narration

This feature supports the 493 Wyatt-voice MP3 recordings for 20 chapters and the 38-scene finale, plus optional interactions.

George’s narrator clips live in the public repository. Wyatt’s private recordings belong in the **ohana-voice** Supabase Storage bucket.

## Installation (Director only)

1. In the Supabase SQL Editor, execute **01_SUPABASE_PRIVATE_BUCKET_AND_POLICIES.sql** from the OHANA626 Private Voice Install Kit. It requires the existing 20-day Enchanted Multiverse schema (especially ohana_private_role, ohana_private_can_play, ohana_progress and ohana_world_choices).
2. Open **02_GOOGLE_COLAB_PRIVATE_MP3_UPLOAD.ipynb** from the kit in Google Colab. CPU runtime is sufficient. Upload the complete **OHANA626_ALL_MP3.zip**, and enter the existing Director's Supabase login email and password when prompted. It uploads all 493 MP3s quietly and skips ones already present. **Do not provide service-role/secret keys.**
3. Merge this pull request into main once storage is ready.
4. In Bella's game, click **🔊 ENABLE** once, then use **Play / Pause / Replay / Volume** from the compact speaker dock. Chapter actions trigger matching voice lines.
5. The interactive finale uses the private recorded clips for its 38 main scenes. If the signed URL cannot load, it falls back to the existing browser narrator. The director's editable private final letter is deliberately still read from Supabase, not replaced with the fixed pre-recorded F36 narration.

## Security and behavior

- Bucket **ohana-voice** must stay **PRIVATE**.
- The SQL policy restricts recordings based on Supabase Auth, existing OHANA-626 roles, daily unlocks, puzzle progress, and the final vault flag. The GitHub site never receives a secret key.
- The site requests only one time-limited signed URL per relevant voice cue; it does not preload the full library.
- On some mobile browsers, audio won't autoplay until Bella taps the voice button.
- User-facing scene subtitles in the existing movie represent its original on-screen dialogue. The new fixed voice scripts may not match them word-for-word; the private MP3 integration keeps the scene subtitle instead of showing a misleading line-synced transcript.
- This feature requires a manual Supabase setup. Merging the PR alone does **not** upload private files.

## Render George’s control room audio

The room plays saved clips for the opening and reactions. It also uses the same Kokoro voice for new lines generated on the device. The first synthesized line may take longer while the browser downloads the voice model. The wall speaker can replay George’s introduction after a tap.

The repository includes ready-to-play clips. To regenerate them after editing dialogue, use Node.js, Python 3.11 or 3.12, and FFmpeg. These commands create a Python environment on Linux. On macOS, install `torch==2.6.0` from PyPI.

```sh
python3 -m venv .voice-venv
. .voice-venv/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu 'torch==2.6.0'
python -m pip install 'kokoro==0.9.4' 'soundfile==0.13.1' 'espeakng-loader==0.2.4'
python scripts/kokoro_voice.py --room
python scripts/check-narrator-audio.py
```

The generator writes the MP3s to `everlasting/world-assets/narration` and their manifest to `everlasting/room/voice-ready.js`. Wyatt’s personal audio is managed through the private Director console.

### Private ending reports

The **OHANA Studio narrator** workflow renders George’s 625 optional stories with the original Kokoro George voice. It also renders new Studio narration for Record 626 when it has a new finale script. The archive and the render job generate the same dialogue from the authorized catalog and the private relationship story edition. A manual workflow run renders missing files, keeps them in `ohana-george-voice`, and verifies the complete set. Run it again after changing dialogue or the private story edition.
