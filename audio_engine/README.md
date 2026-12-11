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

The engine uses ElevenLabs Flash v2.5. The **project budget** is 5,000
characters per run across all pending scripts. Long daily briefs resume in
later runs without sending previously validated chunks back to ElevenLabs.
The workflow checks every four hours and supports manual dispatch. No synthesis
request occurs with an empty queue.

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
