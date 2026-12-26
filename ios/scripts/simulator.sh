#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
action="${1:-build}"
app=DerivedData/Build/Products/Debug-iphonesimulator/AllMedicine.app

case "$action" in
  build)
    if ! command -v xcodegen >/dev/null; then
      echo "Install XcodeGen with: brew install xcodegen" >&2
      exit 1
    fi
    swift test --package-path AllMedicineKit
    xcodegen generate
    xcodebuild -project AllMedicine.xcodeproj -scheme AllMedicine \
      -destination 'generic/platform=iOS Simulator' \
      -derivedDataPath DerivedData CODE_SIGNING_ALLOWED=NO build
    ;;
  launch)
    test "$(/usr/libexec/PlistBuddy -c 'Print :UIBackgroundModes:0' "$app/Info.plist")" = audio
    device="$(xcrun simctl list devices available -j | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
iphones = [device for runtime, entries in reversed(list(devices.items()))
           if ".iOS-" in runtime for device in entries if device["name"].startswith("iPhone")]
target = sys.argv[1]
if target:
    selected = next((device for device in iphones if device["udid"] == target), None)
else:
    selected = next((device for device in iphones if device["state"] == "Booted"), None)
    if selected is None and iphones:
        selected = iphones[0]
if selected is None:
    sys.exit("No matching iPhone simulator. Install an iOS simulator runtime in Xcode.")
print(selected["udid"], selected["state"])
' "${IOS_SIMULATOR_UDID:-}")"
    read -r udid state <<< "$device"
    if [[ "$state" == Shutdown ]]; then
      xcrun simctl boot "$udid"
    fi
    xcrun simctl bootstatus "$udid" -b
    xcrun simctl install "$udid" "$app"
    xcrun simctl launch "$udid" io.allmedopenmed.ios
    ;;
  *)
    echo "Usage: bash scripts/simulator.sh [build|launch]" >&2
    exit 2
    ;;
esac
