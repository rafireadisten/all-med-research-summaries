# Prototype Event Scheduler

A prototype event scheduler for an on-server app. It is designed for multi-platform LLM development and follows the OpenAI GPT Automations workflow pattern: a trigger loads saved instructions, calls a handler, and stores the result. This implementation runs independently of the hosted ChatGPT scheduler. The Linux timer starts the Python applet at 4:30 a.m. `America/New_York`; the handler can use any provider or a local model.

## Try it without an LLM account

From this directory, with Python 3.11+ and IANA timezone data installed:

```sh
state_dir=$(mktemp -d)
python3 scheduler.py --state-dir "$state_dir" --scheduled-at 2026-12-10T09:30:00Z -- python3 demo_handler.py
cat "$state_dir/results/2026-12-10.md"
```

Repeat the command with the same directory and timestamp: it reports `already complete` and keeps the existing result. The demo needs no network access. Run checks with `python3 -m unittest discover -s tests -v`.

## Run on a Linux server

Create a non-root service account named `applet-scheduler` and install the two Python files in `/opt/prototype-event-scheduler` (readable by that account). The example units use `/usr/bin/python3`; adjust the path if Python 3.11+ is installed elsewhere. Copy the two files from `systemd/` into `/etc/systemd/system/` and run:

```sh
sudo systemctl daemon-reload
sudo systemctl start prototype-event-scheduler.service
sudo systemctl enable --now prototype-event-scheduler.timer
systemctl list-timers prototype-event-scheduler.timer
journalctl -u prototype-event-scheduler.service
```

`systemd` creates the private state directory `/var/lib/prototype-event-scheduler`. With `Persistent=true`, reactivating the timer after a missed slot triggers a catch-up attempt. The boot trigger also checks the latest due slot after a restart, even if the timer fired before the crash. It can trigger immediately when the timer is first enabled on an already running server. The applet only catches up the latest due slot; use `--scheduled-at` to backfill older dates. Handler failure leaves the slot available for a retry. The prototype does not automatically retry failures while the server stays up.

## Connect a model or another scheduler

Replace the demo command after `--` with your trusted handler. `--prompt-file /path/to/prompt.md` sends saved instructions on stdin; the handler should print a nonempty UTF-8 Markdown result to stdout and send diagnostic logs to stderr. The worker receives `APPLET_EVENT_DATE`, `APPLET_EVENT_TIMEZONE`, and `APPLET_SCHEDULED_AT`. Credentials belong in the handler's service environment or secret store. The scheduler handles no provider authentication and makes no model or publication calls itself.

To receive events from a managed scheduler, pass its original event timestamp via `--scheduled-at`, including the UTC offset. For example, pass the value of `<aws.scheduler.scheduled-time>` from an EventBridge Scheduler message through your queue consumer. For the local timer, keep `OnCalendar` and the runner's `--timezone` and `--local-time` in sync if changing the defaults.

Keep one persistent local state directory per job, on a filesystem that supports file locks and hard links. The runner serializes attempts for each date and installs completed output atomically; failures or partial stdout do not create a completed result. If a process dies abruptly, it can leave a hidden temporary file, which the runner ignores on retry. These are single-host safeguards. A setup that must keep working after losing a host needs a durable queue, shared idempotency state, and replaceable workers. The prototype does not schedule the existing ChatGPT task, write to GitHub, publish summaries, or generate audio.

## Future development

See the [Future System Pipeline](../docs/future-system-pipeline.md) for the Server Workflow Planner/Scheduler backlog and AI agent audit requirements.
