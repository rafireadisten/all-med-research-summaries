# All Medicine for iOS

The iOS 17+ app opens the published All Medicine site in a SwiftUI WebKit shell. Use Native Narration to choose a daily brief from the published audio catalog. This opens an AVPlayer stream with the matching backup available if the main recording fails. The native player supports screen-locked playback, play and pause, 15-second rewind, 30-second forward, and position changes through iOS Now Playing.

## Run on a Mac

Install Xcode with an iOS simulator and install XcodeGen with `brew install xcodegen`. From the repository root:

```sh
cd ios
xcodegen generate
open AllMedicine.xcodeproj
```

Select an iPhone simulator and run the AllMedicine scheme. For a physical iPhone, select your development team in Signing & Capabilities and use a bundle identifier available to that team.

## Develop in VS Code

Open the `ios` folder in VS Code and install the recommended Swift extension. With Xcode and XcodeGen installed on macOS, use **Tasks: Run Task** and select **iOS: Run in simulator**. It builds the app, reuses a booted iPhone simulator when available, and installs and launches the app. Open Simulator from Xcode’s Developer Tool menu to see the app window.

The same commands work from the integrated terminal:

```sh
bash scripts/simulator.sh build
bash scripts/simulator.sh launch
```

Set `IOS_SIMULATOR_UDID` when launching from a terminal to choose a specific iPhone simulator. On Windows or Linux, edit Swift in VS Code and use the pull request’s macOS workflow to run the iOS build.

## Verify on an iPhone

1. Open Native Narration, choose a dated brief, close the sheet, and navigate to Read. Confirm narration continues.
2. Lock the iPhone and wait at least 30 seconds. Confirm audio continues. Use the lock-screen controls to pause, resume, and skip.
3. Unlock, open Now Playing, and stop. Confirm playback and the app’s Now Playing information clear.

The workflow builds, checks the compiled background-audio mode, and launches the app in an iPhone simulator. The physical-device checks verify behavior that the simulator launch check cannot cover.
