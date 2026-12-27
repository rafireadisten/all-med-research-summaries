import AllMedicineKit
import Combine
import SwiftUI
import UIKit
import WebKit

@main
struct AllMedicineApp: App {
    var body: some Scene {
        WindowGroup {
            BrowserScreen()
        }
    }
}

private enum PublicationPage: String, CaseIterable, Identifiable {
    case home = "Home"
    case today = "Today"
    case recently = "Recently"
    case listen = "Listen"
    case read = "Read"
    case depth = "In-Depth"
    case specialties = "Specialties"
    case monthly = "Monthly"

    var id: Self { self }

    var url: URL {
        let path: String
        switch self {
        case .home: path = "index.html"
        case .depth: path = "in-depth/"
        case .specialties: path = "specialty-weekly.html"
        default: path = rawValue.lowercased() + ".html"
        }
        return NarrationCatalog.site.appendingPathComponent(path)
    }
}

private struct BrowserScreen: View {
    @StateObject private var browser = MedicineBrowser()
    @StateObject private var narration = NarrationPlayer()
    @State private var showsNarration = false

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                ScrollView(.horizontal) {
                    HStack {
                        ForEach(PublicationPage.allCases) { section in
                            Button(section.rawValue) {
                                browser.load(section.url)
                            }
                            .buttonStyle(.bordered)
                        }
                    }
                    .padding(.horizontal)
                    .padding(.vertical, 8)
                }
                .scrollIndicators(.hidden)

                Button {
                    showsNarration = true
                } label: {
                    Label(narration.episode == nil ? "Native Narration" : "Now Playing",
                          systemImage: "headphones")
                }
                .padding(.bottom, 8)

                if browser.isLoading {
                    ProgressView().accessibilityLabel("Loading All Medicine")
                }

                ZStack {
                    BrowserView(webView: browser.webView)
                    if let failure = browser.failure {
                        VStack(spacing: 12) {
                            Text("Couldn’t load this page").font(.headline)
                            Text(failure).multilineTextAlignment(.center)
                            Button("Try Again") { browser.retry() }
                                .buttonStyle(.borderedProminent)
                        }
                        .padding()
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .background(Color(uiColor: .systemBackground))
                    }
                }
            }
            .navigationTitle("All Medicine")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button {
                        browser.webView.goBack()
                    } label: {
                        Label("Back", systemImage: "chevron.backward")
                    }
                    .disabled(!browser.canGoBack)
                }
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button {
                        browser.retry()
                    } label: {
                        Label("Reload", systemImage: "arrow.clockwise")
                    }
                }
            }
            .sheet(isPresented: $showsNarration) {
                NarrationScreen(player: narration, onRead: browser.load) { episode, queue in
                    browser.webView.pauseAllMediaPlayback {
                        Task { @MainActor in narration.select(episode, queue: queue) }
                    }
                }
            }
            .task { browser.start() }
        }
    }
}

private struct BrowserView: UIViewRepresentable {
    let webView: WKWebView

    func makeUIView(context: Context) -> WKWebView { webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

@MainActor
private final class MedicineBrowser: NSObject, ObservableObject, WKNavigationDelegate {
    @Published private(set) var isLoading = false
    @Published private(set) var canGoBack = false
    @Published private(set) var failure: String?

    let webView: WKWebView
    private var activeNavigation: WKNavigation?
    private var lastRequestedURL: URL?

    override init() {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = true
    }

    func start() {
        if lastRequestedURL == nil {
            load(PublicationPage.today.url)
        }
    }

    func load(_ url: URL) {
        lastRequestedURL = url
        failure = nil
        activeNavigation = webView.load(URLRequest(url: url))
    }

    func retry() {
        load(lastRequestedURL ?? PublicationPage.today.url)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        if action.targetFrame?.isMainFrame == false {
            decisionHandler(["https", "about", "blob"].contains(url.scheme ?? "") ? .allow : .cancel)
            return
        }
        if NarrationCatalog.isPublicationURL(url) {
            if action.targetFrame == nil {
                decisionHandler(.cancel)
                load(url)
            } else {
                lastRequestedURL = url
                decisionHandler(.allow)
            }
            return
        }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated,
           ["https", "http", "mailto"].contains(url.scheme ?? "") {
            UIApplication.shared.open(url)
        }
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor response: WKNavigationResponse,
        decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
    ) {
        guard response.isForMainFrame else {
            decisionHandler(.allow)
            return
        }
        guard let url = response.response.url, NarrationCatalog.isPublicationURL(url) else {
            showFailure("This page redirected outside All Medicine.")
            decisionHandler(.cancel)
            return
        }
        if let httpResponse = response.response as? HTTPURLResponse,
           httpResponse.statusCode >= 400 {
            showFailure("The site returned HTTP \(httpResponse.statusCode).")
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        activeNavigation = navigation
        failure = nil
        isLoading = true
        canGoBack = webView.canGoBack
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard navigation === activeNavigation else { return }
        isLoading = false
        canGoBack = webView.canGoBack
        if let url = webView.url {
            lastRequestedURL = url
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        handleFailure(navigation, error: error)
    }

    func webView(
        _ webView: WKWebView,
        didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        handleFailure(navigation, error: error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        showFailure("The web page stopped responding.")
    }

    private func handleFailure(_ navigation: WKNavigation?, error: Error) {
        guard navigation === activeNavigation else { return }
        let error = error as NSError
        if error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled {
            isLoading = false
            return
        }
        showFailure(error.localizedDescription)
    }

    private func showFailure(_ message: String) {
        failure = message
        isLoading = false
        canGoBack = webView.canGoBack
    }
}
