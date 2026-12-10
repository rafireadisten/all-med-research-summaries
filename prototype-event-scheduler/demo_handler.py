"""Local handler for testing the scheduler without network calls or credentials."""

import os
import sys


def main() -> None:
    date = os.environ["APPLET_EVENT_DATE"]
    scheduled_at = os.environ["APPLET_SCHEDULED_AT"]
    timezone = os.environ["APPLET_EVENT_TIMEZONE"]
    prompt = sys.stdin.read()
    print(f"# Prototype event — {date}\n")
    print(f"Scheduled time: {scheduled_at} ({timezone})\n")
    print(f"Demo completed locally. Prompt characters received: {len(prompt)}. No model was called.")


if __name__ == "__main__":
    main()
