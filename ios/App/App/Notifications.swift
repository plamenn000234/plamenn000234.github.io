// Who answers the iPhone's notification events. Set in AppDelegate at launch, so a tap that starts the app is not lost.
import UIKit
import UserNotifications

final class Notifications: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Notifications()

    /// The app is open: its own timer bell and toast already ring, so a timer shows no banner on top of it.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) {
        let kind = notification.request.content.userInfo["kind"] as? String
        done(kind == "timer" ? [] : [.banner, .list, .sound])
    }

    /// A tap on a timer opens Tools (the timers), on a reminder Today.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler done: @escaping () -> Void) {
        let kind = response.notification.request.content.userInfo["kind"] as? String
        DeepLinks.shared.open(["hash": kind == "timer" ? "#tools" : "#today"])
        done()
    }
}
