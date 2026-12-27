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

## AllMedicineKit SDK

Add the local package at `ios/AllMedicineKit` in Xcode and link the AllMedicineKit library. The generated app already links it. The package requires Swift 5.9 and supports iOS 17 and macOS 13 or newer. Run `swift test --package-path ios/AllMedicineKit` from the repository root.

```swift
import AllMedicineKit

func dailyQueue() async throws -> [NarrationEpisode] {
    let catalog = try await NarrationCatalog.load()
    return catalog.filter { $0.series == .daily }
}
```

Each episode provides a readingURL and ordered recording URLs. The client reads the public primary and backup registries. It accepts approved entries and reviewed monthly composites with matching provider, mode, duration and source hash format. It does not independently verify file contents. An empty series means no eligible entries were returned. Web audio stays in WebKit. Use Native Narration for background playback.

Select a series and a recording. The queue continues toward older entries in that series until Stop or the last recording. Read along opens the corresponding publication in WebKit. On a device, test Next, interruption recovery and end of queue with the screen locked.

The simulator workflow artifact contains the app project and the local package together. Extract the inner ZIP before opening the project. Device signing and App Store distribution are separate steps.
