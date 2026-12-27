import AllMedicineKit
import AVFoundation
import Combine
import MediaPlayer

@MainActor
final class NarrationPlayer: ObservableObject {
    @Published private(set) var episode: NarrationEpisode?
    @Published private(set) var wantsPlayback = false
    @Published private(set) var error: String?
    @Published var lockScreenSkipsReviews = UserDefaults.standard.bool(forKey: "lockScreenSkipsReviews") {
        didSet {
            UserDefaults.standard.set(lockScreenSkipsReviews, forKey: "lockScreenSkipsReviews")
            updateNowPlaying()
        }
    }

    private let player = AVPlayer()
    private let commandCenter = MPRemoteCommandCenter.shared()
    private var statusObservation: NSKeyValueObservation?
    private var timeControlObservation: NSKeyValueObservation?
    private var endObserver: AnyCancellable?
    private var failureObserver: AnyCancellable?
    private var interruptionObserver: AnyCancellable?
    private var recordingIndex = 0
    private var resumeAfterInterruption = false

    init() {
        configureRemoteControls()
        timeControlObservation = player.observe(\.timeControlStatus, options: [.new]) { [weak self] _, _ in
            Task { @MainActor in self?.updateNowPlaying() }
        }
        interruptionObserver = NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)
            .sink { [weak self] notification in
                let type = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
                let options = notification.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt
                Task { @MainActor in self?.handleInterruption(type: type, options: options) }
            }
    }

    private var queue: [NarrationEpisode] = []
    private var queueIndex = 0

    var hasNext: Bool { queue.indices.contains(queueIndex + 1) }
    var hasPrevious: Bool { queue.indices.contains(queueIndex - 1) }

    func select(_ episode: NarrationEpisode, queue: [NarrationEpisode]) {
        if let index = queue.firstIndex(where: { $0.id == episode.id }) {
            self.queue = queue
            queueIndex = index
        } else {
            self.queue = [episode]
            queueIndex = 0
        }
        start(episode)
    }

    func next() {
        moveInQueue(by: 1)
    }

    func previous() {
        moveInQueue(by: -1)
    }

    private func moveInQueue(by offset: Int) {
        let index = queueIndex + offset
        guard queue.indices.contains(index) else { return }
        queueIndex = index
        start(queue[index])
    }

    private func start(_ episode: NarrationEpisode) {
        self.episode = episode
        recordingIndex = 0
        wantsPlayback = false
        resumeAfterInterruption = false
        error = nil
        loadRecording()
        play()
    }

    func togglePlayback() {
        if wantsPlayback {
            pause()
        } else {
            play()
        }
    }

    func stop() {
        pause()
        statusObservation = nil
        endObserver = nil
        failureObserver = nil
        player.replaceCurrentItem(with: nil)
        queue = []
        queueIndex = 0
        episode = nil
        error = nil
        updateNowPlaying()
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private func play() {
        guard let episode else { return }
        if player.currentItem == nil || player.currentItem?.status == .failed {
            recordingIndex = 0
            loadRecording()
        }
        guard let item = player.currentItem else { return }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .spokenAudio)
            try session.setActive(true)
            if item.duration.seconds.isFinite && player.currentTime() >= item.duration {
                player.seek(to: .zero)
            }
            error = nil
            wantsPlayback = true
            player.play()
            updateNowPlaying()
        } catch {
            self.error = "Couldn’t start audio for \(episode.id). \(error.localizedDescription)"
        }
    }

    private func pause() {
        resumeAfterInterruption = false
        wantsPlayback = false
        player.pause()
        updateNowPlaying()
    }

    private func seek(to seconds: Double) {
        guard let duration = player.currentItem?.duration.seconds,
              duration.isFinite, seconds.isFinite else { return }
        let target = CMTime(seconds: min(max(seconds, 0), duration), preferredTimescale: 600)
        player.seek(to: target) { [weak self] _ in
            Task { @MainActor in self?.updateNowPlaying() }
        }
    }

    func skip(_ seconds: Double) {
        seek(to: player.currentTime().seconds + seconds)
    }

    private func loadRecording() {
        guard let episode, episode.urls.indices.contains(recordingIndex) else { return }
        let item = AVPlayerItem(url: episode.urls[recordingIndex])
        statusObservation = item.observe(\.status, options: [.initial, .new]) { [weak self, weak item] _, _ in
            Task { @MainActor in
                guard let self, let item, self.player.currentItem === item else { return }
                if item.status == .failed {
                    self.recordingFailed()
                } else {
                    self.updateNowPlaying()
                }
            }
        }
        endObserver = NotificationCenter.default.publisher(for: AVPlayerItem.didPlayToEndTimeNotification, object: item)
            .sink { [weak self, weak item] _ in
                Task { @MainActor in
                    guard let self, let item, self.player.currentItem === item else { return }
                    if self.hasNext && self.wantsPlayback { self.next() }
                    else { self.pause() }
                }
            }
        failureObserver = NotificationCenter.default.publisher(for: AVPlayerItem.failedToPlayToEndTimeNotification, object: item)
            .sink { [weak self, weak item] _ in
                Task { @MainActor in
                    guard let self, let item, self.player.currentItem === item else { return }
                    self.recordingFailed()
                }
            }
        player.replaceCurrentItem(with: item)
        updateNowPlaying()
    }

    private func recordingFailed() {
        guard let episode else { return }
        let shouldPlay = wantsPlayback
        if episode.urls.indices.contains(recordingIndex + 1) {
            recordingIndex += 1
            loadRecording()
            if shouldPlay { player.play() }
        } else {
            pause()
            player.replaceCurrentItem(with: nil)
            error = "This recording is unavailable. Tap Play to retry."
            updateNowPlaying()
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
    }

    private func handleInterruption(type: UInt?, options: UInt?) {
        guard let type, let interruption = AVAudioSession.InterruptionType(rawValue: type) else { return }
        switch interruption {
        case .began:
            let wasPlaying = wantsPlayback
            pause()
            resumeAfterInterruption = wasPlaying
        case .ended:
            let shouldResume = resumeAfterInterruption &&
                AVAudioSession.InterruptionOptions(rawValue: options ?? 0).contains(.shouldResume)
            resumeAfterInterruption = false
            if shouldResume { play() }
        @unknown default:
            break
        }
    }

    private func configureRemoteControls() {
        commandCenter.nextTrackCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.next() }
            return .success
        }
        commandCenter.previousTrackCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.previous() }
            return .success
        }
        commandCenter.playCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.play() }
            return .success
        }
        commandCenter.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.pause() }
            return .success
        }
        commandCenter.togglePlayPauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.togglePlayback() }
            return .success
        }
        commandCenter.skipBackwardCommand.preferredIntervals = [15]
        commandCenter.skipBackwardCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.skip(-15) }
            return .success
        }
        commandCenter.skipForwardCommand.preferredIntervals = [30]
        commandCenter.skipForwardCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.skip(30) }
            return .success
        }
        commandCenter.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let event = event as? MPChangePlaybackPositionCommandEvent else {
                return .commandFailed
            }
            let seconds = event.positionTime
            Task { @MainActor in self?.seek(to: seconds) }
            return .success
        }
        updateNowPlaying()
    }

    private func updateNowPlaying() {
        let hasRecording = episode != nil && player.currentItem != nil
        let duration = player.currentItem?.duration.seconds ?? .nan
        let canSeek = hasRecording && duration.isFinite && duration > 0
        let usesTrackCommands = lockScreenSkipsReviews && queue.count > 1
        commandCenter.nextTrackCommand.isEnabled = hasRecording && usesTrackCommands && hasNext
        commandCenter.previousTrackCommand.isEnabled = hasRecording && usesTrackCommands && hasPrevious
        commandCenter.playCommand.isEnabled = hasRecording
        commandCenter.pauseCommand.isEnabled = hasRecording
        commandCenter.togglePlayPauseCommand.isEnabled = hasRecording
        commandCenter.changePlaybackPositionCommand.isEnabled = canSeek
        commandCenter.skipForwardCommand.isEnabled = canSeek && !usesTrackCommands
        commandCenter.skipBackwardCommand.isEnabled = canSeek && !usesTrackCommands

        let center = MPNowPlayingInfoCenter.default()
        guard let episode, hasRecording else {
            center.nowPlayingInfo = nil
            return
        }
        let elapsed = player.currentTime().seconds
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: episode.title,
            MPMediaItemPropertyArtist: "All Medicine",
            MPNowPlayingInfoPropertyElapsedPlaybackTime: elapsed.isFinite ? elapsed : 0,
            MPNowPlayingInfoPropertyPlaybackRate: player.timeControlStatus == .playing ? player.rate : 0,
            MPNowPlayingInfoPropertyDefaultPlaybackRate: 1
        ]
        if canSeek { info[MPMediaItemPropertyPlaybackDuration] = duration }
        center.nowPlayingInfo = info
    }
}
