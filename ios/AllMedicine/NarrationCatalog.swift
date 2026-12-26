import Foundation

struct NarrationEpisode: Identifiable {
    let id: String
    let urls: [URL]
    let publicationStatus: String?

    var title: String { "Daily Evidence Brief · \(id)" }
}

enum NarrationCatalog {
    static let site = URL(string: "https://rafireadisten.github.io/all-med-research-summaries/")!

    private struct Recording: Decodable {
        let file: String
        let publicationStatus: String?

        enum CodingKeys: String, CodingKey {
            case file
            case publicationStatus = "publication_status"
        }

        var url: URL? {
            guard file.range(of: #"^audio/[a-zA-Z0-9_-]+\.mp3$"#, options: .regularExpression) != nil else {
                return nil
            }
            return site.appendingPathComponent(file)
        }
    }

    static func load() async throws -> [NarrationEpisode] {
        async let primary = fetch("audio/index.json")
        async let backup = fetch("audio/backup-index.json")
        let (primaryResult, backupResult) = await (primary, backup)
        try Task.checkCancellation()
        let main = (try? primaryResult.get()) ?? [:]
        let fallback = (try? backupResult.get()) ?? [:]

        if case .failure(let error) = primaryResult, case .failure = backupResult {
            throw error
        }

        return Set(main.keys).union(fallback.keys).sorted(by: >).compactMap { date in
            guard date.range(of: #"^\d{4}-\d{2}-\d{2}$"#, options: .regularExpression) != nil else {
                return nil
            }
            let recordings = [main[date], fallback[date]].compactMap { $0 }
            let available = recordings.compactMap { recording in
                recording.url.map { (url: $0, status: recording.publicationStatus) }
            }
            guard let first = available.first else { return nil }
            let urls = available.map { $0.url }
            return NarrationEpisode(
                id: date,
                urls: urls.count == 2 && urls[0] == urls[1] ? [first.url] : urls,
                publicationStatus: first.status
            )
        }
    }

    private static func fetch(_ path: String) async -> Result<[String: Recording], Error> {
        do {
            let (data, response) = try await URLSession.shared.data(from: site.appendingPathComponent(path))
            guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
                throw URLError(.badServerResponse)
            }
            return .success(try JSONDecoder().decode([String: Recording].self, from: data))
        } catch {
            return .failure(error)
        }
    }
}
