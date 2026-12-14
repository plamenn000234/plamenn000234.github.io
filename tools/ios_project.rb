# Sets up the Xcode project of the iPhone app (ios/App/App.xcodeproj) after `npx cap add ios` made it:
# Toquebook's own Swift files, the timer sound, the privacy manifest, the entitlements, the bundle id, and the
# TimerWidget extension (kitchen timer on the Lock Screen and in the Dynamic Island). Safe to run again.
# Run: gem install xcodeproj && ruby tools/ios_project.rb
require "xcodeproj"

ROOT = File.expand_path("../ios/App", __dir__)
BUNDLE_ID = "app.toquebook"
VERSION = "1.0"
BUILD = "1"

project = Xcodeproj::Project.open(File.join(ROOT, "App.xcodeproj"))
app = project.targets.find { |t| t.name == "App" } or abort "no App target"
app_group = project.main_group.children.find { |g| g.respond_to?(:path) && g.path == "App" } or abort "no App group"

def file_ref(group, name)
  group.files.find { |f| f.path == name } || group.new_reference(name)
end

%w[DeepLinks.swift Spotlight.swift ToquebookPlugin.swift Notifications.swift Intents.swift TimerAttributes.swift].each do |f|
  ref = file_ref(app_group, f)
  app.source_build_phase.add_file_reference(ref, true)
end
%w[timer-done.caf PrivacyInfo.xcprivacy].each do |f|
  ref = file_ref(app_group, f)
  app.resources_build_phase.add_file_reference(ref, true)
end
file_ref(app_group, "App.entitlements")

app.build_configurations.each do |c|
  s = c.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = BUNDLE_ID
  s["MARKETING_VERSION"] = VERSION
  s["CURRENT_PROJECT_VERSION"] = BUILD
  s["CODE_SIGN_ENTITLEMENTS"] = "App/App.entitlements"
  s["TARGETED_DEVICE_FAMILY"] = "1,2"
  s["ASSETCATALOG_COMPILER_APPICON_NAME"] = "AppIcon"
end

# --- TimerWidget extension ---
widget = project.targets.find { |t| t.name == "TimerWidget" }
unless widget
  widget = project.new_target(:app_extension, "TimerWidget", :ios, "16.2", nil, :swift)
  group = project.main_group.find_subpath("TimerWidget", true)
  group.set_source_tree("<group>")
  group.set_path("TimerWidget")
  widget.source_build_phase.add_file_reference(file_ref(group, "TimerWidget.swift"), true)
  file_ref(group, "Info.plist")
  widget.source_build_phase.add_file_reference(file_ref(app_group, "TimerAttributes.swift"), true)

  app.add_dependency(widget)
  embed = app.new_copy_files_build_phase("Embed Foundation Extensions")
  embed.symbol_dst_subfolder_spec = :plug_ins
  bf = embed.add_file_reference(widget.product_reference, true)
  bf.settings = { "ATTRIBUTES" => ["RemoveHeadersOnCopy"] }
end

widget.build_configurations.each do |c|
  s = c.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = BUNDLE_ID + ".TimerWidget"
  s["PRODUCT_NAME"] = "$(TARGET_NAME)"
  s["INFOPLIST_FILE"] = "TimerWidget/Info.plist"
  s["GENERATE_INFOPLIST_FILE"] = "NO"
  s["MARKETING_VERSION"] = VERSION
  s["CURRENT_PROJECT_VERSION"] = BUILD
  s["SWIFT_VERSION"] = "5.0"
  s["TARGETED_DEVICE_FAMILY"] = "1,2"
  s["IPHONEOS_DEPLOYMENT_TARGET"] = "16.2"
  s["SKIP_INSTALL"] = "YES"
  s["CODE_SIGN_STYLE"] = "Automatic"
  s["LD_RUNPATH_SEARCH_PATHS"] = ["$(inherited)", "@executable_path/Frameworks", "@executable_path/../../Frameworks"]
  s["APPLICATION_EXTENSION_API_ONLY"] = "YES"
end

project.save
puts "ok: #{project.targets.map(&:name).join(', ')}"
