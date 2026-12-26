# Build DehaPa Android TWA (.apk & .aab for Google Play Store)
# Prerequisite: Node.js + Java JDK 17 + Android Command-Line Tools (Bubblewrap auto-prompts if missing)
npm install -g @bubblewrap/cli
mkdir android-twa -ErrorAction SilentlyContinue
cd android-twa
bubblewrap init --manifest="https://www.dehapa.com/manifest.webmanifest"
bubblewrap build
Write-Output "Android APK & Play Store AAB generated inside android-twa/"
