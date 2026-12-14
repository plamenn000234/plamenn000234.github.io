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
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
    ]

    private let center = UNUserNotificationCenter.current()
    private var appleCall: CAPPluginCall?
    private var appleDelegate: AppleSignIn?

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
