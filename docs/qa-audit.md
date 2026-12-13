# Reviewing code and workflow integrity

Open **Actions → Quality Assurance Audit** for Git checks, changed-file syntax checks, and the pull request checksum artifact. The pull request job checks the submitted head against its merge base. It validates the final changed JSON, Python, and explicit Node module files. Existing build and test workflows report their own results.

After the workflow lands on main, pushes to main and a twice-hourly schedule update the **qa-ledger** branch. The branch README shows recent commits and workflow attempts with direct links. The full audit is in `audit.json`. Its companion checksum can be checked from that branch or from an extracted pull request artifact.

```sh
sha256sum -c audit.sha256
```

- Git history uses parent-before-child order, with commit times recorded as Unix seconds. The ledger retains previously observed commits if main history is rewritten. `reachable_commits` identifies the current main lineage in review order. Each merge is compared with its first parent, while commits from its other parents also receive their own records.
- Each file entry records old and new Git blob IDs, modes, byte counts and SHA-256 checksums when those bytes exist. A deletion has only the old entry. For an LFS pointer, the checksum covers the committed pointer bytes. A submodule entry records the referenced commit ID.
- Workflow attempts are ordered by start time in UTC, using creation time when an attempt has no start time. Each scan queries the latest 100 visible runs and retrieves earlier attempts of those runs as needed. Older observations remain in the ledger. A burst of more than 100 runs between scans can leave a gap. The publisher records its own run on a later scan.
- The publishing job checks repository object integrity, verifies added records against Git, verifies the candidate ledger commit and manifest, then pushes a normal fast-forward commit on the audit branch. A stale concurrent push fails safely and the next scheduled scan reconciles from the branch.
- The SHA-256 checksum checks data integrity. Git history provides the audit commit chain. Identity verification, required check enforcement, and human approval are handled through GitHub's repository rules and review controls. The audit does not validate the clinical claims in research briefs.
