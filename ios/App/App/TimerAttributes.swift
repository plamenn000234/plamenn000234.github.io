// A running kitchen timer shown on the Lock Screen and in the Dynamic Island (Live Activity).
// Shared by the app (starts and ends it) and the TimerWidget extension (draws it).
import Foundation
#if canImport(ActivityKit)
import ActivityKit

struct TimerAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        /// When the timer rings.
        var endAt: Date
        /// What it is for, e.g. "Risotto · 18 min".
        var label: String
    }
    /// The app's own id for this timer.
    var id: String
}
#endif
