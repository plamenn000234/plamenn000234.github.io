// Every tech card in the iPhone's own search (Spotlight): type "risotto" on the Home Screen and the card opens in
// Toquebook. Built from the library inside the app (public/index.json), once per app version, in the background.
import Foundation
import CoreSpotlight
import UniformTypeIdentifiers

enum Spotlight {
    private static let domain = "app.toquebook.cards"
    private static let doneKey = "tq-spotlight-build"

    static func hash(for id: String) -> String { "#r-" + id }

    static func indexIfNeeded() {
        guard CSSearchableIndex.isIndexingAvailable() else { return }
        let build = (Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "0")
        if UserDefaults.standard.string(forKey: doneKey) == build { return }
        DispatchQueue.global(qos: .utility).async {
            guard let url = Bundle.main.url(forResource: "index", withExtension: "json", subdirectory: "public"),
                  let data = try? Data(contentsOf: url),
                  let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let cards = root["r"] as? [[Any]] else { return }
            // index.json "r": [id, name, section number, subsection, ...]
            var items: [CSSearchableItem] = []
            items.reserveCapacity(cards.count)
            for c in cards {
                guard c.count > 3, let id = c[0] as? String, let name = c[1] as? String else { continue }
                let sub = c[3] as? String ?? ""
                let a = CSSearchableItemAttributeSet(contentType: UTType.text)
                a.title = name
                a.contentDescription = sub.isEmpty ? "Tech card" : "Tech card · " + sub
                a.keywords = name.components(separatedBy: CharacterSet(charactersIn: " ·,&()/")).filter { $0.count > 2 } + ["recipe", "tech card"]
                items.append(CSSearchableItem(uniqueIdentifier: id, domainIdentifier: domain, attributeSet: a))
            }
            let index = CSSearchableIndex.default()
            index.deleteSearchableItems(withDomainIdentifiers: [domain]) { _ in
                let batches = stride(from: 0, to: items.count, by: 1000).map { Array(items[$0..<min($0 + 1000, items.count)]) }
                let group = DispatchGroup()
                var failed = false
                for b in batches {
                    group.enter()
                    index.indexSearchableItems(b) { err in if err != nil { failed = true }; group.leave() }
                }
                group.notify(queue: .main) {
                    if !failed { UserDefaults.standard.set(build, forKey: doneKey) }
                }
            }
        }
    }
}
