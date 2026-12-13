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
