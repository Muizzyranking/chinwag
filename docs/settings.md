# Settings

Everything in **Settings → Preferences**. Changes apply straight away unless noted.

<Shot name="preferences" themed alt="The Preferences page" hint="The whole Preferences page. Capture preferences-light and preferences-dark." />

## Appearance

| Setting | Choices             | What it does                                                                                                                                                                                                                            |
| ------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theme   | System, Light, Dark | System follows your desktop's light or dark setting. Chinwag does not read GTK colours; it keeps to a neutral palette so it fits any theme. The choice is also what websites see when they ask whether you prefer a light or dark page. |

## Windows

| Setting          | Choices          | What it does                                                                                                                                     |
| ---------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Layout           | Tabs, Separate   | Tabs: one window with a tab bar. Separate: each app has its own window, process and launcher entry. Changing it restarts Chinwag; sign-ins stay. |
| Tab bar position | Left, Top, Right | Where the tab bar sits. Tabs only.                                                                                                               |
| Show the tab bar | On, off          | Hide the bar for more room. **Ctrl+Shift+B** brings it back. Tabs only.                                                                          |

## Tray and startup

| Setting                                | What it does                                                                                                                                                                                                                                          |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Show a tray icon                       | Puts Chinwag in your panel's tray. The menu lists your apps, Settings and Quit, and the icon shows a dot when something is unread. It needs a tray in your panel, see [Desktop notes](/desktop).                                                      |
| Keep running when the window is closed | **On**: closing the window hides it and Chinwag keeps running, so notifications still arrive. **Off**: closing the window quits. Needs the tray icon; with the tray off, closing always quits, because there would be no way back to a hidden window. |
| Start when I log in                    | Starts Chinwag quietly at login. See [Tray and startup](/startup), which also covers Hyprland, sway and i3.                                                                                                                                           |

## Display

| Setting        | Choices                 | What it does                                                                                                                                                                                  |
| -------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Display system | Automatic, Wayland, X11 | Which windowing system Chromium uses. Changing it needs a restart; a banner offers **Restart now**. If scrolling or typing lags on Wayland, try X11. See [Troubleshooting](/troubleshooting). |

## Help

| Item              | What it does                                                                                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Diagnostic report | **Copy report** puts a note on the clipboard (and saves it) about how recent launches started, which graphics features were in use and how much memory was free. Links on the command line are removed. It holds no messages or sign-ins. Also `chinwag --report`. |

## Settings that are per app

These live in each app's options, see [Apps](/apps): turned on, shown in the tab bar or
launcher, notifications, sleep when idle, web links, icon, link types.

## Notifications

Each app's notifications go through your desktop's notification daemon with the app's name
and icon, using `notify-send`. A click takes you to the page that sent it, so WhatsApp opens
the right chat. If `notify-send` is missing, Chinwag falls back to Electron's own
notifications, with the app's name in the title.

## Files

| Path                                                | Contents                                         |
| --------------------------------------------------- | ------------------------------------------------ |
| `~/.config/Chinwag/settings.json`                   | Your settings                                    |
| `~/.config/Chinwag/apps/`                           | Sign-ins and site data, one folder per app       |
| `~/.config/Chinwag/icons/`                          | Site icons, fetched on your computer             |
| `~/.config/Chinwag/reports/`                        | Notes on recent launches                         |
| `~/.local/share/applications/chinwag-links.desktop` | The entry for link kinds you handed to Chinwag   |
| `~/.local/share/applications/chinwag-<app>.desktop` | Launcher entries for separate apps               |
| `~/.config/autostart/chinwag.desktop`               | Present only while **Start when I log in** is on |

Anyone who can read `~/.config/Chinwag` can use your sign-ins, as with a browser profile.
