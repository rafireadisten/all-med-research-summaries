# All Medicine editorial policy v1.1

Effective 2026-12-11 (America/New_York). Applies prospectively to All Medicine research summaries and daily briefs. Historical records are not retroactively relabeled or released.

## Verification classifications

- V0 — no source verification.
- V1 — AI source check against accessible material.
- V2 — separate enhanced AI cross-check.
- V3 — human research editor with medical training.
- V4 — licensed physician review with relevant expertise.

Record only checks that actually occurred. AI may record a human review only when the review is documented. Verification status is separate from evidence strength, clinical influence, and publication approval.

## Required footer and automatic approval

End each written article summary and any narration source text with the following visible Markdown footer. Use the codes exactly as shown and replace the placeholders with actual review details.

```markdown
**Verification: V0/V1/V2/V3/V4 (choose one)** | **Source access:** none / abstract / full text (identify the scope actually used for each reference; specify limited access where needed) | **References:** direct URLs checked, or none checked | **Review date:** YYYY-MM-DD (Eastern time) | **Reviewer type:** actual reviewer type
```

For a multi-article brief, place the footer at the bottom of each article summary and end the brief with a short **Verification coverage** footer listing the number at each level and material access gaps. Preserve these footers in the public rendering and the archived Markdown.

When the AI has assigned and written the actual level and validated all required disclosures for the exact text being released, the summary is automatically approved for **written publication** under the owner's standing authorization. GitHub Pages is the source of truth for All Medicine; the ChatGPT Site mirrors the public GitHub Pages deployment. No separate manual sign-off is required. Record **Publication approval: AUTO-APPROVED** in the brief's final footer (or alongside the verification footer for a standalone summary). A missing or inaccurate disclosure keeps the affected content **HOLD** until corrected and revalidated. Never infer approval from the presence of a code alone. Unverified V0 material may be released only if it is explicitly labeled preliminary and unverified, without unsupported clinical claims or prescribing guidance. Never invent sources, citation counts, or checks.

Preserve the written text, disclosures, approval status, and correction history in the GitHub archive. Revalidate any correction before release and keep the audit trail. Approval is not a substitute for clinical review, and it is not proof of a successful Site update. Verify the live write and report publication failures separately from approval and archival status.

## Audio authorization — December 10, 2026

The owner authorized wiring up and activating ElevenLabs audio for daily research briefs on December 10, 2026. Audio generation and AUDIO_ENABLED may therefore be enabled using the existing configured service and voice. Reviewed scripts require documented approval; labeled drafts follow the rule below. Tie both to the exact source hash and retain verification disclosures in the source text. The workflow serves the existing GitHub Pages deployment.

The owner also authorizes public **audio drafts** on GitHub Pages. A draft may be queued with `release_as_draft: true` and `approved: false` if it is tied to the exact source hash and clearly says “Audio draft” in both the playback view and narration. Its verification code, source access, references, review date, and reviewer type must be recorded. Present unverified material as preliminary, without unsupported clinical facts or prescribing guidance. Draft release conveys no clinical approval and does not release its written source. The written publication gate above still applies. Historical voice assets retain their actual status.

## Full daily brief narration — December 11, 2026

The owner authorizes ElevenLabs to read the complete approved text of each new
daily brief. For this automatic workflow, use the indexed dated TXT and the
same written publication gate as GitHub Pages. Read the original BLUF, PICO-T,
biomedical and clinical takeaways, limitations and verification disclosures.
Clean formatting for speech and keep direct source URLs in the written brief.
Tie the recording to the exact archived source hash. Written publication
approval does not confer independent clinical review. The existing manual
narration and audio draft rules still apply to separately scripted recordings.


## Listener-friendly daily narration — effective December 15, 2026

This section supersedes verbatim reading of the written daily brief. Both the
primary ElevenLabs engine and offline fallback use the same approved narration
block in the dated TXT, delimited by standalone BEGIN AUDIO NARRATION and
END AUDIO NARRATION lines. The written edition retains complete EQD, AQD, QCR,
PICOT, exact sample sizes, confidence intervals, p values, references and
verification disclosures. Validate the spoken adaptation against those fields
before automatic approval. Do not silently generate audio if the block is absent
or fails validation. Existing recordings remain unchanged.

Use natural clinical language, approximate sample sizes and memorable rounded
outcomes, such as about 700 participants, one in ten, or roughly half. Preserve
comparators, units, time horizons, effect direction, absolute versus relative
effects, and clinically consequential safety findings. State whether the main
result was statistically significant, not statistically significant, or whether
significance was not established/reported, as actually supported by the source
and analysis. Never equate nonsignificance with equivalence, infer significance
from rounding, or describe an exploratory result as definitive. Preserve exact
safety-critical thresholds when needed rather than rounding them misleadingly.
Avoid speaking exact statistical strings, confidence intervals, p values,
influence scores, bibliographic identifiers and repeated source notices. Give
one edition-level AI review disclosure, with actual limitations. The narration
block must not contain a reference announcement: the shared audio engine appends
one at the very end: "Reference source links for all cited and reviewed articles
are available in the AI-written brief text." Maintain the written publication
gate and exact source hash; no new clinical review is implied.

## In-Depth chapters: research, citations and guidelines

For each new or substantively revised chapter, prioritize relevant open-access primary medical research. Explain the study population, comparison, clinically important outcomes and limitations. Cite material findings where discussed and give a chapter bibliography with author, title, journal or issuing body, year, and DOI, PMID or official link. Link directly to freely accessible full text when available and identify abstract-only review.

Where a current guideline addresses the clinical question, consult the issuing organization’s recommendation and cite its version, date and relevant section. Summarize the applicable population, recommendation and reported strength or certainty. Explain whether the reviewed research supports the guidance, raises an unresolved question, or appeared after the guideline. Keep review depth proportional to relevance and source access. If a relevant guideline could not be verified, say so briefly.


## Specialty Weekly / Departmentals written and narration format — effective December 23, 2026

Issue every scheduled written specialty review irrespective of audio eligibility. Follow the daily brief editorial sequence: full department name and edition date, rolling 90-day evidence window, executive BLUF, ranked article summaries with PICOTT, EQD, AQD, QCR, clinical implications, limitations and safety, influence scores, source links and actual per-article verification. Include a relevant foundational science reference and close the written clinical review with a department-specific synthesis and explicit department name.

Attach the complete listener-friendly adaptation to the same archived written edition, before its final verification coverage, correction history and publication approval footer. Use exactly one standalone BEGIN AUDIO NARRATION line and one END AUDIO NARRATION line. Export the identical spoken block as a standalone TXT for machine narration. Begin with “Audio draft.” when applicable, then “Welcome to All Medicine Specialty Weekly, Department of [full department name].” State the edition date and actual review limitations. Close the spoken block with “This concludes the All Medicine Specialty Weekly Research Review from the Department of [full department name].” Retain sample sizes, comparators, time horizons, rounded clinical outcomes, effect direction, supported statistical significance and clinically consequential harms/thresholds. Keep raw statistical notation, citation scores and URLs in the written portion; append the shared reference announcement only once at synthesis. Validate spoken fidelity against the written evidence before approval.

Do not overwrite historical recording-linked source files or relabel their verification. Preserve original hashes and publish corrections as versioned artifacts with explicit provenance. Text readiness is independent of audio approval. Kokoro CPU narration is authorized for every current-day scheduled approved specialty edition, with a 15-minute target, no weekly cap, no retrospective synthesis and no paid fallback. Preserve exact source hashes and deduplication. This section does not alter daily, monthly or In-Depth production.


## Editorial coverage calendar — effective December 23, 2026

The following machine-readable schedule is the canonical publication coverage calendar. Update this JSON block when the owner changes calendar coverage; the public How page and Specialty Weekly calendar are generated from it at deployment. Production tasks must consult this block before selecting due topics and tracks. Earlier conflicting calendar prose is superseded for prospective editions only. Existing archive dates and audio authorizations remain unchanged. Wednesday tracks follow the owner's previously approved first/third and second/fourth ordinal rotation; a selected audio track may add a written edition on its weekday. Daily coverage uses the controlling 120-day daily brief rotation, not the older all-specialties-every-day instructions.

<!-- BEGIN EDITORIAL SCHEDULE -->
```json
{
  "version": 1,
  "effective": "2026-12-23",
  "timezone": "America/New_York",
  "daily": {
    "time": "03:30",
    "windowDays": 120,
    "standing": [
      "Family Medicine, General Internal Medicine and Hospital Medicine",
      "Emergency Medicine case review",
      "Cardiology Research",
      "Intensive Care Research",
      "Diabetes Research"
    ],
    "rotation": [
      [
        "Vascular Surgery",
        "Neurotrauma",
        "HPB Surgery (pancreatic focus)",
        "Urologic Oncology / Urogynecology",
        "Hematology",
        "Orthopedic Rehabilitation / PM&R / Physical Therapy",
        "Psychology / Counseling / Psychoanalysis / Neuropsychology",
        "WHO surveillance"
      ],
      [
        "Vascular Surgery",
        "Pulmonary",
        "Neurology",
        "Gastroenterology",
        "Nephrology",
        "Endocrinology",
        "Hematology",
        "Orthopedic Trauma Surgery",
        "General Psychiatry",
        "CDC / national surveillance"
      ],
      [
        "Cardiovascular Surgery",
        "Thoracic Surgery",
        "Neurosurgery",
        "General Surgery",
        "Urology",
        "Oncology",
        "Orthopedic Sports Medicine",
        "Addiction Psychiatry",
        "CDC / national surveillance",
        "Medical Humanities"
      ],
      [
        "Vascular Surgery",
        "Pulmonary",
        "Neurology",
        "Colorectal Surgery",
        "Nephrology",
        "Hematology",
        "Orthopedic Reconstructive / Joint Surgery",
        "General Psychiatry",
        "NYS Department of Health",
        "Health Systems / Health Policy"
      ],
      [
        "Cardiovascular Surgery",
        "Thoracic Surgery",
        "Neurosurgery",
        "General Surgery",
        "Urology",
        "Oncology",
        "Orthopedic Sports Medicine",
        "Addiction Psychiatry",
        "CDC / national surveillance",
        "Medical Humanities"
      ],
      [
        "Vascular Surgery",
        "Pulmonary",
        "PM&R",
        "Gastroenterology",
        "Nephrology",
        "Hematology",
        "Orthopedic Trauma Surgery",
        "General Psychiatry",
        "NYS Department of Health",
        "Health Systems / Health Policy"
      ],
      [
        "Pulmonary",
        "Stroke / Cerebrovascular / Neurovascular",
        "General Surgery",
        "Urology",
        "Endocrinology",
        "Oncology",
        "Orthopedic Trauma Surgery",
        "Psychology / Counseling / Psychoanalysis / Neuropsychology",
        "CDC / national surveillance",
        "Medical Humanities"
      ]
    ],
    "optional": "Other independently pivotal specialties and trending research; evidence-gap notices where scheduled coverage has no qualifying study.",
    "closing": "Key Takeaways Review and one actionable closing takeaway."
  },
  "departmentals": {
    "time": "08:00",
    "windowDays": 90,
    "tracks": [
      {
        "id": "general-medicine",
        "label": "General Medicine — Family Medicine, outpatient Internal Medicine and Pediatrics",
        "group": "general",
        "day": 0,
        "ordinals": [
          1,
          3
        ]
      },
      {
        "id": "hematology",
        "label": "Hematology",
        "group": "oncology",
        "day": 0,
        "ordinals": [
          2,
          4
        ]
      },
      {
        "id": "oncology",
        "label": "Oncology",
        "group": "oncology",
        "day": 0,
        "ordinals": [
          2,
          4
        ]
      },
      {
        "id": "hospital-medicine",
        "label": "Hospital Medicine, inpatient Internal Medicine, Critical Care and Emergency Medicine",
        "group": "hospital",
        "day": 1
      },
      {
        "id": "gynecology",
        "label": "Gynecology",
        "group": "gynecology",
        "day": 1,
        "from": "2026-12-28"
      },
      {
        "id": "breast-medicine-surgery",
        "label": "Breast Medicine and Surgery",
        "group": "breast",
        "day": 1,
        "from": "2026-12-28"
      },
      {
        "id": "cardiovascular",
        "label": "Cardiology, Electrophysiology and Cardiovascular Surgery",
        "group": "cardiac",
        "day": 2
      },
      {
        "id": "cerebrovascular",
        "label": "Stroke, Vascular Neurology and Cerebrovascular Surgery",
        "group": "neurovascular",
        "day": 3,
        "ordinals": [
          1,
          3
        ]
      },
      {
        "id": "outpatient-neurology",
        "label": "Office Neurology, Movement Disorders, Parkinson’s Disease, Cognitive Disorders, Headache and Neuropathy",
        "group": "office-neurology",
        "day": 3,
        "ordinals": [
          2,
          4
        ]
      },
      {
        "id": "general-gi",
        "label": "General Gastroenterology and GI Surgery",
        "group": "gi",
        "day": 3,
        "ordinals": [
          1
        ]
      },
      {
        "id": "hepatopancreatobiliary",
        "label": "Hepato-Pancreato-Biliary Medicine and Surgery",
        "group": "hpb",
        "day": 3,
        "ordinals": [
          2,
          3
        ]
      },
      {
        "id": "colorectal-surgery",
        "label": "Colorectal Surgery",
        "group": "colorectal",
        "day": 3,
        "ordinals": [
          4
        ]
      },
      {
        "id": "pulmonary-sleep",
        "label": "General Pulmonary and Sleep Medicine",
        "group": "pulmonary",
        "day": 4
      },
      {
        "id": "interventional-thoracic",
        "label": "Interventional Pulmonary and Thoracic Surgery",
        "group": "pulmonary",
        "day": 4
      },
      {
        "id": "vascular-surgery",
        "label": "Vascular Surgery",
        "group": "surgery",
        "day": 5
      },
      {
        "id": "general-trauma-surgery",
        "label": "General Surgery, Trauma and Surgical Critical Care",
        "group": "surgery",
        "day": 5
      },
      {
        "id": "podiatry",
        "label": "Podiatric Medicine and Surgery",
        "group": "podiatry",
        "day": 5,
        "ordinals": [
          2,
          4
        ],
        "from": "2027-01-08"
      },
      {
        "id": "nephrology",
        "label": "Nephrology",
        "group": "renal",
        "day": 6
      },
      {
        "id": "urology",
        "label": "Urology",
        "group": "renal",
        "day": 6
      },
      {
        "id": "ent-general",
        "label": "General Otolaryngology and Rhinology",
        "group": "ent",
        "day": 2,
        "ordinals": [
          1
        ],
        "from": "2027-01-05"
      },
      {
        "id": "ent-otology",
        "label": "Otology, Neurotology and Audiology",
        "group": "ent",
        "day": 2,
        "ordinals": [
          2
        ],
        "from": "2027-01-05"
      },
      {
        "id": "ent-laryngology",
        "label": "Laryngology, Airway and Sleep Surgery",
        "group": "ent",
        "day": 2,
        "ordinals": [
          3
        ],
        "from": "2027-01-05"
      },
      {
        "id": "ent-head-neck",
        "label": "Head and Neck Oncology and Reconstructive Surgery",
        "group": "ent",
        "day": 2,
        "ordinals": [
          4
        ],
        "from": "2027-01-05"
      },
      {
        "id": "dentistry",
        "label": "General Dentistry and Oral Medicine",
        "group": "dental",
        "day": 3,
        "ordinals": [
          1
        ],
        "from": "2027-01-06"
      },
      {
        "id": "endodontics",
        "label": "Endodontics",
        "group": "dental",
        "day": 3,
        "ordinals": [
          2
        ],
        "from": "2027-01-06"
      },
      {
        "id": "periodontics",
        "label": "Periodontics",
        "group": "dental",
        "day": 3,
        "ordinals": [
          3
        ],
        "from": "2027-01-06"
      },
      {
        "id": "oral-maxillofacial-surgery",
        "label": "Oral and Maxillofacial Surgery",
        "group": "dental",
        "day": 3,
        "ordinals": [
          4
        ],
        "from": "2027-01-06"
      }
    ],
    "notes": "First/third Wednesday cerebrovascular; second/fourth Wednesday office neurology. GI rotation uses ordinal Wednesdays. Fifth Sunday and fifth Wednesday have no mandatory base specialty editions. Starting January 8, 2027, issue Podiatric Medicine and Surgery on the second Friday (diabetic foot disease and limb preservation) and fourth Friday (foot and ankle surgery and biomechanics). Starting January 2027, ENT rotates on first through fourth Tuesdays and Dental Medicine on first through fourth Wednesdays; fifth occurrences have no mandatory ENT or dental edition."
  },
  "inDepth": {
    "time": "05:00",
    "frequency": "Daily"
  },
  "monthly": {
    "time": "12:00",
    "frequency": "Third Friday of each month",
    "sections": [
      "Outpatient Family Medicine",
      "Hospital Medicine",
      "Neurology and Neurosurgery",
      "Cardiology",
      "Diabetes Mellitus",
      "Oncology",
      "Hematology",
      "Variety",
      "Osteopathic Medicine"
    ]
  },
  "audio": {
    "start": "2026-12-28",
    "perWeek": null,
    "targetMinutes": 15,
    "rotation": [],
    "notes": "All current-day scheduled approved specialty editions; Kokoro CPU only, no weekly cap, no retrospective synthesis or paid fallback.",
    "provider": "Kokoro",
    "mode": "all-current-day-approved"
  }
}
```
<!-- END EDITORIAL SCHEDULE -->

## Podiatry Departmental

Starting January 8, 2027, issue Podiatric Medicine and Surgery on the second Friday (diabetic foot disease and limb preservation) and fourth Friday (foot and ankle surgery and biomechanics). Use track_id and department_id podiatry, ID departmental-YYYY-MM-DD-podiatry. Select 3–5 qualifying studies from 90 days using the All Med Influence Score. Cross-check Friday vascular and surgical reviews for overlap. Report evidence gaps without padding. Target 15 minutes of Kokoro narration per approved edition.

## Controlling specialty audio update — December 25, 2026
Kokoro CPU only: automatically narrate every current-day scheduled approved specialty when its matching validated text is available. No weekly cap or rotation-only extra editions. No retrospective synthesis, ElevenLabs or GPT fallback. Preserve existing audio, source matching and validation. This supersedes conflicting specialty audio instructions only.

## ENT and Dental Medicine Departmentals — December 25, 2026
Starting January 5 and 6, 2027 respectively, publish the four ENT and four dental tracks in the canonical ordinal rotation. Preserve all existing tracks. Coordinate adjacent head, neck and oral health topics and deduplicate against other editions. In months when the first Wednesday precedes the first Tuesday, the independent ordinal schedule may not align the two topics; do not shift or omit either edition without a future policy amendment.

Search specialty and broader open medical, biomedical, clinical and translational journals: JAMA Otolaryngology–Head & Neck Surgery, Otolaryngology–Head and Neck Surgery, The Laryngoscope, International Forum of Allergy & Rhinology, Head & Neck, Laryngoscope Investigative Otolaryngology, Journal of Otolaryngology–Head & Neck Surgery, BMC Oral Health, BDJ Open, International Dental Journal, Clinical and Experimental Dental Research, Journal of Clinical and Experimental Dentistry, Journal of Oral Biology and Craniofacial Research, Journal of Periodontal & Implant Science, European Endodontic Journal, Restorative Dentistry & Endodontics, Maxillofacial Plastic and Reconstructive Surgery, Frontiers in Oral Health, Dentistry Journal, JADA, Journal of Dental Research, Journal of Dentistry, Clinical Oral Investigations, Oral Diseases, Journal of Endodontics, International Endodontic Journal, Journal of Periodontology, Journal of Clinical Periodontology, Periodontology 2000, Journal of Oral and Maxillofacial Surgery, International Journal of Oral and Maxillofacial Surgery, British Journal of Oral and Maxillofacial Surgery, Oral Surgery Oral Medicine Oral Pathology Oral Radiology, Clinical Oral Implants Research, Oral Oncology, Dental Materials, Biomaterials, PLOS ONE, PLOS Medicine, JAMA Network Open, BMJ Open, BMC Medicine, Scientific Reports, Nature Communications, Science Advances, eLife, iScience, Cell Reports Medicine, Communications Medicine, Antibiotics and BMC Public Health. Assess article-level access, study quality and license rather than assuming journal-wide availability. Select 3–5 qualifying studies in rolling 90 days by influence and applicability; report gaps without padding.

Text first for every scheduled department: save full evidence review as dist/briefs/departmental-YYYY-MM-DD-TRACK.txt with PICOTT, EQD/AQD/QCR, limitations, harms, sources and actual verification status; include one BEGIN AUDIO NARRATION and END AUDIO NARRATION block. Save identical block contents to dist/briefs/departmental-YYYY-MM-DD-TRACK-narration.txt, plain spoken English with clinical numbers preserved, no raw URLs, markdown tables or statistical notation. Verify exact matching before synthesis. Use the existing Native Voice Engine Kokoro CPU backend only, target 15 minutes, preserve source/script/audio checksums and validate MP3 before indexing. No paid fallback or new retrospective synthesis. Publish eligible written files independently of audio; audio failure must not prevent written issuance. Use existing dist/briefs.js, dist/audio/index.json and shared specialty pages; do not create separate department storage.
