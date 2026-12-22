import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { app } from 'electron'

// "Open at login" on macOS. Electron's setLoginItemSettings goes through
// SMAppService, which refuses apps without an Apple-issued signature
// ("Operation not permitted") — this app is signed with a local certificate.
// A per-user LaunchAgent needs no signature: at login launchd runs
// `open -a "<app>"`, which starts the app as if double-clicked, so Screen
// Recording access stays the app's own. scripts/install-mac.sh writes the
// same file, so a fresh install starts at login by default.

const LABEL = 'com.snapshotstudio.app.launcher'
const BUNDLE_ID = 'com.snapshotstudio.app'

function agentPath(): string {
  return join(app.getPath('home'), 'Library', 'LaunchAgents', `${LABEL}.plist`)
}

// .../Snapshot Studio.app/Contents/MacOS/Snapshot Studio → .../Snapshot Studio.app
function bundlePath(): string {
  return resolve(app.getPath('exe'), '..', '..', '..')
}

const xml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function agentPlist(appPath: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/open</string>
    <string>-a</string>
    <string>${xml(appPath)}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>AssociatedBundleIdentifiers</key>
  <string>${BUNDLE_ID}</string>
</dict>
</plist>
`
}

export function launchAgentEnabled(): boolean {
  return existsSync(agentPath())
}

// Writes (pointing at this app's current location) or removes the agent.
export function setLaunchAgent(enabled: boolean): void {
  const path = agentPath()
  if (enabled) {
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, agentPlist(bundlePath()))
  } else {
    rmSync(path, { force: true })
  }
}
