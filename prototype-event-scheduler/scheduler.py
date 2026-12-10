"""Run a pluggable handler once per scheduled day and save its Markdown locally."""

import argparse
import fcntl
import os
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from datetime import UTC, datetime, time, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


@dataclass(frozen=True)
class DailyEvent:
    scheduled_at: datetime
    zone: ZoneInfo

    @property
    def key(self) -> str:
        return self.scheduled_at.astimezone(self.zone).date().isoformat()

    def handler_metadata(self) -> dict[str, str]:
        return {
            "APPLET_EVENT_DATE": self.key,
            "APPLET_EVENT_TIMEZONE": self.zone.key,
            "APPLET_SCHEDULED_AT": self.scheduled_at.astimezone(UTC).isoformat(),
        }


def aware_timestamp(value: str) -> datetime:
    try:
        stamp = datetime.fromisoformat(value)
        if stamp.utcoffset() is not None:
            return stamp
    except ValueError:
        pass
    raise argparse.ArgumentTypeError("expected an ISO 8601 timestamp with a UTC offset")


def local_time(value: str) -> time:
    try:
        cutoff = time.fromisoformat(value)
        if cutoff.tzinfo is None:
            return cutoff
    except ValueError:
        pass
    raise argparse.ArgumentTypeError("expected a local time such as 04:30")


def latest_due(now: datetime, zone: ZoneInfo, cutoff: time) -> DailyEvent:
    """Choose the most recent scheduled slot, including after an early reboot."""
    instant = now.astimezone(UTC)
    day = instant.astimezone(zone).date()
    while True:
        wall_time = datetime.combine(day, cutoff)
        scheduled_at = wall_time.replace(tzinfo=zone, fold=0).astimezone(UTC)
        # A round trip rejects nonexistent local times on a spring transition.
        if scheduled_at <= instant and scheduled_at.astimezone(zone).replace(tzinfo=None) == wall_time:
            return DailyEvent(scheduled_at, zone)
        day -= timedelta(days=1)


def run_event(
    event: DailyEvent,
    command: list[str],
    state_dir: Path,
    prompt_file: Path | None = None,
    timeout_seconds: int = 1200,
) -> tuple[Path, bool]:
    """Return the result path and whether the handler produced it this time."""
    output_dir = state_dir / "results"
    output_dir.mkdir(parents=True, exist_ok=True)
    lock_dir = state_dir / "locks"
    lock_dir.mkdir(exist_ok=True)
    result = output_dir / f"{event.key}.md"

    # Keep the lock file: unlinking it while another process waits would split the lock.
    with (lock_dir / f"{event.key}.lock").open("a+b") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if result.exists():
            return result, False

        with (
            (prompt_file or Path(os.devnull)).open("rb") as prompt,
            tempfile.NamedTemporaryFile(dir=output_dir, prefix=f".{event.key}-", suffix=".tmp") as pending,
        ):
            subprocess.run(
                command, stdin=prompt, stdout=pending, check=True,
                timeout=timeout_seconds, env={**os.environ, **event.handler_metadata()},
            )
            pending.flush()
            pending.seek(0)
            if not pending.read().decode("utf-8").strip():
                raise ValueError("handler returned empty Markdown")
            os.fsync(pending.fileno())
            # Install the finished file atomically, without replacing any existing result.
            os.link(pending.name, result)
            dir_fd = os.open(output_dir, os.O_RDONLY | os.O_DIRECTORY)
            try:
                os.fsync(dir_fd)
            finally:
                os.close(dir_fd)

    return result, True


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state-dir", type=Path, required=True)
    parser.add_argument("--prompt-file", type=Path)
    parser.add_argument("--timezone", default="America/New_York")
    parser.add_argument("--local-time", type=local_time, default="04:30")
    parser.add_argument("--scheduled-at", type=aware_timestamp, help="original time from a managed scheduler or backfill")
    parser.add_argument("--timeout-seconds", type=int, default=1200)
    parser.add_argument("handler", nargs=argparse.REMAINDER, help="handler executable and arguments, after --")
    args = parser.parse_args()
    command = args.handler[1:] if args.handler[:1] == ["--"] else args.handler
    if not command:
        parser.error("provide a handler command after --")
    if args.timeout_seconds < 1:
        parser.error("--timeout-seconds must be positive")

    try:
        zone = ZoneInfo(args.timezone)
        event = DailyEvent(args.scheduled_at, zone) if args.scheduled_at else latest_due(
            datetime.now(UTC), zone, args.local_time,
        )
        path, created = run_event(event, command, args.state_dir, args.prompt_file, args.timeout_seconds)
    except subprocess.TimeoutExpired:
        print("handler timed out; no result was saved", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as exc:
        print(f"handler exited with status {exc.returncode}; no result was saved", file=sys.stderr)
        return 1
    except (OSError, ValueError, ZoneInfoNotFoundError) as exc:
        print(f"scheduler: {exc}", file=sys.stderr)
        return 1

    print(f"{'saved' if created else 'already complete'}: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
