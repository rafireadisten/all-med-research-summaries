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

Do not overwrite historical recording-linked source files or relabel their verification. Preserve original hashes and publish corrections as versioned artifacts with explicit provenance. Text readiness is independent of audio approval. The controlling audio budget is two rotation-selected editions per Monday–Sunday week, starting December 28, 2026, with a 15-minute target and existing paid account only; no automatic retrospective paid audio or duplicate synthesis. Do not dispatch the legacy six-edition pilot for the new rotation. Fail closed if the budget, eligibility or exact script/source hash cannot be confirmed. This section does not alter daily, monthly or In-Depth production.
