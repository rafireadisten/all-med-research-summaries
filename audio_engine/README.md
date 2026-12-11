# Daily ElevenLabs audio

Owner activation authorized December 10, 2026. GitHub Actions uses the existing
`ELEVENLABS_API_KEY` secret, `ELEVENLABS_VOICE_ID` variable, and `AUDIO_ENABLED=true`.
The configured voice must be licensed for this use.

## Add each new daily edition

1. Finalize the written source in `dist/briefs/` and its matching ID in `dist/briefs.js`.
2. Write a plain-text narration of at most 5,000 characters: opening, selected study
   findings and absolute numbers, practical relevance, limitations, closing, and
   the actual verification disclosures required by `EDITORIAL_POLICY.md`.
3. Stage it: `python3 audio_engine/prepare.py YYYY-MM-DD YYYY-MM-DD.md /path/to/narration.txt`.
   This computes the source hash and adds an **unapproved** candidate.
4. For reviewed audio, a clinician must verify numbers, PICO, limitations, and citations before setting `approved: true`. To release it as an audio draft instead, begin the script with `Audio draft.` and add its actual verification disclosure, including `Verification: Vn`, at the end. Pass `--release-as-draft verification.json` with `level`, `source_access`, `references`, `review_date`, and `reviewer`. This keeps `approved: false` and does not grant clinical approval. Do not include patient data or unlicensed text.
5. Commit and push. Reviewed and explicitly labeled draft queue/source changes on main trigger generation.
   Daily catch-up runs at 12:00 UTC (7 AM EST / 8 AM EDT); manual dispatch is also
   supported. Source changes invalidate approval and fail before billable calls.

## Generation and delivery

The engine uses ElevenLabs Flash v2.5 and MP3 output. The **project budget** is
5,000 characters per run (across pending scripts), even though the provider model
supports longer input. Over-budget scripts are deferred; split longer reviews
into separately reviewed editions for now. No automatic clinical approval or
script generation is performed. Existing recordings are reused when source,
script, voice, and model match. No synthesis request occurs with an empty queue.

MP3s are validated with ffmpeg, archived under `dist/audio`, and indexed in
`dist/audio/index.json`. Old versions remain archived. The audio workflow saves
an artifact, commits generated output, and its successful completion triggers
the existing GitHub Pages deployment. The homepage selects the current Eastern date and provides a Monday–Sunday player with downloads. The written brief is linked only when released; audio drafts retain their label and source-check details.
This does not update the separate canonical ChatGPT Site.

API charges can occur on failed runs; there are no automatic HTTP retries. Keep
a provider-side credit cap. A successful run with zero new recordings means the
queue was empty, unapproved, deferred, or already generated; it does not prove
that new synthesis credits are available. Check Actions logs for the outcome.

Tests: `python3 -m unittest discover -s audio_engine -p 'test_*.py'`.
