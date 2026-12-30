// The iPhone side of the bridge the Android app calls window.ChefsheetApp (app/src/core/ios.ts builds that object on
// top of this plugin, so the screens need no iPhone-only code): kitchen timers (notification + Live Activity on the
// Lock Screen and in the Dynamic Island), reminders, saving PDF/CSV, sharing, copying, keeping the screen on,
// haptics, the App Store rating sheet and Sign in with Apple. It also hands deep links (Spotlight, Siri,
// quick actions, notification taps) to the web app as "open" events.
import Foundation
import UIKit
import Capacitor
import UserNotifications
import StoreKit
import AuthenticationServices
import CryptoKit
import AVFoundation
#if canImport(ActivityKit)
import ActivityKit
#endif

@objc(ToquebookPlugin)
public class ToquebookPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ToquebookPlugin"
    public let jsName = "Toquebook"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setTimer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelTimer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setReminder", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelReminder", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "copyText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "keepScreenOn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestReview", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "appleSignIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "googleSignIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hush", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
    ]

    private let center = UNUserNotificationCenter.current()
    private var appleCall: CAPPluginCall?
    private var appleDelegate: AppleSignIn?
    private var google: GoogleSignIn?
    private lazy var speaker = Speaker()

    override public func load() {
        DeepLinks.shared.attach { [weak self] data in
            self?.notifyListeners("open", data: data, retainUntilConsumed: true)
        }
        Spotlight.indexIfNeeded()
        Self.endOldActivities()
    }

    // MARK: notifications

    /// Asks once (the first timer or reminder), then remembers the answer like any iPhone app.
    private func allowed(_ done: @escaping (Bool) -> Void) {
        center.getNotificationSettings { s in
            switch s.authorizationStatus {
            case .authorized, .provisional, .ephemeral: done(true)
            case .notDetermined:
                self.center.requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in done(ok) }
            default: done(false)
            }
        }
    }

    private func schedule(id: String, at: Date, title: String, body: String, kind: String, timeSensitive: Bool) {
        allowed { ok in
            guard ok else { return }
            let c = UNMutableNotificationContent()
            c.title = title
            c.body = body
            c.sound = kind == "timer" ? UNNotificationSound(named: UNNotificationSoundName("timer-done.caf")) : .default
            c.userInfo = ["kind": kind]
            c.threadIdentifier = kind
            if timeSensitive { c.interruptionLevel = .timeSensitive }
            let secs = max(1, at.timeIntervalSinceNow)
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: secs, repeats: false)
            self.center.add(UNNotificationRequest(identifier: kind + ":" + id, content: c, trigger: trigger))
        }
    }

    // MARK: timers

    @objc func setTimer(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let endMs = call.getDouble("endAt") else { return call.reject("id and endAt") }
        let label = call.getString("label") ?? "Timer"
        let end = Date(timeIntervalSince1970: endMs / 1000)
        schedule(id: id, at: end, title: "Pick up! " + label, body: "Timer done.", kind: "timer", timeSensitive: true)
        Self.startActivity(id: id, end: end, label: label)
        call.resolve()
    }

    @objc func cancelTimer(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("id") }
        center.removePendingNotificationRequests(withIdentifiers: ["timer:" + id])
        center.removeDeliveredNotifications(withIdentifiers: ["timer:" + id])
        Self.endActivity(id: id)
        call.resolve()
    }

    @objc func setReminder(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let atMs = call.getDouble("at") else { return call.reject("id and at") }
        schedule(id: id, at: Date(timeIntervalSince1970: atMs / 1000), title: call.getString("title") ?? "Toquebook",
                 body: call.getString("text") ?? "", kind: "rem", timeSensitive: false)
        call.resolve()
    }

    @objc func cancelReminder(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("id") }
        center.removePendingNotificationRequests(withIdentifiers: ["rem:" + id])
        call.resolve()
    }

    // MARK: Live Activity (Lock Screen + Dynamic Island)

    private static func startActivity(id: String, end: Date, label: String) {
        #if canImport(ActivityKit)
        guard #available(iOS 16.2, *), ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        endActivity(id: id)
        let state = TimerAttributes.ContentState(endAt: end, label: label)
        _ = try? Activity.request(attributes: TimerAttributes(id: id),
                                  content: ActivityContent(state: state, staleDate: end.addingTimeInterval(60)))
        #endif
    }

    private static func endActivity(id: String) {
        #if canImport(ActivityKit)
        guard #available(iOS 16.2, *) else { return }
        for a in Activity<TimerAttributes>.activities where a.attributes.id == id {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
        #endif
    }

    /// Timers that rang while the app was closed: their Lock Screen cards go after a few minutes.
    private static func endOldActivities() {
        #if canImport(ActivityKit)
        guard #available(iOS 16.2, *) else { return }
        for a in Activity<TimerAttributes>.activities where a.content.state.endAt < Date().addingTimeInterval(-300) {
            Task { await a.end(nil, dismissalPolicy: .immediate) }
        }
        #endif
    }

    // MARK: files, sharing, clipboard

    /// PDF or CSV: the iPhone's share sheet, which has "Save to Files", Mail, AirDrop, Print, WhatsApp...
    @objc func saveFile(_ call: CAPPluginCall) {
        guard let name = call.getString("name"), let b64 = call.getString("base64"),
              let data = Data(base64Encoded: b64) else { return call.reject("name and base64") }
        let safe = name.replacingOccurrences(of: "/", with: "_")
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(safe)
        do { try data.write(to: url, options: .atomic) } catch { return call.reject("write failed") }
        present(items: [url], call: call)
    }

    @objc func shareText(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        present(items: [text], call: call)
    }

    private func present(items: [Any], call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { return call.reject("no screen") }
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            if let pop = sheet.popoverPresentationController { // iPad: from the middle of the screen
                pop.sourceView = vc.view
                pop.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 1, height: 1)
                pop.permittedArrowDirections = []
            }
            sheet.completionWithItemsHandler = { _, done, _, _ in call.resolve(["done": done]) }
            vc.present(sheet, animated: true)
        }
    }

    @objc func copyText(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        DispatchQueue.main.async { UIPasteboard.general.string = text; call.resolve() }
    }

    // MARK: screen, haptics, rating

    @objc func keepScreenOn(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = on; call.resolve() }
    }

    /// "tap" (a light tick), "alarm" (timer done) or "success".
    @objc func haptic(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "tap"
        DispatchQueue.main.async {
            switch kind {
            case "alarm": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            call.resolve()
        }
    }

    @objc func requestReview(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let scene = UIApplication.shared.connectedScenes.first(where: { $0.activationState == .foregroundActive }) as? UIWindowScene {
                AppStore.requestReview(in: scene)
            }
            call.resolve()
        }
    }

    // MARK: reading the steps aloud

    /// Reads a sentence after the ones before it, in "en" or "es". Fails when the iPhone has no voice for that language.
    @objc func speak(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? "", lang = call.getString("lang") ?? "en"
        DispatchQueue.main.async {
            if self.speaker.speak(text, lang) { call.resolve() } else { call.reject("No voice", "no_voice") }
        }
    }

    /// Stops at once and forgets the rest.
    @objc func hush(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.speaker.hush(); call.resolve() }
    }

    @objc func info(_ call: CAPPluginCall) {
        let i = Bundle.main.infoDictionary
        call.resolve(["version": i?["CFBundleShortVersionString"] as? String ?? "", "build": i?["CFBundleVersion"] as? String ?? ""])
    }

    // MARK: Sign in with Apple

    @objc func appleSignIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.appleCall = call
            let req = ASAuthorizationAppleIDProvider().createRequest()
            req.requestedScopes = [.fullName, .email]
            let d = AppleSignIn(anchor: self.bridge?.viewController?.view.window) { result in
                guard let c = self.appleCall else { return }
                self.appleCall = nil
                self.appleDelegate = nil
                switch result {
                case .success(let v): c.resolve(v)
                case .failure(let e): c.reject(e.localizedDescription, (e as NSError).code == ASAuthorizationError.canceled.rawValue ? "canceled" : "failed")
                }
            }
            self.appleDelegate = d
            let ctl = ASAuthorizationController(authorizationRequests: [req])
            ctl.delegate = d
            ctl.presentationContextProvider = d
            ctl.performRequests()
        }
    }
}

extension ToquebookPlugin {
    // MARK: Sign in with Google

    @objc func googleSignIn(_ call: CAPPluginCall) {
        guard let clientId = call.getString("clientId"), clientId.hasSuffix(".apps.googleusercontent.com") else { return call.reject("clientId") }
        DispatchQueue.main.async {
            let g = GoogleSignIn(clientId: clientId, anchor: self.bridge?.viewController?.view.window)
            self.google = g
            g.start { result in
                DispatchQueue.main.async {
                    self.google = nil
                    switch result {
                    case .success(let token): call.resolve(["idToken": token])
                    case .failure(let e):
                        let canceled = (e as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                        call.reject(e.localizedDescription, canceled ? "canceled" : "failed")
                    }
                }
            }
        }
    }
}

/// Google's sign-in page in the iPhone's own secure browser sheet (web views may not show it), with PKCE, so no Google
/// SDK and no secret is needed: https://developers.google.com/identity/protocols/oauth2/native-app
final class GoogleSignIn: NSObject, ASWebAuthenticationPresentationContextProviding {
    private struct Failed: LocalizedError { let errorDescription: String? }
    private let clientId: String
    private let anchor: UIWindow?
    private let verifier = GoogleSignIn.random()
    private let state = GoogleSignIn.random()
    private var session: ASWebAuthenticationSession?
    private var scheme: String { clientId.split(separator: ".").reversed().joined(separator: ".") }
    private var redirect: String { scheme + ":/oauth2redirect" }

    init(clientId: String, anchor: UIWindow?) { self.clientId = clientId; self.anchor = anchor }

    private static func base64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
    private static func random() -> String {
        var g = SystemRandomNumberGenerator()
        return base64url(Data((0..<32).map { _ in UInt8.random(in: 0...255, using: &g) }))
    }

    func start(_ done: @escaping (Result<String, Error>) -> Void) {
        var c = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        c.queryItems = [
            URLQueryItem(name: "client_id", value: clientId), URLQueryItem(name: "redirect_uri", value: redirect),
            URLQueryItem(name: "response_type", value: "code"), URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: Self.base64url(Data(SHA256.hash(data: Data(verifier.utf8))))),
            URLQueryItem(name: "code_challenge_method", value: "S256"), URLQueryItem(name: "state", value: state),
        ]
        let s = ASWebAuthenticationSession(url: c.url!, callbackURLScheme: scheme) { url, error in
            if let error { return done(.failure(error)) }
            let q = url.flatMap { URLComponents(url: $0, resolvingAgainstBaseURL: false) }?.queryItems ?? []
            guard q.first(where: { $0.name == "state" })?.value == self.state,
                  let code = q.first(where: { $0.name == "code" })?.value else { return done(.failure(Failed(errorDescription: "Google did not sign you in"))) }
            self.exchange(code, done)
        }
        s.presentationContextProvider = self
        session = s
        if !s.start() { done(.failure(Failed(errorDescription: "Could not open the sign-in page"))) }
    }

    private func exchange(_ code: String, _ done: @escaping (Result<String, Error>) -> Void) {
        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "client_id", value: clientId), URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "code_verifier", value: verifier), URLQueryItem(name: "grant_type", value: "authorization_code"),
            URLQueryItem(name: "redirect_uri", value: redirect),
        ]
        var r = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        r.httpMethod = "POST"
        r.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        // a "+" means a space in a form, and URLComponents leaves it as it is
        r.httpBody = form.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B").data(using: .utf8)
        URLSession.shared.dataTask(with: r) { data, _, error in
            if let error { return done(.failure(error)) }
            let j = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            guard let token = j?["id_token"] as? String else { return done(.failure(Failed(errorDescription: "Google did not sign you in"))) }
            done(.success(token))
        }.resume()
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        if let a = anchor { return a }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.compactMap { $0.keyWindow }.first ?? ASPresentationAnchor(windowScene: scenes[0])
    }
}

/// Runs one Sign in with Apple request and hands back the identity token for the server to check.
final class AppleSignIn: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private let anchor: UIWindow?
    private let done: (Result<[String: Any], Error>) -> Void
    init(anchor: UIWindow?, done: @escaping (Result<[String: Any], Error>) -> Void) { self.anchor = anchor; self.done = done }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        if let a = anchor { return a }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.compactMap { $0.keyWindow }.first ?? ASPresentationAnchor(windowScene: scenes[0])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let c = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tok = c.identityToken.flatMap({ String(data: $0, encoding: .utf8) }) else {
            return done(.failure(NSError(domain: "apple", code: -1)))
        }
        let name = [c.fullName?.givenName, c.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
        done(.success([
            "identityToken": tok,
            "authorizationCode": c.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? "",
            "user": c.user, "email": c.email ?? "", "name": name,
        ]))
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) { done(.failure(error)) }
}

/// The iPhone's own voice for cook mode. Music from another app gets quieter while a step is read and comes back after it.
/// Works on the main thread only. Stops when the app is put away: nobody could stop it from there.
final class Speaker: NSObject, AVSpeechSynthesizerDelegate {
    private let voice = AVSpeechSynthesizer()

    override init() {
        super.init()
        voice.delegate = self
        NotificationCenter.default.addObserver(self, selector: #selector(hush), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    func speak(_ text: String, _ lang: String) -> Bool {
        guard let v = AVSpeechSynthesisVoice(language: lang == "es" ? "es-ES" : "en-GB") else { return false }
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .spokenAudio, options: [.duckOthers])
        try? session.setActive(true)
        let u = AVSpeechUtterance(string: text)
        u.voice = v
        voice.speak(u) // the synthesizer keeps its own queue
        return true
    }

    @objc func hush() { if voice.isSpeaking { voice.stopSpeaking(at: .immediate) } }

    /// After the last sentence the sound goes back to other apps. The short wait lets the next sentence of the queue begin.
    private func rest() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if !self.voice.isSpeaking { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
        }
    }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { rest() }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didCancel u: AVSpeechUtterance) { rest() }
}
