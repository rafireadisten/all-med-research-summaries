import SwiftUI

struct NarrationScreen: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject var player: NarrationPlayer
    let onSelect: (NarrationEpisode) -> Void

    @State private var episodes: [NarrationEpisode]?
    @State private var loadError: String?
    @State private var loadAttempt = 0

    var body: some View {
        NavigationStack {
            List {
                if let episode = player.episode {
                    Section("Now Playing") {
                        Text(episode.title)
                        if let error = player.error {
                            Text(error).foregroundStyle(.secondary)
                        }
                        HStack {
                            Button("Back 15 seconds", systemImage: "gobackward.15") { player.skip(-15) }
                            Button(player.wantsPlayback ? "Pause" : "Play",
                                   systemImage: player.wantsPlayback ? "pause.fill" : "play.fill") {
                                player.togglePlayback()
                            }
                            Button("Forward 30 seconds", systemImage: "goforward.30") { player.skip(30) }
                            Spacer()
                            Button("Stop", systemImage: "stop.fill") { player.stop() }
                        }
                        .labelStyle(.iconOnly)
                        .buttonStyle(.borderless)
                    }
                }

                Section("Daily Evidence Briefs") {
                    if let loadError {
                        Text(loadError)
                        Button("Try Again") { loadAttempt += 1 }
                    } else if let episodes {
                        if episodes.isEmpty { Text("No published recordings are available.") }
                        ForEach(episodes) { episode in
                            Button {
                                onSelect(episode)
                            } label: {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(episode.title)
                                    if let status = episode.publicationStatus {
                                        Text(status.capitalized)
                                            .font(.caption)
                                            .foregroundStyle(.secondary)
                                    }
                                }
                            }
                        }
                    } else {
                        ProgressView("Loading recordings")
                    }
                }
            }
            .navigationTitle("Narration")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
            .task(id: loadAttempt) { await load() }
        }
    }

    private func load() async {
        loadError = nil
        do {
            episodes = try await NarrationCatalog.load()
        } catch is CancellationError {
            return
        } catch {
            loadError = "Couldn’t load published recordings."
        }
    }
}
