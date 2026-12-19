# All Medicine Departmentals v0.1

Independent specialty research series, separate from daily, monthly and In Depth products. Each scheduled track is a distinct 45–60 minute recording and written review. The canonical machine-readable schedule is [schedule.mjs](dist/departmentals/schedule.mjs). Eastern time; Sunday rotation is ordinal within each calendar month. Fifth Sundays have no required edition. The rolling evidence interval includes the edition date and preceding 89 calendar dates; only articles already published at the search cutoff qualify. Older pivotal references are context only.

## Channels

- Sunday (1, 3 Sunday of month): **General Medicine** — Family Medicine; Outpatient Internal Medicine; Outpatient Pediatric Medicine. Priority sources: NEJM, JAMA, Annals of Internal Medicine, Annals of Family Medicine, Pediatrics, JAMA Pediatrics, BMJ.
- Monday: **Hospital & Emergency Medicine** — Hospital Medicine; Inpatient Internal Medicine; Inpatient Critical Care; Emergency Medicine. Priority sources: Journal of Hospital Medicine, JAMA Internal Medicine, Critical Care Medicine, Annals of Emergency Medicine.
- Tuesday: **Cardiovascular Medicine** — Cardiology; Electrophysiology; Cardiovascular Surgery. Priority sources: JACC, Circulation, European Heart Journal, Heart Rhythm, JTCVS.
- Wednesday: **Cerebrovascular Medicine & Surgery** — Stroke Neurology; Neurovascular Surgery; Cerebrovascular Medicine and Surgery; Neuroendovascular and Neurointerventional Medicine and Surgery. Priority sources: Stroke, Neurology, JAMA Neurology, Neurosurgery, Journal of Neurosurgery, Journal of NeuroInterventional Surgery.
- Thursday: **Outpatient Pulmonary & Sleep Medicine** — Outpatient Pulmonary Medicine; Sleep Medicine. Priority sources: AJRCCM, CHEST, European Respiratory Journal, Thorax, SLEEP.
- Thursday: **Interventional Pulmonary & Thoracic Surgery** — Interventional Pulmonology; Thoracic Surgery. Priority sources: Annals of Thoracic Surgery, JTCVS, CHEST, Journal of Bronchology & Interventional Pulmonology.
- Friday: **Vascular Surgery** — Vascular Surgery. Priority sources: Journal of Vascular Surgery, EJVES, Annals of Vascular Surgery.
- Friday: **General, Critical Care & Trauma Surgery** — General Surgery; Critical Care Surgery; Trauma Surgery. Priority sources: Annals of Surgery, JAMA Surgery, Journal of Trauma and Acute Care Surgery.
- Saturday: **Nephrology** — Nephrology. Priority sources: JASN, CJASN, Kidney International, American Journal of Kidney Diseases.
- Saturday: **Urology** — Urology. Priority sources: Journal of Urology, European Urology, BJU International.
- Sunday (2, 4 Sunday of month): **Hematology** — Hematology. Priority sources: Blood, Blood Advances, American Journal of Hematology.
- Sunday (2, 4 Sunday of month): **Oncology** — Oncology. Priority sources: Journal of Clinical Oncology, Lancet Oncology, JAMA Oncology, Cancer Discovery, Annals of Oncology.

## Research workflow

1. Route due tracks and generate an edition ID from track + Eastern date. Search PubMed, Crossref, primary journals, society guidance and regulatory updates. Record query, cutoff and source access; include influential papers outside the priority list.
2. Deduplicate by DOI, PMID and trial identifier across daily and Departmentals archives. Allow a documented distinct specialty interpretation or materially new results; never present old work as new. Rank candidates using the proposed 0–100 specialty influence score (impact 30, rigor 25, applicability 20, novelty 10, corroboration/guideline relevance 10, recency 5). Each component must be documented and normalized 0–1; never invent citation counts. Influence is not evidence certainty or clinical verification.
3. Target 8–15 substantive articles without padding. Include BLUF, PICOT, exact quantitative data (sample size, arm outcomes, effect estimates, CI, p values, absolute effects, NNT/NNH where valid, follow-up, harms), AQD and quantitative clinical recall. Mark calculated vs reported and unavailable values. Explain limitations, conflicting evidence, guidelines and controversies.
4. Apply EDITORIAL_POLICY.md to the exact written artifact, including V0–V4, source access, URLs, review date, reviewer type and publication approval; keep verification distinct from approval and record corrections. Do not claim physician review without documentation. HOLD if disclosures fail validation. The existing daily automation and daily audio authorization are unchanged; no paid Departmentals synthesis is enabled by this patch.
5. Prepare a separate 45–60 minute narration script (target 55 min, approximately 6,300–8,400 words at 140 wpm); preserve sample sizes, clinically meaningful safety thresholds and humanized outcomes, significance and limitations. One edition-level review disclosure; one final reference notice, not per article. Avoid exact statistical strings in spoken text. Never pad a thin evidence week. Tie approved audio to source hash and label drafts explicitly. Obtain applicable authorization before paid audio.
6. Archive artifacts under dist/departmentals/editions/<track>/<date>/; store review.txt, narration.txt and optional authorized audio.mp3. Update index.json only for real artifacts that are eligible for public release; each entry includes id, track, date, title, review (relative path), optional audio (relative path), verification, approval, optional audioStatus. Validate links, source hash, runtime and publication. No synthetic or scheduled-only entries in archive.

## Rollout

This commit adds the channel calendar, scoring helper, tests, empty publication index and dark-theme entry page. It does not run research searches, create completed editions, enable paid audio, or provision a separate GitHub scheduler. Research automation and artifact ingestion require subsequent integration. Run `node tests/departmentals-schedule.test.mjs` to validate schedule rules.
