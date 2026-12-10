import subprocess
import sys
import tempfile
import unittest
from datetime import UTC, datetime, time
from pathlib import Path
from zoneinfo import ZoneInfo


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scheduler import DailyEvent, latest_due, run_event


class ScheduleTests(unittest.TestCase):
    def setUp(self):
        self.zone = ZoneInfo("America/New_York")

    def test_daily_slot_keeps_wall_time_across_dst(self):
        for day, utc_hour in [("2027-03-13", 9), ("2027-03-14", 8), ("2027-11-06", 8), ("2027-11-07", 9)]:
            with self.subTest(day=day):
                now = datetime.fromisoformat(f"{day}T12:00:00+00:00")
                event = latest_due(now, self.zone, time(4, 30))
                self.assertEqual(event.key, day)
                self.assertEqual(event.scheduled_at, now.replace(hour=utc_hour, minute=30))

    def test_early_reboot_uses_previous_due_day(self):
        event = latest_due(datetime(2027, 3, 14, 8, 29, tzinfo=UTC), self.zone, time(4, 30))
        self.assertEqual(event.scheduled_at, datetime(2027, 3, 13, 9, 30, tzinfo=UTC))

    def test_nonexistent_local_time_skips_the_slot(self):
        event = latest_due(datetime(2027, 3, 14, 12, tzinfo=UTC), self.zone, time(2, 30))
        self.assertEqual(event.scheduled_at, datetime(2027, 3, 13, 7, 30, tzinfo=UTC))


class RunnerTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.state = Path(temp.name)
        self.stamp = "2026-12-10T01:00:00Z"  # The intended date is December 9 Eastern.
        self.event = DailyEvent(datetime.fromisoformat(self.stamp), ZoneInfo("America/New_York"))

    def command(self, handler, *flags):
        return [sys.executable, str(ROOT / "scheduler.py"), "--state-dir", str(self.state),
                "--scheduled-at", self.stamp, *flags, "--", *handler]

    def test_explicit_delivery_preserves_original_date_and_prompt(self):
        prompt = self.state / "prompt.md"
        prompt.write_text("Saved instructions", encoding="utf-8")
        handler = [sys.executable, str(ROOT / "demo_handler.py")]
        subprocess.run(self.command(handler, "--prompt-file", str(prompt)), check=True, capture_output=True)
        result = (self.state / "results" / "2026-12-09.md").read_text(encoding="utf-8")
        self.assertIn("2026-12-10T01:00:00+00:00", result)
        self.assertIn("Prompt characters received: 18", result)

    def test_failed_handler_leaves_no_result_and_allows_retry(self):
        with self.assertRaises(subprocess.CalledProcessError):
            run_event(self.event, [sys.executable, "-c", "print('partial'); raise SystemExit(1)"], self.state)
        self.assertEqual(list((self.state / "results").iterdir()), [])
        path, created = run_event(self.event, [sys.executable, "-c", "print('complete')"], self.state)
        self.assertTrue(created)
        self.assertEqual(path.read_text(encoding="utf-8"), "complete\n")

    def test_concurrent_deliveries_call_handler_once(self):
        marker = self.state / "handler-runs"
        handler = [sys.executable, "-c", "import sys,time; "
                   "open(sys.argv[1], 'a').write('run\\n'); time.sleep(.15); print('done')", str(marker)]
        command = self.command(handler)
        with (subprocess.Popen(command, stdout=subprocess.PIPE, text=True) as first,
              subprocess.Popen(command, stdout=subprocess.PIPE, text=True) as second):
            outputs = [p.communicate(timeout=10)[0] for p in (first, second)]
        self.assertEqual([first.returncode, second.returncode], [0, 0])
        self.assertEqual(marker.read_text(encoding="utf-8"), "run\n")
        self.assertEqual({s.split(":", 1)[0] for s in outputs}, {"saved", "already complete"})


if __name__ == "__main__":
    unittest.main()
