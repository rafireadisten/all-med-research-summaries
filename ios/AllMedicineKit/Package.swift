// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "AllMedicineKit",
    platforms: [.iOS(.v17), .macOS(.v13)],
    products: [.library(name: "AllMedicineKit", targets: ["AllMedicineKit"])],
    targets: [
        .target(name: "AllMedicineKit"),
        .testTarget(name: "AllMedicineKitTests", dependencies: ["AllMedicineKit"])
    ]
)
