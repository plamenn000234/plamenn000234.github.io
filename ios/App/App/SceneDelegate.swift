import UIKit

// SwiftUI owns the window. This scene delegate must NOT implement scene(_:openURLContexts:): that would take URL
// delivery away from App.swift's .onOpenURL. It only takes the Home Screen quick actions (press and hold the icon),
// which SwiftUI does not surface.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        if let item = connectionOptions.shortcutItem { QuickActions.run(item) }
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        completionHandler(QuickActions.run(shortcutItem))
    }
}

/// Home Screen quick actions, declared in Info.plist (UIApplicationShortcutItems).
enum QuickActions {
    @discardableResult
    static func run(_ item: UIApplicationShortcutItem) -> Bool {
        switch item.type {
        case "app.toquebook.search": DeepLinks.shared.open(["hash": "#recipes"])
        case "app.toquebook.timers": DeepLinks.shared.open(["hash": "#tools"])
        case "app.toquebook.order": DeepLinks.shared.open(["hash": "#kitchen"])
        case "app.toquebook.today": DeepLinks.shared.open(["hash": "#today"])
        default: return false
        }
        return true
    }
}
