// The kitchen timer on the Lock Screen and in the Dynamic Island while it runs (Live Activity).
// The app starts and ends it (ToquebookPlugin.swift); this only draws it. Steel and paper, ticket orange, like the app.
import ActivityKit
import SwiftUI
import WidgetKit

@main
struct TimerWidgetBundle: WidgetBundle {
    var body: some Widget {
        TimerLiveActivity()
    }
}

private let orange = Color(red: 0.761, green: 0.255, blue: 0.047) // #C2410C
private let orangeDark = Color(red: 1.0, green: 0.478, blue: 0.2)  // #FF7A33

struct TimerLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TimerAttributes.self) { context in
            LockScreenTimer(state: context.state, stale: context.isStale)
                .activityBackgroundTint(Color(red: 0.11, green: 0.12, blue: 0.13))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Image(systemName: "timer").font(.title2).foregroundStyle(orangeDark).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Countdown(end: context.state.endAt).font(.title2.monospacedDigit().weight(.semibold))
                        .frame(maxWidth: 110, alignment: .trailing)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(context.state.label).font(.subheadline).lineLimit(1).foregroundStyle(.secondary)
                }
            } compactLeading: {
                Image(systemName: "timer").foregroundStyle(orangeDark)
            } compactTrailing: {
                Countdown(end: context.state.endAt).monospacedDigit().frame(maxWidth: 56)
            } minimal: {
                Image(systemName: "timer").foregroundStyle(orangeDark)
            }
            .keylineTint(orangeDark)
        }
    }
}

/// Counts down by itself on the device, second by second, without the app running.
struct Countdown: View {
    let end: Date
    var body: some View {
        if end > Date() {
            Text(timerInterval: Date()...end, countsDown: true)
        } else {
            Text("0:00")
        }
    }
}

struct LockScreenTimer: View {
    let state: TimerAttributes.ContentState
    let stale: Bool
    var body: some View {
        HStack(spacing: 14) {
            ZStack {
                Circle().fill(orange)
                Image(systemName: stale ? "bell.fill" : "timer").font(.title3.weight(.semibold)).foregroundStyle(.white)
            }
            .frame(width: 44, height: 44)
            VStack(alignment: .leading, spacing: 2) {
                Text(stale ? "Pick up!" : "Toquebook timer").font(.caption).foregroundStyle(.white.opacity(0.7))
                Text(state.label).font(.headline).foregroundStyle(.white).lineLimit(1)
            }
            Spacer(minLength: 8)
            Countdown(end: state.endAt).font(.system(size: 34, weight: .semibold).monospacedDigit())
                .foregroundStyle(.white).multilineTextAlignment(.trailing).frame(maxWidth: 130, alignment: .trailing)
        }
        .padding(16)
    }
}
