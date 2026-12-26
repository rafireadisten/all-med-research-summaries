# AM Developer Portal / Secure Engineering Gateway v0.01
Date: 2026-12-26
Status: DESIGN ONLY — implementation blocked pending security review and owner approval.
This public-safe specification contains no credentials, identities, private configuration or operational security details.

## Scope and architecture
Preserve the public All Medicine publication site and its existing navigation, artwork, inline text readers, independent audio/music players, continuous playback and publication workflows. Developer Studio covers front end, navigation, components, assets, branches, diagnostics and previews. Engine Hood covers research/editorial engines, evidence verification, publication registry, narration (including NVE), scheduling and infrastructure. Private engine internals belong in a separately access-controlled repository/service, not a public branch.
Proposed flow: authenticated developer -> server-side gateway -> OpenAI engineering analysis -> independent policy validation -> isolated patch/test -> owner-reviewed pull request -> separately approved release to primary host. GPT receives narrowly scoped read/propose capabilities; no direct production write, credential access or policy editing.
Google OIDC authenticates the human; OpenAI project/service credentials authenticate the workload independently; GitHub App authenticates repository operations. Never exchange a Google login token for an assumed OpenAI API key or reuse a ChatGPT browser session. ChatGPT subscriptions and API usage are separate.
Use Google Identity Services or maintained OIDC library; validate signature, issuer, audience, expiry, nonce where applicable; use stable issuer/sub identity, not email alone; check state, exact registered HTTPS redirect, authorization code and PKCE where supported. Minimize scopes (openid, email/profile only as needed); avoid offline Google tokens unless needed. Secure server session cookies, CSRF protection, session rotation, expiry, logout and revocation. Do not infer MFA from Google login; require independently verifiable step-up for privileged actions.
OpenAI: dedicated project and least-privilege service identity, restricted credentials, secret manager, expiration/rotation/revocation, monitoring; evaluate supported workload identity federation before selecting persistent keys. Never send secrets to browser, model context, logs, source control or public assets. Evaluate provider data handling before sending source; prohibit patient data and secrets. Separate development and production credentials and budgets. Rate limits, concurrency-aware spend reservations, token caps and emergency kill switch; do not assume alerts or provider limits are instantaneous.
## Feature protection
Default deny. User selects only permitted feature domains: styling, navigation, narration player, music player, artwork, research/editorial engines, voice engines, publication registry, automation. Server intersects requested scope with assigned permissions; use immutable feature/path/function rules and dependency checks. Reject traversal, symlink escapes, unauthorized changes, policy/workflow/auth changes and untrusted instructions embedded in source. Treat model output as untrusted. Execute in isolated least-privilege sandbox with restricted network, no secrets and resource limits. Test protected features; shared dependencies require separate scope approval. Bind approval to exact diff, base SHA, commit and test results; invalidate on change. GitHub protected main, independent review and deploy identity; verify release and rollback. Audit actor, scope, outcome and hashes with redaction.
Content upload (briefs, departmentals, in-depth, foundational material, artwork, music, narration) is distinct from code permissions; validate format, provenance, license, mapping and indexing.
## Proposed interfaces
Developer Dashboard; GPT Engineering Console; Feature Permissions; Front-End Studio; Navigation; Engine Hood; Assets; Branches/Releases; Proposed Changes; Workflows; Diagnostics; Audit; API Security; Expenditure.
Modes: read-only analysis, proposed patch, isolated staging. Production deployment never model-callable.
Conceptual endpoints: session, features, gpt/analyze, gpt/propose, patch/validate, patch/stage, tests/run, release/approve, release/deploy, release/rollback, audit. Separate authorization per endpoint; no generic shell or arbitrary URL tool.
## Branch and hosting plan
Existing main = production; am-dev/minimal-console-v01 = existing developer console base; am-dev/secure-gateway-design-v01 = documentation-only design checkpoint; am-voice-development remains separate. Future implementation branches should be short-lived and isolated; no automatic production deployment. Proposed authenticated developer/API hosting is separate from static public GitHub Pages; validate Cloudflare or alternative server-side host before selection. Public branches are NOT private. Sensitive implementation and policy configuration require approved private storage.
## Security documentation cross-check
Reviewed 2026-12-26:
- https://developers.google.com/identity/openid-connect/openid-connect
- https://developers.google.com/identity/openid-connect/reference
- https://developers.google.com/identity/protocols/oauth2/resources/best-practices
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/identity/oauth2/web/guides/migration-to-gis
- https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety
- https://help.openai.com/en/articles/8304786-keeping-your-openai-account-secure
- https://help.openai.com/en/articles/5008148-can-i-share-my-api-key-with-my-teammate-coworker
## Implementation gates (all pending)
1. Revalidate official docs, API terms, data retention, hosting and identity federation eligibility.
2. Owner approves private repository/host, identity allowlist, step-up mechanism and budget; threat model and review.
3. Build authentication and negative tests (invalid token, wrong audience, replay, CSRF, unauthorized user).
4. Read-only API integration with test credentials and no protected data.
5. Independent scope enforcement and adversarial tests (prompt injection, cross-feature edits, unauthorized paths, bypass attempts).
6. Isolated patch and regression testing; approval-bound PR; release/rollback tests.
7. Separate explicit approval before enabling paid requests, registering OAuth clients, creating credentials, merging or deploying.
No runtime implementation, credentials, provider calls, deployment or security certification in this checkpoint.
