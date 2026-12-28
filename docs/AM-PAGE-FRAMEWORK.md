# All Medicine canonical page framework v2.0

Human developer design specification, December 28, 2026.

## Required public page order

1. Minimal All Medicine wordmark, with the existing accessible button opening the left drawer. No decorative logo panel.
2. Full-width art banner, retaining the homepage's left-edge fade and existing art selection behavior.
3. Small artwork caption, source, attribution and licensing.
4. Current page title at 70 CSS pixels on desktop at default text scaling, responsive on small screens; concise standardized body-font description. Home additionally displays the exact supertitle: **Open Medicine Research Publication Data and Information Reviews**.
5. Inline Accessibility disclosure immediately after the description. Preserve all existing preferences, font adjustment, motion, contrast, spacing, art effect and save/close controls. Page Narrator is an opt-in browser-native read-aloud of the visible title, description and home supertitle. It does not generate research narration files, start on navigation or manipulate music/clinical audio. Users can start/stop speech, disable the feature, and retain the setting locally.
6. Existing page body, including publications, audio, inline readers, citations, and local navigation. No rewriting or removal of clinical content.
7. Floating Background Music Player at lower left above the footer, with independent playback, gain, loop and accessible typography.
8. Approved footer only: HOME, TODAY, RECENTLY, LISTEN, READ, ABOUT (in that order). AI agents must not infer, add, reorder or rename footer destinations without explicit human developer direction. The drawer and contextual links remain separate.

Desktop drawer entrance is eased; mobile and reduced-motion users get immediate opening. Font adjustments override default typography. Art attribution remains visible.

## Engineering and QA

- Shared page-framework.js, styles.css, accessibility.js and deployment staging; content-version shared assets.
- Preserve existing title/description nodes where applicable; dynamic landing pages reconcile after index updates. Dated clinical chapter source links remain in the editorial body.
- Staging checks the public shell and exact approved footer roster. Authentication and embedded radio surfaces are not ordinary editorial pages and are excluded from the public shell contract. The radio has its own controls.
- Test actual desktop and iPhone Safari layout, 200% scaling, screen reader/keyboard behavior, page narration support, independent music and research audio playback, and staged route coverage before publication.
