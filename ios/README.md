# All Medicine for iOS

The first build loads the published All Medicine site in a SwiftUI WebKit shell. It opens Today by default and adds shortcuts for Recently, Listen, and Read. External article links open through iOS. Existing web media remains available in the site’s players.

## Run on a Mac

Use Xcode with an iOS 17 or newer simulator and install XcodeGen with `brew install xcodegen`. From the repository root:

```sh
cd ios
xcodegen generate
open AllMedicine.xcodeproj
```

Select an iPhone simulator and run the AllMedicine scheme. For a physical device, select your development team in Signing & Capabilities and use a bundle identifier available to that team.

## Smoke check

- Launch into Today and browse Recently, Listen, and Read.
- Open a written brief, follow a source link, and return to the app.
- Start a published narration with the existing web player.
- Reload with networking disabled, restore connectivity, and try again.

This build uses the GitHub Pages project URL to load the publication. Native narration, lock-screen controls, and downloads are future work. The starter requires a connection to load publications.
