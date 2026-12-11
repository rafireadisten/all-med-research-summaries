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

When the AI has assigned and written the actual level and validated all required disclosures for the exact text being released, the summary is automatically approved for **written publication** on the existing All Medicine Site under the owner's standing authorization. No separate manual sign-off is required. Record **Publication approval: AUTO-APPROVED** in the brief's final footer (or alongside the verification footer for a standalone summary). A missing or inaccurate disclosure keeps the affected content **HOLD** until corrected and revalidated. Never infer approval from the presence of a code alone. Unverified V0 material may be released only if it is explicitly labeled preliminary and unverified, without unsupported clinical claims or prescribing guidance. Never invent sources, citation counts, or checks.

Preserve the written text, disclosures, approval status, and correction history in the GitHub archive. Revalidate any correction before release and keep the audit trail. Approval is not a substitute for clinical review, and it is not proof of a successful Site update. Verify the live write and report publication failures separately from approval and archival status.

## Audio authorization — December 10, 2026

The owner authorized wiring up and activating ElevenLabs audio for daily research briefs on December 10, 2026. Audio generation and AUDIO_ENABLED may therefore be enabled using the existing configured service and voice. Reviewed scripts require documented approval; labeled drafts follow the rule below. Tie both to the exact source hash and retain verification disclosures in the source text. The workflow serves the existing GitHub Pages deployment.

The owner also authorizes public **audio drafts** on GitHub Pages. A draft may be queued with `release_as_draft: true` and `approved: false` if it is tied to the exact source hash and clearly says “Audio draft” in both the playback view and narration. Its verification code, source access, references, review date, and reviewer type must be recorded. Present unverified material as preliminary, without unsupported clinical facts or prescribing guidance. Draft release conveys no clinical approval and does not release its written source. The written publication gate above still applies. Historical voice assets retain their actual status.
