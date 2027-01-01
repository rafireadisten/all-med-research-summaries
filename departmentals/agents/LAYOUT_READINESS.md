# All Medicine CMO — Departmental workflow and site readiness

**Baseline audited:** December 31, 2026 (Eastern), repository main 92d071b92347b0900f1c727d99fc2e45323ea15b. Snapshot, not a second publication calendar. Counts refer to indexed Departmentals written reviews and actual specialty audio registry entries; draft audio is not approved audio. The AI CMO and chair roles are editorial/research agents, not licensed clinicians.

## Runtime integration

Existing authorized operations are responsible for execution: morning CMO executive report by 04:00 Eastern (read-only), master scheduled specialty production at 06:00 Eastern, and CMO recovery at 12:30 Eastern. The former date-only inaugural task remains inactive after its approved dates. No new recurring task, paid provider, or simultaneous writer is required.

At the beginning of each run: pin current main, read root EDITORIAL_POLICY.md, agent registry, shared AGENTS.md and CMO AGENTS.md. Resolve the exact published-policy due track and date before opening the specific current chair's AGENTS.md. Record role ID, file path and pinned Git SHA in the editorial audit/handoff. For exact-date exceptions, verify the date; verify effective dates and day/ordinal/interval constraints using canonical planner. Do not activate January-designated role files based on role names or planning dates. Reconcile their mappings against the approved live registry first.

Every edition passes source verification, study-level/whole-draft dedup, quantitative/editorial and narration fidelity checks. Save indexed written review, separate machine-friendly narration TXT, exact source/script checksums, audit and change log/evidence tracking. Eligible audio uses existing Kokoro CPU pipeline; no paid fallback or unauthorized retrospective rendering. Verify actual public links, reader/player version, duration/decode, and status. Chair reports to CMO, CMO consolidates privately. Preserve existing recordings and distinguish text, approved audio, draft, hold and scheduled work.

## Canonical current roles — archive readiness

| Track ID / department | Written | Approved Kokoro | Draft audio | CMO next action |
|---|---:|---:|---:|---|
| general-medicine | 2 | 1 | 0 | Dec 6 lacks narration script/audio; retrospective repair separately scoped. |
| hematology | 2 | 2 | 0 | Maintain. |
| oncology | 2 | 2 | 0 | Maintain. |
| hospital-medicine | 4 | 3 | 0 | Dec 7 lacks script/audio; retrospective repair separately scoped. |
| gynecology | 1 | 1 | 0 | Maintain. |
| breast-medicine-surgery | 1 | 1 | 0 | Maintain. |
| cardiovascular | 4 | 3 | 0 | Dec 8 lacks script/audio; retrospective repair separately scoped. |
| cerebrovascular | 1 | 1 | 0 | Maintain. |
| outpatient-neurology | 2 | 1 | 0 | Dec 9 lacks script/audio; retrospective repair separately scoped. |
| general-gi | 0 | 0 | 0 | Empty archive section; check actual scheduled coverage, not a claim of overdue work. |
| hepatopancreatobiliary | 2 | 1 | 0 | Dec 9 lacks script/audio; retrospective repair separately scoped. |
| colorectal-surgery | 1 | 1 | 0 | Maintain. |
| pulmonary-sleep | 3 | 1 | 1 | Today's Dec 31 due; Dec 10 lacks script/audio, Dec 17 draft. |
| interventional-thoracic | 3 | 1 | 1 | Today's Dec 31 due; Dec 10 lacks script/audio, Dec 17 draft. |
| vascular-surgery | 3 | 1 | 1 | Dec 11 lacks script/audio, Dec 18 draft. |
| general-trauma-surgery | 3 | 1 | 1 | Dec 11 lacks script/audio, Dec 18 draft. |
| podiatry | 0 | 0 | 0 | Canonical legacy start Jan 8; confirm against reconciled calendar. |
| nephrology | 3 | 1 | 1 | Dec 12 lacks script/audio, Dec 19 draft. |
| urology | 3 | 1 | 1 | Dec 12 lacks script/audio, Dec 19 draft. |
| outpatient-pediatrics | 1 | 1 | 0 | Inaugural exact-date Dec 27 delivered; recurring scope pending reconciliation. |
| pediatric-hospital-medicine | 1 | 1 | 0 | Inaugural exact-date Dec 28 delivered; pending recurring scope. |
| pediatric-emergency-medicine | 1 | 1 | 0 | Inaugural exact-date Dec 28 delivered; pending recurring scope. |
| pediatric-intensive-care | 1 | 1 | 0 | Inaugural exact-date Dec 28 delivered; pending recurring scope. |
| general-restorative-dentistry | 1 | 1 | 0 | Inaugural exact-date Dec 30 delivered; pending recurring scope. |
| endodontics | 1 | 1 | 0 | Inaugural exact-date Dec 30 delivered; pending recurring scope. |
| periodontics | 1 | 1 | 0 | Inaugural exact-date Dec 30 delivered; pending recurring scope. |
| oral-maxillofacial-surgery | 1 | 1 | 0 | Inaugural exact-date Dec 30 delivered; pending recurring scope. |
| **Total** | **48** | **31** | **6** | **11 written editions without indexed audio; prospectively prioritize Dec 31 due tracks.** |

The six drafts remain labeled. No automatic promotion, rerender or historical audio backfill from this inventory. Two empty sections do not establish missed scheduled publications. The five Dec 20–23 approved historical written and matching Kokoro recordings are already complete.

## Proposed site layout — January planning only

The 68 designated chairs are documented in [registry.json](registry.json) and [the role directory](january-designated/). Each requires exact approved canonical track ID mapping, stable group taxonomy, role instructions, due-date fixture tests, specialist source/data checks and the common release contract. The following are coverage groups, not independent jobs or instructions to launch:

| Proposed group / calendar cluster | Work to prepare |
|---|---|
| Monday acute and surgical | Hospital, emergency, critical care, general/trauma/surgical critical care/oncologic surgery; infectious disease, anesthesia/perioperative, transplant, interventional and diagnostic radiology/nuclear medicine; acute pediatric trio. Preserve distinct acute-care reviews and shared specialty/cohort dedup. |
| Tuesday cardiovascular, vascular, metabolic and eye care | Cardiology, CV surgery, interventional cardiology, vascular, endocrine, EP, combined optometry/ophthalmology/ophthalmic surgery. Keep embedded eye subspecialty sections without multiplying assignments. |
| Wednesday pulmonary, GI, ENT, allergy and dental | Pulmonary, thoracic, interventional pulmonary, sleep, HPB/colorectal/GI, ENT, allergy, dentistry, endodontics, periodontics, OMFS. Support distinct edition sections and audit exact rotations. |
| Thursday neurologic, primary care and behavioral | Primary care, outpatient and neurovascular neurology, cerebrovascular/neuroendovascular surgery, cranial/spinal neurosurgery and orthopaedic spine, psychiatry, dermatology. Explicit combined scope leads and psychiatric topic rotation. |
| Friday musculoskeletal, rehabilitation and integrative | Hospital recap, PM&R, ortho trauma, podiatry, general orthopedic/sports, pain, rheumatology, OMT, integrative, reconstructive/plastic/hand surgery, occupational/environmental medicine. Distinguish orthopedic trauma, spine, general ortho and sports tracks; ensure planned orthopedics layout has clear section and no duplicate issue. |
| Saturday renal/hematologic/immunologic | Hematology/complex VTE, nephrology, clinical immunology, medical genetics; confirm exact substitution intervals. |
| Sunday primary/pediatric/oncologic/genitourinary | Primary care, general outpatient pediatrics, medical/breast/gynecologic and surgical oncology, urology, gynecologic medicine, non-oncologic breast, geriatrics. Keep embedded radiation oncology and hospice/palliative scope; preserve recurring versus monthly roles. |

Revised calendar/historical archive changes require separate approval and reconciliation. A role document alone does not activate a chair or publish an edition. Combined/embedded clinical sections are not independently scheduled unless the approved canonical registry says so.

## Designated role grouping inventory (68 unique roles)

| Area | Count | Roles |
|---|---:|---|
| Primary/community & population | 5 | Primary Care; General Outpatient Pediatrics; Geriatric Medicine; Occupational & Environmental Medicine; Integrative Medicine. |
| Acute/hospital/critical & pediatric | 7 | Hospital Medicine; Emergency Medicine; Critical Care; Surgical Critical Care; Pediatric Hospital Medicine; Pediatric Emergency Medicine; Pediatric Intensive Care. |
| Surgical/perioperative/procedural | 9 | General Surgery; Trauma Surgery; Anesthesiology; Perioperative Medicine; Transplant Surgery; Interventional Radiology; Diagnostic Radiology/Nuclear Medicine; Plastic/Reconstructive Surgery; Hand Surgery. |
| Cardiovascular/metabolic | 6 | Cardiovascular Medicine; Cardiovascular Surgery; Interventional Cardiology; Vascular Surgery; Endocrinology/Metabolism; Clinical Cardiac Electrophysiology. |
| Pulmonary/thoracic | 4 | Pulmonary Medicine; Thoracic Surgery; Interventional Pulmonology; Sleep Medicine. |
| Neuro/behavioral | 7 | Outpatient Neurology; Neurovascular Medicine; Cerebrovascular Surgery; Cranial Neuroendovascular Surgery; Spinal Neurosurgery/Orthopedic Spine; General Cranial Neurosurgery; Psychiatry/Behavioral Medicine. |
| Musculoskeletal/rehabilitation | 6 | PM&R/rehab/PT/OT; Orthopedic Trauma; General Orthopedic Surgery/Sports Medicine; Podiatric Medicine/Surgery; Pain Medicine; Osteopathic Medicine/OMT. |
| GI/abdominal | 3 | Hepatobiliary/Pancreatic Surgery; Colorectal Surgery; Gastroenterology/HPB Medicine. |
| Oncology/hematology | 5 | Surgical Oncology; Medical Oncology; Breast Oncology; Gynecologic Oncology; Hematology/Complex VTE. |
| Dental/head & neck/eyes | 6 | ENT/Head & Neck Surgery; General/Restorative Dentistry; Endodontics; Periodontics; OMFS; Optometry/Ophthalmology/Ophthalmic Surgery. |
| Immune/microbial/skin/genetic | 6 | Infectious Disease; Allergy Medicine; Clinical Immunology; Rheumatology; Dermatology/Mohs; Medical Genetics/Genomics. |
| Renal/reproductive | 4 | Nephrology; Urology/Urologic Surgery; Women's Health/Gynecology; Non-oncologic Breast. |
| **Total** | **68** | All designated, pending approved exact canonical bindings. |

## Site engineering follow-up (not deployed by this report)

Existing entry points: [Specialty Weeklies](https://rafireadisten.github.io/all-med-research-summaries/specialty-weekly.html), [All Specialties Playlist](https://rafireadisten.github.io/all-med-research-summaries/all-specialties-playlist.html), [Today](https://rafireadisten.github.io/all-med-research-summaries/today.html). Preserve legacy `?mode=read#specialty-section-<track_id>` deep links. The legacy date matcher does not yet cover all proposed interval/revision semantics; calendar/role mapping and renderer tests must be coordinated at cutover.

- The current specialty page uses static 27 TRACKS and 17 grouped department categories in `dist/specialty-weekly.js`. Group-level slot readiness can appear complete when only one of multiple due editions is ready. Test and report each exact track/date separately; a group is complete only when every required edition has the appropriate stage.
- Derive future layout from the active canonical policy and reconciled track/group mappings, not a manually duplicated list; unknown tracks should show a meaningful unclassified/held state instead of silently disappearing into a miscellaneous group.
- On the Specialty Weeklies calendar and archive, Today, Recently and All Specialties Playlist, expose the correct specialty edition, text/read-along, TXT and audio/download only when actually eligible. Use the approved primary ahead of a draft/fallback, bind read-along to exact spoken script and clearly label drafts. Preserve previous path/edition history, accessibility controls and playback continuity.
- Test old dates, exact inaugurals, Jan 1 transition and ordinal/interval fixtures, mobile/read-along, loop behavior, per-track readiness, out-of-scope dates, no duplicate index records, and approved-versus-draft precedence. Verify actual deployed artifact/links separately.
- Keep site-design tasks and feature budgets separate. Use the existing CMO recovery for missing eligible content, not competing schedulers or broad links sweeps. Existing approved production must not be blocked by an unapproved broader layout change.

## Operational priorities

1. Dec 31: Pulmonary/Sleep and Interventional Pulmonary/Thoracic Surgery. Use active chair profiles and complete the written/narration/audio/site handoff.
2. Next: review 11 legacy script gaps and six labeled drafts under a separately authorized editorial/audio scope; retain evidence limitations.
3. Reconcile January calendar and track-to-role mapping, including orthopedic surgery, with human approval before committing/deploying new coverage. Stage and test the data-driven layout and track-specific readiness together; retain December records intact.
