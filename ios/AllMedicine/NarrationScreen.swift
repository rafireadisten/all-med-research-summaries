import AllMedicineKit
import SwiftUI

struct NarrationScreen: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject var player: NarrationPlayer
    let onRead: (URL) -> Void
    let onSelect: (NarrationEpisode, [NarrationEpisode]) -> Void
    @State private var series: AllMedicineKit.Series = .daily

    @State private var episodes: [NarrationEpisode]?
    @State private var loadError: String?
    @State private var loadAttempt = 0

    var body: some View {
        NavigationStack {
            List {
                if let episode = player.episode {
                    Section("Now Playing") {
                        Text(episode.title)
                        Button("Read along", systemImage: "book") {
                            dismiss()
                            onRead(episode.readingURL)
                        }
                        if let error = player.error {
                            Text(error).foregroundStyle(.secondary)
                        }
                        HStack {
                            if player.hasPrevious {
                                Button("Previous review", systemImage: "backward.end.fill") { player.previous() }
                            }
                            Button("Back 15 seconds", systemImage: "gobackward.15") { player.skip(-15) }
                            Button(player.wantsPlayback ? "Pause" : "Play",
                                   systemImage: player.wantsPlayback ? "pause.fill" : "play.fill") {
                                player.togglePlayback()
                            }
                            Button("Forward 30 seconds", systemImage: "goforward.30") { player.skip(30) }
                            if player.hasNext {
                                Button("Next review", systemImage: "forward.end.fill") { player.next() }
                            }
                            Spacer()
                            Button("Stop", systemImage: "stop.fill") { player.stop() }
                        }
                        .labelStyle(.iconOnly)
                        .buttonStyle(.borderless)
                    }
                }

                Section {
                    Toggle("Skip between reviews", isOn: $player.lockScreenSkipsReviews)
                } header: {
                    Text("Lock Screen Controls")
                } footer: {
                    Text("Turn this off to rewind 15 seconds or go forward 30 seconds.")
                }

                Picker("Series", selection: $series) {
                    ForEach(AllMedicineKit.Series.allCases, id: \.self) { option in
                        Text(option.rawValue).tag(option)
                    }
                }
                Section("Newest first · Plays continuously") {
                    if let loadError {
                        Text(loadError)
                        Button("Try Again") { loadAttempt += 1 }
                    } else if let episodes {
                        let queue = episodes.filter { $0.series == series }
                        if queue.isEmpty { Text("No published recordings are available.") }
                        ForEach(queue) { episode in
                            Button {
                                onSelect(episode, queue)
                            } label: {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(episode.title)
                                    if !episode.title.contains(episode.date) {
                                        Text(episode.date)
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
            .onAppear { series = player.episode?.series ?? .daily }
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
