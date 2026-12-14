import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        ToquebookViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// The web view of the app, with Toquebook's own native plugin (timers, files, sharing, Spotlight, sign in with Apple).
class ToquebookViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ToquebookPlugin())
        // A kitchen tool, not a web page: no rubber-band bounce past the top and bottom of the screen.
        webView?.scrollView.bounces = false
        webView?.allowsLinkPreview = false
    }
}
