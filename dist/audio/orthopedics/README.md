# Orthopedic and related specialty audio source archive

Each nested MP3 is the same immutable Git blob as the approved, source-matched `dist/audio/departmental-…-kokoro-….mp3` used by the public audio index. Root paths remain canonical for existing website, mobile and download links. The Pages staging step excludes this source-only archive folder, so it does not duplicate ~92 MB of already-served MP3 files. Public discovery uses the explicit per-specialty playlist and written-review routing, not a duplicate audio index.

This structure does not change the publication date, title, approval level, source, script, clinical limitations or January calendar. Other specialties are not reassigned:

- `general-orthopedic-and-sports-medicine/`
- `orthopedic-trauma/`
- `hand-and-upper-extremity-surgery/`
- `foot-and-ankle-surgery/` (historical orthopedic scope; not podiatry)
- `related/rehabilitation-medicine/`
- `related/spine-surgery/`
- `related/podiatric-medicine-and-surgery/`

The existing Kokoro worker adds a same-byte source alias for approved, explicitly mapped tracks when publishing the verified MP3. No alias creates a narration job. Use the source-matched editorial gate and actual public playback/read-along confirmation before reporting a release.
