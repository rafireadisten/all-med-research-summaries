import Foundation

public enum Series: String, CaseIterable, Sendable {
    case daily = "Daily"
    case depth = "In-Depth"
    case specialty = "Specialties"
    case monthly = "Monthly"
}

public struct NarrationEpisode: Identifiable, Sendable {
    public let id: String
    public let series: Series
    public let date: String
    public let title: String
    public let urls: [URL]
    public let readingURL: URL
}

public enum NarrationCatalog {
    public static let site = URL(string: "https://rafireadisten.github.io/all-med-research-summaries/")!

    public static func isPublicationURL(_ url: URL) -> Bool {
        guard url.scheme == "https", url.user == nil, url.password == nil,
              url.port == nil || url.port == 443 else { return false }
        switch url.host?.lowercased() {
        case "allmedopenmed.io", "www.allmedopenmed.io": return true
        case "rafireadisten.github.io":
            let path = url.standardized.path
            return path == "/all-med-research-summaries" || path.hasPrefix("/all-med-research-summaries/")
        default: return false
        }
    }

    private struct Recording: Decodable {
        let file: String
        let publication_status: String
        let title: String?
        let source_sha256: String?
        let narration_mode: String?
        let duration_seconds: Double?
        let provider: String?

        func eligible(_ id: String, series: Series) -> Bool {
            guard file.hasPrefix("audio/" + id + "-"),
                  file.range(of: #"^audio/[A-Za-z0-9_-]+\.mp3\z"#, options: .regularExpression) != nil else { return false }
            if publication_status == "approved" { return true }
            return series == .monthly && publication_status == "reviewed" &&
                provider == "ElevenLabs" && narration_mode == "monthly-composite" &&
                (duration_seconds ?? 0) > 0 && (duration_seconds ?? 0) < 3000 &&
                source_sha256?.count == 64
        }
    }

    private struct Entry: Decodable {
        let recording: Recording?
        init(from decoder: Decoder) throws {
            recording = try? Recording(from: decoder)
        }
    }
    private typealias Index = [String: Entry]

    public static func load() async throws -> [NarrationEpisode] {
        async let primary = fetch("audio/index.json")
        async let backup = fetch("audio/backup-index.json")
        let (a, b) = await (primary, backup)
        try Task.checkCancellation()
        let main = try? a.get()
        let fallback = try? b.get()
        if main == nil && fallback == nil { throw URLError(.cannotParseResponse) }
        return merge(main ?? [:], fallback ?? [:])
    }

    public static func decode(primary: Data, backup: Data = Data("{}".utf8)) throws -> [NarrationEpisode] {
        let decoder = JSONDecoder()
        return try merge(decoder.decode(Index.self, from: primary), decoder.decode(Index.self, from: backup))
    }

    private static func merge(_ main: Index, _ backup: Index) -> [NarrationEpisode] {
        var results = [NarrationEpisode]()
        for id in Set(main.keys).union(backup.keys) {
            let series: Series
            let date: String
            let path: String
            switch id {
            case _ where id.wholeMatch(of: #/[0-9]{4}-[0-9]{2}-[0-9]{2}/#) != nil:
                series = .daily
                date = id
                path = "briefs/\(id).txt"
            case _ where id.wholeMatch(of: #/in-depth-[0-9]{4}-[0-9]{2}-[0-9]{2}/#) != nil:
                series = .depth
                date = String(id.suffix(10))
                path = "in-depth/\(date).html"
            case _ where id.wholeMatch(of: #/departmental-[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9-]+/#) != nil:
                series = .specialty
                date = String(id.dropFirst("departmental-".count).prefix(10))
                path = "briefs/\(id).txt"
            case _ where id.wholeMatch(of: #/monthly-[0-9]{4}-[0-9]{2}/#) != nil:
                series = .monthly
                date = String(id.suffix(7))
                path = "monthly/\(date)/"
            default: continue
            }
            let primary = main[id]?.recording
            if let primary, !primary.eligible(id, series: series) { continue }
            var urls = [URL]()
            let fallback = backup[id]?.recording
            for record in [primary, fallback].compactMap({ $0 }) {
                guard record.eligible(id, series: series),
                      primary == nil || primary?.source_sha256 == record.source_sha256 else { continue }
                let url = site.appendingPathComponent(record.file)
                if !urls.contains(url) { urls.append(url) }
            }
            guard !urls.isEmpty else { continue }
            let title = primary?.title ?? fallback?.title ?? "\(series.rawValue) · \(date)"
            results.append(NarrationEpisode(id: id, series: series, date: date, title: title,
                                            urls: urls, readingURL: site.appendingPathComponent(path)))
        }
        return results.sorted { ($0.date, $0.id) > ($1.date, $1.id) }
    }

    private static func fetch(_ path: String) async -> Result<Index, Error> {
        do {
            let (data, response) = try await URLSession.shared.data(from: site.appendingPathComponent(path))
            guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
                throw URLError(.badServerResponse)
            }
            return .success(try JSONDecoder().decode(Index.self, from: data))
        } catch {
            return .failure(error)
        }
    }
}
