# Reviewing code and workflow integrity

Open **Actions → Quality Assurance Audit** for Git checks, changed-file syntax checks, and the pull request checksum artifact. The pull request job checks the submitted head against its merge base. It validates the final changed JSON, Python, and explicit Node module files. Existing build and test workflows report their own results.

The daily review updates the **qa-ledger** branch at 6:17 AM Eastern time. A manual run is available from GitHub Actions. Branch pushes leave a lightweight signal for the daily review. Pull requests retain their own verification check. The branch README shows recent commits and workflow attempts with direct links. The full audit is in `audit.json`. Its companion checksum can be checked from that branch or from an extracted pull request artifact.

```sh
sha256sum -c audit.sha256
```

- The ledger records commits from all repository branches by commit time, with Unix timestamps, Git author and committer names, and GitHub workflow actors where available. An AI-assisted commit made under a human account has that account's attribution. The ledger retains previously observed commits after history rewrites. Its generated audit commits are excluded from source surveillance to prevent recursion. `reachable_commits` identifies the current main lineage in review order. Each merge is compared with its first parent, while commits from its other parents also receive their own records.
- Each file entry records old and new Git blob IDs, modes, byte counts and SHA-256 checksums when those bytes exist. A deletion has only the old entry. For an LFS pointer, the checksum covers the committed pointer bytes. A submodule entry records the referenced commit ID.
- Workflow attempts are ordered by start time in UTC, using creation time when an attempt has no start time. Each scan paginates runs still visible through the GitHub Actions API and retrieves missing attempts. Older observations remain in the ledger after GitHub's run retention window. The publisher records its own run on a later scan.
- The publishing job checks repository object integrity, verifies added records against Git, verifies the candidate ledger commit and manifest, then pushes a normal fast-forward commit on the audit branch. A stale concurrent push fails safely and the next scan reconciles from the branch. Branches that lack the push signal workflow and automations whose GitHub token suppresses push events are reconciled by scanning repository refs. The daily scan also collects commits and workflow results from the audio writers. Observed push tips no longer available from GitHub are listed in `unavailable_push_commits`.
- The SHA-256 checksum checks data integrity. Git history provides the audit commit chain. Identity verification, required check enforcement, and human approval are handled through GitHub's repository rules and review controls. The audit does not validate the clinical claims in research briefs.
