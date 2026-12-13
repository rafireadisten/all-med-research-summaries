# Daily ElevenLabs audio

Owner activation authorized December 10, 2026. GitHub Actions uses the existing
`ELEVENLABS_API_KEY` secret, `ELEVENLABS_VOICE_ID` variable, and `AUDIO_ENABLED=true`.
The configured voice must be licensed for this use.

## Daily editions from December 11, 2026

Archive the complete original daily brief as `dist/briefs/YYYY-MM-DD.txt` and
index it in `dist/briefs.js`. When it passes the written publication gate in
`EDITORIAL_POLICY.md`, GitHub Actions uses that exact source for narration.
It reads the BLUF, PICO-T fields, salient biomedical and clinical takeaways,
limitations, and verification disclosures. Formatting marks are cleaned for
speech, and raw source URLs remain in the linked written brief. No separate
shortened script is needed.

The existing manual queue remains available for approved and clearly labeled
draft narrations. To stage one, run
`python3 audio_engine/prepare.py YYYY-MM-DD YYYY-MM-DD.md /path/to/narration.txt`.
Its 5,000-character script limit and existing approval rules still apply.

## Generation and delivery

The engine uses ElevenLabs Flash v2.5. The default **project budget** is
5,000 new characters per run across all pending scripts. To opt into a higher
budget, set the GitHub Actions repository variable `AUDIO_RUN_MAX_CHARS` to an
integer from 5,000 to 50,000 with the default chunk size. Unset the variable to
restore the original budget. This is a per-run cap, not a monthly credit cap.

The per-request chunk size stays at 5,000 characters by default and remains
part of each full-text recording fingerprint. Do not change the legacy
`AUDIO_MAX_CHARS` setting to raise the run budget: that setting affects chunk
boundaries and the fingerprint. Changing only the run budget reuses both
completed recordings and already validated chunks. A manual-queue script
remains subject to the per-request limit.

The workflow checks every four hours and supports manual dispatch. No synthesis
request occurs with an empty queue. The workflow timeout is unchanged; check
runtime and remaining provider credits before raising the run budget.

MP3s are validated with ffmpeg and enter `dist/audio/index.json` only after
every part is complete. Existing recordings are reused when the source,
narration text, voice and model match. GitHub Pages supplies the public written
archive, weekly audio player and downloads. The ChatGPT Site mirrors that
public deployment; it does not publish separate copies of briefs or audio.

API charges can occur on failed runs; there are no automatic HTTP retries. Keep
a provider-side credit cap. A successful run with zero new recordings means the
queue was empty, unapproved, deferred, or already generated; it does not prove
that new synthesis credits are available. Check Actions logs for the outcome.

Tests: `python3 -m unittest discover -s audio_engine -p 'test_*.py'`.
