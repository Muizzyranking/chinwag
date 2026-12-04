/** What the Chinwag pages are told. Types only. */
import type { AppEntry } from './apps';
import type { Settings } from './settings';

export interface UiApp extends AppEntry {
  icon: string;
  unread: number;
  asleep: boolean;
  address: string;
  /** Schemes the app opens without any rules of your own. */
  builtIn: string[];
}

export interface UiScheme {
  scheme: string;
  /** Apps that open it, if turned on. */
  apps: { id: string; name: string; icon: string }[];
  /** Whether Chinwag asked the system to send these links to it. */
  claimed: boolean;
  /** Who the system sends these links to: null while unknown or if nobody. */
  handler: { ours: boolean; name: string } | null;
}

/** Links that more than one app could open, and which one wins. */
export interface UiChoice {
  key: string;
  label: string;
  apps: { id: string; name: string; icon: string }[];
  /** The remembered app, or empty to ask each time. */
  target: string;
}

export interface UiState {
  settings: Pick<Settings, 'mode' | 'display' | 'tabPosition' | 'tabBar' | 'tray' | 'closeToTray' | 'autostart' | 'theme'>;
  apps: UiApp[];
  catalog: { type: string; name: string; icon: string; colour: string; loading: boolean }[];
  schemes: UiScheme[];
  choices: UiChoice[];
  /** The app being shown, or "settings". */
  active: string;
  /** Counts requests to open the dialog for adding an app. */
  addRequest: number;
  /** A short message to show; the number changes with each new one. */
  notice: { text: string; n: number };
  restartNeeded: boolean;
  /** True on desktops that do not start login programs by themselves, such as Hyprland. */
  startupHint: boolean;
  version: string;
}
