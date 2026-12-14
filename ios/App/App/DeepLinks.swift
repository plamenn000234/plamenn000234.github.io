// Things that open a screen of the app from outside it: Spotlight results, Siri and Shortcuts, Home Screen quick
// actions, notification taps. They can arrive before the web app has loaded, so they wait here until the
// Toquebook plugin is ready, then go to the web app as an "open" event (see app/src/core/ios.ts).
import Foundation

final class DeepLinks {
    static let shared = DeepLinks()
    private var pending: [[String: Any]] = []
    private var handler: (([String: Any]) -> Void)?

    /// data: ["hash": "#r-43fc74fc"], ["search": "risotto"] or ["timer": 720, "label": "Risotto"].
    func open(_ data: [String: Any]) {
        DispatchQueue.main.async {
            if let h = self.handler { h(data) } else { self.pending.append(data) }
        }
    }

    func attach(_ h: @escaping ([String: Any]) -> Void) {
        DispatchQueue.main.async {
            self.handler = h
            let waiting = self.pending
            self.pending = []
            waiting.forEach(h)
        }
    }
}
