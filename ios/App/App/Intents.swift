// Siri, the Shortcuts app and the Action button: "Start a Toquebook timer", "Find a tech card in Toquebook",
// "Open my order in Toquebook". Each opens the app on the right screen (DeepLinks -> app/src/core/ios.ts).
import AppIntents
import Foundation

struct StartTimerIntent: AppIntent {
    static var title: LocalizedStringResource = "Start a kitchen timer"
    static var description = IntentDescription("Starts a Toquebook timer that rings even when the phone is locked.")
    static var openAppWhenRun: Bool = true

    @Parameter(title: "Minutes", inclusiveRange: (1, 1440), requestValueDialog: "How many minutes?")
    var minutes: Int

    @Parameter(title: "For", description: "What the timer is for, like \"Risotto\"")
    var label: String?

    @MainActor
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let what = (label?.isEmpty == false ? label! : "\(minutes) min")
        DeepLinks.shared.open(["timer": minutes * 60, "label": what])
        return .result(dialog: "Heard. \(minutes) minutes.")
    }
}

struct FindCardIntent: AppIntent {
    static var title: LocalizedStringResource = "Find a tech card"
    static var description = IntentDescription("Searches the Toquebook tech cards.")
    static var openAppWhenRun: Bool = true

    @Parameter(title: "Dish", requestValueDialog: "Which dish?")
    var dish: String

    @MainActor
    func perform() async throws -> some IntentResult {
        let q = dish.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
        DeepLinks.shared.open(["hash": "#recipes?q=" + q])
        return .result()
    }
}

struct OpenOrderIntent: AppIntent {
    static var title: LocalizedStringResource = "Open my order list"
    static var description = IntentDescription("Opens the Kitchen tab with the order list.")
    static var openAppWhenRun: Bool = true

    @MainActor
    func perform() async throws -> some IntentResult {
        DeepLinks.shared.open(["hash": "#kitchen"])
        return .result()
    }
}

struct ToquebookShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: StartTimerIntent(),
                    phrases: ["Start a \(.applicationName) timer", "Start a timer in \(.applicationName)", "\(.applicationName) timer"],
                    shortTitle: "Kitchen timer", systemImageName: "timer")
        AppShortcut(intent: FindCardIntent(),
                    phrases: ["Find a tech card in \(.applicationName)", "Search \(.applicationName)"],
                    shortTitle: "Find a tech card", systemImageName: "magnifyingglass")
        AppShortcut(intent: OpenOrderIntent(),
                    phrases: ["Open my order in \(.applicationName)", "\(.applicationName) order list"],
                    shortTitle: "Order list", systemImageName: "list.bullet.clipboard")
    }
}
