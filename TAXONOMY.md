# Archive topic classification

`dist/specialty-tags.js` records an AI-assigned pair of labels, general specialty and subspecialty, for each existing article ID. The sites use the same table. A tag describes the principal clinical question and is not a verification or publication decision. Search indexes both labels.

For a new article, identify its main clinical question and reuse the closest accurate pair in the table. Set `generalSpecialty` and `subspecialty` on the published article record; those fields take precedence over this historical table. Store tags with the written brief in GitHub. Tag a journal article by subject rather than by journal name, writing track, care setting, or study design. Keep text, source links, PICO-T, and verification metadata under their existing editorial rules.
