# Toquebook for iPhone and iPad

Capacitor app (`ios/App`) with the web app built in, plus native parts: timers on the Lock Screen and in the Dynamic Island,
reminders, Spotlight, Siri, quick actions, share sheet, Sign in with Apple and Google. Bundle id `app.toquebook`.
`tools/ios_project.rb` sets up the Xcode project. No Mac is needed: GitHub Actions builds it.

- **iPhone app (Capacitor iOS)** builds for the simulator on every pull request and starts it on an iPhone and an iPad.
- **iPhone app to TestFlight** signs and uploads a build. By hand, from main. It has not run yet: it waits for the account.

## Once, when the Apple Developer account is active
1. App Store Connect → Users and Access → Integrations → App Store Connect API: a key with the Admin role
   (Xcode needs it to make the distribution certificate). GitHub secrets: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID`.
2. Developer → Identifiers: `app.toquebook` (Sign in with Apple, Time Sensitive Notifications) and `app.toquebook.TimerWidget`.
   Then the app itself in App Store Connect.
3. Developer → Keys: a key with Sign in with Apple for `app.toquebook`. Worker variables `APPLE_TEAM_ID`, `APPLE_KEY_ID` (text)
   and `APPLE_KEY` (secret, the whole .p8 file). Without them signing in works, but deleting an account does not revoke Apple's token.
4. Google Cloud → Credentials → OAuth client ID → iOS, bundle id `app.toquebook`. Worker variable `GOOGLE_IOS_CLIENT_ID` (text).
   Until it is set the iPhone app shows only Sign in with Apple.
