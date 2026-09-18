/**
 * Which machine the visitor is on, so the page can lead with the one download
 * that works for them instead of a grid they must choose from.
 */

export type PlatformId = 'macos' | 'windows' | 'linux';

export interface PlatformInstall {
  id: PlatformId;
  /** What to call it in a button. */
  label: string;
  /** Remix icon class for the platform. */
  icon: string;
  /** The desktop app's file description. */
  app: string;
  /** The terminal install, for people who prefer it. */
  command: string;
  /** Short qualifier under the button. */
  note: string;
}

const INSTALLS: Record<PlatformId, PlatformInstall> = {
  macos: {
    id: 'macos',
    label: 'Download for macOS',
    icon: 'ri-apple-fill',
    app: 'Xlaunch.app · Apple silicon',
    command: 'npm i -g @xlaunch/cli && xlaunch web',
    note: 'macOS 12 or newer',
  },
  windows: {
    id: 'windows',
    label: 'Download for Windows',
    icon: 'ri-windows-fill',
    app: 'Xlaunch Setup .exe · 64-bit',
    command: 'npm i -g @xlaunch/cli && xlaunch web',
    note: 'Windows 10 or newer',
  },
  linux: {
    id: 'linux',
    label: 'Download for Linux',
    icon: 'ri-ubuntu-fill',
    app: 'AppImage · 64-bit',
    command: 'npm i -g @xlaunch/cli && xlaunch web',
    note: 'x64 · any modern distribution',
  },
};

/** Every download, in the order the download section lists them. */
export const ALL_INSTALLS: PlatformInstall[] = [INSTALLS.macos, INSTALLS.windows, INSTALLS.linux];

/**
 * Detect the visitor's platform from the user agent.
 * @returns the matching download, defaulting to macOS.
 */
export function detectPlatform(): PlatformInstall {
  if (typeof navigator === 'undefined') return INSTALLS.macos;
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return INSTALLS.windows;
  if (ua.includes('linux') && !ua.includes('android')) return INSTALLS.linux;
  return INSTALLS.macos;
}
