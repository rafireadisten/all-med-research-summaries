import XCTest
import AllMedicineKit

final class CatalogTests: XCTestCase {
    func testBoundaries() {
        for url in ["https://rafireadisten.github.io/other", "https://allmedopenmed.io.evil.org/",
                    "http://allmedopenmed.io", "https://allmedopenmed.io:9000/"] {
            XCTAssertFalse(NarrationCatalog.isPublicationURL(URL(string: url)!))
        }
        XCTAssertTrue(NarrationCatalog.isPublicationURL(NarrationCatalog.site))
    }

    func testQueue() throws {
        let data = Data("""
        {
          "2026-12-20":{"file":"audio/2026-12-20-a.mp3","publication_status":"approved","source_sha256":"a"},
          "2026-12-21":{"file":"audio/2026-12-21-a.mp3","publication_status":"draft"},
          "2026-12-22":{"file":"audio/2026-12-22-../x.mp3","publication_status":"approved"},
          "in-depth-2026-12-23":{"file":"audio/in-depth-2026-12-23-a.mp3","publication_status":"approved"},
          "broken":42
        }
        """.utf8)
        let backup = Data("""
        {
          "2026-12-20":{"file":"audio/2026-12-20-b.mp3","publication_status":"approved","source_sha256":"b"},
          "2026-12-21":{"file":"audio/2026-12-21-b.mp3","publication_status":"approved"},
          "in-depth-2026-12-23":{"file":"audio/in-depth-2026-12-23-b.mp3","publication_status":"approved"}
        }
        """.utf8)
        let items = try NarrationCatalog.decode(primary: data, backup: backup)
        XCTAssertEqual(items.map(\.id), ["in-depth-2026-12-23", "2026-12-20"])
        XCTAssertEqual(items.map { $0.urls.count }, [2, 1])
        XCTAssertEqual(items.first?.readingURL.lastPathComponent, "2026-12-23.html")
    }
}
