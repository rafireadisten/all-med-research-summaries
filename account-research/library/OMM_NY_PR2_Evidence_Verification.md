# OMM-NY PR #2 — evidence verification and proposed corrections
Review date: 11/17/26. RESEARCH DRAFT — HUMAN CLINICAL APPROVAL NOT GRANTED.

Reviewed snapshot: [PR #2](https://github.com/rafireadisten/open-medicine-manual-ny/pull/2), head `66dee22691f6faca4ee9b783f78a0af328e2c827`. Both JSON cards were read at this exact commit. PR remains open/draft; review-submission list is empty. The draft-audit passed at 2026-11-13 04:08 UTC (11/12/26 11:08 PM ET). This is a structural check, not clinical validation.

The two existing cards already disclose the class/population boundaries identified in the request. Neither should be characterized as claiming that its single trial proves the whole guideline recommendation. Their numerical summaries are accurate; the principal needs are greater reproducibility, eligibility detail, and metadata correction.

## Evidence verification matrix

| Item / existing JSON location | Finding | Verdict / proposed action |
|---|---|---|
| AF documents[0].highlight | Section 6.3.1 recommendation 2 is Class 1/A and favors DOACs for eligible AF patients without moderate/severe rheumatic mitral stenosis or mechanical valve. | Accurate paraphrase. Retain. The guideline also names mortality, stroke, systemic embolism and ICH as intended benefits. [G1] |
| AF documents[0].locator; x1.linkage_note | Section-specific reference 3 is ARISTOTLE. References 1–4 are RE-LY, ROCKET AF, ARISTOTLE and ENGAGE AF; 5–7 are syntheses. | Direct citation verified; whole-class conclusion rests on multiple studies. Retain existing limitation. [G1] |
| AF sources[0].title | Linked PMC version is Circulation, not JACC. | Correct publication metadata; guideline identity unchanged. [G1] |
| AF x1.picot.P/I/C/T | Enrollment count, comparator INR 2–3, median 1.8 years and noninferiority/superiority design match. | Expand P/I and analysis details using patch below. [T1] |
| AF x1.picot.O | Stroke/systemic embolism 1.27 vs 1.60%/year, HR 0.79 (95% CI 0.66–0.95); major bleeding 2.13 vs 3.09%/year, HR 0.69 (0.60–0.80); mortality HR 0.89 (0.80–0.99). | All accurate. Preserve annualized units and 95% CI interpretation. [T1] |
| CKD documents[0].highlight | Recommendation 3.7.2 is 1A: eGFR ≥20 with ACR ≥200, or HF irrespective of albuminuria. | Accurate selected-pathway summary; HF is the second arm of the same recommendation. [G2] |
| CKD documents[0].locator | S159 is valid summary location, but linkage lacks exact bibliography number. | Add S214–S215 and reference 513; supporting EMPA-KIDNEY reference 403. [G2] |
| CKD x1.picot.P/I/C/T | N=4,304; eGFR 25–75; ACR 200–5000; with/without T2D; dapagliflozin 10 mg/day vs placebo; median 2.4 years; double-blind, stopped early for efficacy. | Accurate. Add background therapy and exclusions. [T2, P2] |
| CKD x1.picot.O | 197/2152 vs 312/2152; 9.2% vs 14.5%; HR 0.61 (95% CI 0.51–0.72); NNT 19 (15–27). | Accurate. NNT pertains to trial follow-up, not one year; composite includes CV death, not solely kidney failure. [T2] |
| CKD x1.limitations | DAPA-CKD alone cannot cover eGFR 20–24, ACR <200, or the unrestricted-albuminuria HF arm. | Correct boundary already present. Also avoid extrapolation above enrolled eGFR/ACR limits. Early stopping limits longer-term certainty. |
| CKD supporting evidence | EMPA-KIDNEY extends enrollment below DAPA-CKD's lower eGFR limit. | Add context below, preserving one selected X1. Dedicated HF-trial appraisal remains outstanding. [T3] |
| CKD sources[2].verification | Portal lists 2027 public-review draft with 11/04/26 comment deadline. | “Public review as of 11/12” is temporally imprecise. Distinguish draft availability from open consultation. [S1] |
| Both approval/classification fields | CIVILIAN; pending L1–L4; not_approved; reviewer/date null. | Preserve. COR/LOE and KDIGO GRADE do not establish repository L1–L4 tiers. Separate VA/DoD mapping remains unresolved. |

## Proposed JSON changes — NOT APPLIED

The following are RFC 6902 JSON Patch arrays for the existing paths. They preserve all unspecified fields, including existing correct quantitative outcomes, one guideline document, one X1, clinical approval status and reviewer fields. Apply only to the reviewed commit after approval; if the head changes, rebase the appraisal against the new cards first.

AF target: `research/drafts/OMM-W02-S03.json`

```json
[
  {
    "op": "test",
    "path": "/clinical_approval_status",
    "value": "not_approved"
  },
  {
    "op": "replace",
    "path": "/sources/0/title",
    "value": "2023 ACC/AHA/ACCP/HRS AF guideline; Circulation. 2024;149:e1-e156. DOI: 10.1161/CIR.0000000000001193"
  },
  {
    "op": "replace",
    "path": "/x1/picot/P",
    "value": "18,201 participants with documented AF/flutter plus >=1: age >=75, prior stroke/TIA/systemic embolism, recent symptomatic HF or LVEF <=40%, diabetes, or treated hypertension. Excluded reversible AF, moderate/severe mitral stenosis, other anticoagulation indications, stroke within 7 days, aspirin >165 mg/day or aspirin-plus-clopidogrel, creatinine >2.5 mg/dL or CrCl <25 mL/min."
  },
  {
    "op": "replace",
    "path": "/x1/picot/I",
    "value": "Apixaban 5 mg twice daily; 2.5 mg twice daily if >=2: age >=80 years, weight <=60 kg, creatinine >=1.5 mg/dL."
  },
  {
    "op": "add",
    "path": "/x1/analysis_note",
    "value": "Efficacy: intention-to-treat. ISTH major bleeding: treated population through 2 days after cessation. Warfarin median therapeutic-range time: 66%. No head-to-head DOAC comparison; excluded populations remain outside direct evidence."
  },
  {
    "op": "add",
    "path": "/evidence_appraisal",
    "value": {
      "date": "2026-11-17",
      "status": "research_review_proposed_changes_not_applied",
      "reviewer_type": "AI-assisted source appraisal; not independent human clinical sign-off",
      "clinical_approval_granted": false,
      "reference_classification": "Retain pending_civilian_L1_L4_mapping; guideline grades are not repository tiers.",
      "va_dod": "Separate track; parallel reference selection and appraisal unresolved."
    }
  }
]
```

CKD target: `research/drafts/OMM-W07-S02.json`

```json
[
  {
    "op": "test",
    "path": "/clinical_approval_status",
    "value": "not_approved"
  },
  {
    "op": "replace",
    "path": "/documents/0/locator",
    "value": "Recommendation 3.7.2: summary S159; full section S214. Supporting narrative S215 cites DAPA-CKD (reference 513) and EMPA-KIDNEY (403); bibliography S305 and S303, respectively."
  },
  {
    "op": "add",
    "path": "/x1/eligibility_note",
    "value": "Age >=18; stable maximally tolerated ACEi/ARB >=4 weeks unless contraindicated. Key exclusions: type 1 diabetes, polycystic kidney disease, lupus nephritis, ANCA vasculitis, renal immunotherapy within 6 months, NYHA IV HF, recent major cardiovascular events/procedures, significant hepatic impairment, or nonrenal/noncardiovascular life expectancy <2 years. See protocol Table 1 for full criteria."
  },
  {
    "op": "add",
    "path": "/x1/outcome_definition",
    "value": "Sustained eGFR decline required confirmation >=28 days later. End-stage kidney disease meant dialysis >=28 days, transplantation, or eGFR <15 confirmed >=28 days later. Primary analysis: intention-to-treat."
  },
  {
    "op": "add",
    "path": "/x1/safety_note",
    "value": "Volume depletion: 127/2149 (5.9%) versus 90/2149 (4.2%), P=0.01; serious adverse events: 29.5% versus 33.9%. No comparative HR/CI reported for these safety rows; do not invent them. AstraZeneca funded."
  },
  {
    "op": "add",
    "path": "/supporting_evidence_context",
    "value": {
      "source_id": "EMPAKIDNEY2023",
      "role": "Context only; DAPA-CKD remains the single X1.",
      "population": "6,609 adults; eGFR >=20 to <45 irrespective of ACR, or >=45 to <90 with ACR >=200 mg/g.",
      "comparison": "Empagliflozin 10 mg/day versus placebo; double-blind RCT; median 2.0 years.",
      "outcome": "Kidney progression/CV death: 432/3304 (13.1%) versus 558/3305 (16.9%); HR 0.72, 95% CI 0.64-0.82. Progression included sustained >=40% eGFR loss, sustained eGFR <10, ESKD or renal death.",
      "boundary": "Overall result, not an isolated eGFR 20-24 estimate. Does not establish the entire HF indication. Low-albuminuria hard endpoints were less precise; endpoint differs from DAPA-CKD."
    }
  },
  {
    "op": "add",
    "path": "/sources/-",
    "value": {
      "id": "DAPACKDPROTOCOL2020",
      "title": "DAPA-CKD trial protocol",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7005525/"
    }
  },
  {
    "op": "add",
    "path": "/sources/-",
    "value": {
      "id": "EMPAKIDNEY2023",
      "title": "Empagliflozin in Patients with Chronic Kidney Disease",
      "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7614055/",
      "doi": "10.1056/NEJMoa2204233"
    }
  },
  {
    "op": "replace",
    "path": "/sources/2/verification",
    "value": "Official portal identifies a 2027 public-review draft and a comment deadline of 2026-11-04. A listed draft does not establish that public consultation remained open on 2026-11-12. Publication status requires rechecking before adoption."
  },
  {
    "op": "replace",
    "path": "/blockers/3",
    "value": "2027 focused update remains a draft in the inspected portal listing; do not substitute it for KDIGO 2024 without verifying final publication."
  },
  {
    "op": "add",
    "path": "/evidence_appraisal",
    "value": {
      "date": "2026-11-17",
      "status": "research_review_proposed_changes_not_applied",
      "reviewer_type": "AI-assisted source appraisal; not independent human clinical sign-off",
      "clinical_approval_granted": false,
      "reference_classification": "Retain pending_civilian_L1_L4_mapping; guideline grades are not repository tiers.",
      "va_dod": "Separate track; parallel reference selection and appraisal unresolved."
    }
  }
]
```

The retained source verification strings dated 11/12/26 are historical author assertions, not newly certified provenance. The new appraisal record records this separate review without backdating it.

## Reviewer decisions and remaining boundaries

This appraisal verifies the selected source-to-trial links and the existing reported estimates; it is not an independent human appraisal or a completed formal risk-of-bias assessment. Randomization and blinding support internal validity, but generalizability remains constrained by eligibility, follow-up, and endpoint construction. Industry funding is disclosed, not treated alone as evidence of invalidity.

Maintain both units as draft/needs_review. A clinician must resolve L1–L4 classifications, separately review applicable VA/DoD documents, examine the proposed eligibility additions and evidence exceptions, and record explicit signed clinical approval before any clinical-completion classification. Do not infer approval from permission to commit.

The broader HF pathway still needs its own appraisal of relevant trials (including reduced- and preserved-EF populations). KDIGO's supporting discussion cites a broader trial synthesis (reference 511); adding EMPA-KIDNEY does not finish that work. No numerical HF claim is introduced here.

If approved for GitHub application, check the registry for matching narrative updates and preserve not_approved/source-review-pending fields. Run existing structural checks, and confirm approval/completion gates still fail. Do not elevate source_verified to independently_verified as a proxy for human review.

## Sources and exact locations

- [G1 — Original 2023 AF guideline, Circulation version](https://pmc.ncbi.nlm.nih.gov/articles/PMC11095842/): Section 6.3.1 recommendation 2, section bibliography 1–7; article header.
- [T1 — Granger et al., ARISTOTLE](https://www.nejm.org/doi/pdf/10.1056/NEJMoa1107039?articleTools=true): Methods (population, drugs, outcomes, analysis), Results and Tables 2–3; DOI 10.1056/NEJMoa1107039, PMID 21870978. Original publisher PDF text inspected.
- [G2 — KDIGO 2024 original guideline](https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf): S159, S214–S215; references 403, 511, 513. Printed pagination used.
- [T2 — Heerspink et al., DAPA-CKD](https://www.nejm.org/doi/full/10.1056/NEJMoa2024816): Methods and Table 2; DOI 10.1056/NEJMoa2024816, PMID 32970396. Publisher direct retrieval was blocked; indexed publisher text/abstract and [original article PDF hosted by Brazil's government](https://www.gov.br/conitec/pt-br/midias/consultas/contribuicoes/2022/anexos/cp48/600.pdf) were inspected.
- [P2 — DAPA-CKD original protocol publication](https://pmc.ncbi.nlm.nih.gov/articles/PMC7005525/): Table 1 eligibility and outcome definitions; DOI 10.1093/ndt/gfz290.
- [T3 — EMPA-KIDNEY original RCT](https://pmc.ncbi.nlm.nih.gov/articles/PMC7614055/): Methods, primary results and Discussion; DOI 10.1056/NEJMoa2204233.
- [S1 — KDIGO official CKD portal](https://kdigo.org/guidelines/ckD-Evaluation-and-Management/): indexed official listing inspected; direct fetch blocked. No final 2027 guideline asserted.
- Repository requirements: [AGENTS.md](https://github.com/rafireadisten/open-medicine-manual-ny/blob/66dee22691f6faca4ee9b783f78a0af328e2c827/AGENTS.md), [registry guidance](https://github.com/rafireadisten/open-medicine-manual-ny/blob/66dee22691f6faca4ee9b783f78a0af328e2c827/research/reference_registry_README.md), [audit result](https://github.com/rafireadisten/open-medicine-manual-ny/actions/runs/43363581479/job/131682579302).

No GitHub files, comments, reviews, commits, merges or deployments were changed.

