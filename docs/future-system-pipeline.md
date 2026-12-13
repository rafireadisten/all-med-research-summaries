# Future System Pipeline

Status **Draft backlog**. The [event scheduler prototype](../prototype-event-scheduler/README.md) and the [GitHub QA ledger](qa-audit.md) are the starting points for this work.

## Server Workflow Planner and Scheduler

- Use a versioned job definition for schedule, timezone, owner, dependencies, retry policy, and permitted destinations. Keep scheduling, execution, and publication as distinct steps with a recorded result for each.
- Assign one stable job-run ID to each scheduled invocation and a distinct attempt number to each retry. Preserve that ID from the planner through the worker, GitHub commits, and publication records.
- Add durable run state and idempotency before moving beyond the single-host prototype. A replay or worker restart should resume recoverable work without issuing a duplicate brief, audio file, or publication.
- Record job state and review decisions so an operator can inspect what was planned, what ran, what changed, and where execution stopped.

## AI agent attribution and incident review

- Give write-capable AI agents a dedicated GitHub App or bot identity. Keep the human initiator or approver as a separate field when available. When a change arrives through a shared identity without verified run metadata, mark the origin as unknown.
- Add an `Agent-Run-ID` commit trailer for agent-authored commits and link the run record to its commit SHAs, pull requests, workflow attempts, changed paths, and published artifacts. Accept agent provenance only when the identity and run record can be reconciled.
- Log write attempts at the scheduler or worker, including failed actions and actions outside GitHub. Record UTC time, run and attempt IDs, actor, target, operation, result, and any Git reference or before-and-after checksum available. Keep credentials, patient data, and raw payloads out of the audit fields.
- Provide a review path from an unexpected change to its originating run, the triggering job, the recorded approval if applicable, and the affected files or artifacts.

The first acceptance check is to run a human change and an agent change, then simulate a failed agent write before it creates a commit. A reviewer should be able to distinguish all three from the audit records and trace the committed agent change from its Git SHA back to the scheduler run. A retry should retain the same run ID and create no duplicate publication.
