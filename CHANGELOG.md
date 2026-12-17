# All Medicine — Change log

## 2026-12-13 — Navigation styling and deployment correction

Status: **Pending confirmation of corrective changes**.

- Active bottom-navigation page uses the theme accent text only, with transparent background (commit `cff461db8982dbbb602969b51e17ada3a1a53110`).
- Two Pages deployment attempts failed during artifact lookup: initially no matching artifact, subsequently multiple artifacts with the same name.
- Corrective workflow commit `f9902e06f4c0e97d7f3310b79e82814408d993ee` assigns unique artifact names per run and attempt, and checks artifact visibility before deployment.
- QA audit passed; corrected Pages run `49171317610` was last observed in progress. Live activation and browser appearance remain unconfirmed.
- Acceptance criteria: successful Pages deployment and visual confirmation that the active bottom-navigation label uses accent-colored text without a green background box.
- No further corrective code changes requested at this time. Keep open until confirmation.

Deployment: https://github.com/rafireadisten/all-med-research-summaries/actions/runs/49171317610

## 2026-12-13 — November Monthly Composite Review (retrospective)

- Published the deprecated November edition covering nine fields and queued narration (`ae6191b`).
- Added the verified 4-minute 34-second narration and download link (`73274c8`).
- Added accessible quantitative charts for the three highest-scoring monthly selections and publisher figure links (`0fc2bcb`).
- Confirmed all three source commits appear in the QA audit ledger. Public rendering was unconfirmed at the time of the graphics update.

## 2026-12-13 — Regional homepage scenery

Added 39 credited Wikimedia Commons landscape and townscape photographs across 19 Mid-Atlantic locations. The homepage selects a banner on reload.

## 2026-12-14 — In-Depth editorial standard

Added open research, claim-level citations, and proportionate review of applicable guidelines to the instructions for new and revised In-Depth chapters.

## 2026-12-15 — Historical Family Medicine review index

Indexed September and October account-search records by date, linked archived full texts, and preserved recovered passages and dated recap sections with provenance in account-research/2026-09-to-10.

## 2026-12-15 — Daily audio playlists

Added a newest-first continuous daily brief playlist with backup recordings and an independent AM Music Player. Open Playlists from the homepage audio section or navigation drawer.

## 2026-12-16 — Playlists navigation

Added a visible homepage header link and bottom navigation entry for Playlists, and included Playlists alongside Audio in shared navigation.

## 2026-12-17 — In Depth evidence chapters

Revised all 14 chapters with dedicated pages, source-specific citations, dated brief provenance, clinical controversies, key points, accessible quantitative comparisons where applicable, and written and narration TXT downloads. Added V1 source-access disclosures and links to the prior revision. No audio generated.
