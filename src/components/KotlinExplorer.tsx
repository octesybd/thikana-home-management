import { useState } from 'react';
import { Check, Copy, FileCode2, FolderTree, Terminal } from 'lucide-react';
import { KOTLIN_PROJECT_FILES } from '../data/kotlinProjectFiles';
import { AccentPreset } from '../types/thikana';

interface KotlinExplorerProps {
  accent: AccentPreset;
  initialSubTab?: 'code' | 'vscode';
  onToast: (msg: string) => void;
}

const VSCODE_COMMANDS = [
  {
    title: '1. Install JDK 17 & Android Command-Line Tools',
    cmd: `# macOS (Homebrew)
brew install --cask temurin@17 android-commandlinetools

# Ubuntu / Debian
sudo apt update && sudo apt install -y openjdk-17-jdk unzip wget`,
  },
  {
    title: '2. Install Android SDK Platform 35 & Build Tools',
    cmd: `export ANDROID_HOME="$HOME/Android/Sdk"
sdkmanager --sdk_root="$ANDROID_HOME" \\
  "platform-tools" \\
  "platforms;android-35" \\
  "build-tools;35.0.0" \\
  "emulator" \\
  "system-images;android-35;google_apis;arm64-v8a"`,
  },
  {
    title: '3. Install Recommended VS Code Extensions',
    cmd: `code --install-extension fwcd.kotlin
code --install-extension vscjava.vscode-gradle
code --install-extension adelphes.android-dev-ext
code --install-extension mathiasfrohlich.Kotlin`,
  },
  {
    title: '4. Build & Deploy APK to Emulator or USB Phone via ADB',
    cmd: `./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.octesy.thikana/.MainActivity`,
  },
];

export function KotlinExplorer({
  accent,
  initialSubTab = 'code',
  onToast,
}: KotlinExplorerProps) {
  const [subTab, setSubTab] = useState<'code' | 'vscode'>(initialSubTab);
  const [selectedPath, setSelectedPath] = useState(KOTLIN_PROJECT_FILES[0].path);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile =
    KOTLIN_PROJECT_FILES.find((f) => f.path === selectedPath) ?? KOTLIN_PROJECT_FILES[0];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    onToast('Copied to clipboard');
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">
            Native Android Kotlin 2.0 + Jetpack Compose Blueprint
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Clean Architecture + MVVM · Hilt · Room Offline Cache · SharedTransitionLayout
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface)] p-1 border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setSubTab('code')}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'code' ? 'text-white' : 'text-[var(--text-secondary)]'
            }`}
            style={subTab === 'code' ? { backgroundColor: accent.primary } : undefined}
          >
            <FileCode2 size={15} />
            <span>Kotlin Source Files</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('vscode')}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold flex items-center gap-1.5 ${
              subTab === 'vscode' ? 'text-white' : 'text-[var(--text-secondary)]'
            }`}
            style={subTab === 'vscode' ? { backgroundColor: accent.primary } : undefined}
          >
            <Terminal size={15} />
            <span>VS Code Setup Guide</span>
          </button>
        </div>
      </div>

      {subTab === 'code' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Package Tree */}
          <div className="lg:col-span-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] px-2 pb-1">
              <FolderTree size={14} />
              <span>com.octesy.thikana</span>
            </div>
            <div className="space-y-1">
              {KOTLIN_PROJECT_FILES.map((file) => {
                const active = file.path === activeFile.path;
                const shortName = file.path.split('/').pop();
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`w-full min-h-[46px] rounded-xl px-3 py-2 text-left transition-colors ${
                      active
                        ? 'text-white'
                        : 'hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                    style={active ? { backgroundColor: accent.primary } : undefined}
                  >
                    <div className="text-xs font-bold truncate">{shortName}</div>
                    <div
                      className={`text-[11px] truncate ${
                        active ? 'text-white/80' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {file.pkg} · {file.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Code Viewer */}
          <div className="lg:col-span-8 rounded-3xl bg-[#0E1413] text-[#ECF3F1] border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#17211F]">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{activeFile.title}</p>
                <p className="text-[11px] font-mono-tabular text-[#98ADA7] truncate">
                  {activeFile.path}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(activeFile.path, activeFile.code)}
                className="min-h-[36px] rounded-lg px-3 bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                {copiedId === activeFile.path ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedId === activeFile.path ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 overflow-x-auto text-xs leading-relaxed font-mono-tabular max-h-[600px]">
              <code>{activeFile.code}</code>
            </pre>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {VSCODE_COMMANDS.map((step) => (
            <div
              key={step.title}
              className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">{step.title}</h3>
                <button
                  type="button"
                  onClick={() => handleCopy(step.title, step.cmd)}
                  className="min-h-[34px] rounded-lg px-2.5 bg-[var(--bg-elevated)] text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  {copiedId === step.title ? <Check size={13} /> : <Copy size={13} />}
                  <span>Copy</span>
                </button>
              </div>
              <pre className="rounded-2xl bg-[#0E1413] text-[#ECF3F1] p-4 overflow-x-auto text-xs font-mono-tabular leading-relaxed">
                <code>{step.cmd}</code>
              </pre>
            </div>
          ))}

          <div className="lg:col-span-2 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Important Tip for Jetpack Compose in VS Code
            </h3>
            <p>
              VS Code handles Kotlin editing (`fwcd.kotlin`), Gradle tasks (`vscjava.vscode-gradle`),
              logcat debugging, and ADB device deployment smoothly. Note that visual `@Preview`
              panes are exclusive to Android Studio; in VS Code, run{' '}
              <span className="font-mono-tabular text-[var(--text-primary)]">
                ./gradlew installDebug
              </span>{' '}
              against an Android Emulator or wireless ADB device (Android 11+ Wireless Debugging) for
              fast ~3-second incremental Compose builds.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
