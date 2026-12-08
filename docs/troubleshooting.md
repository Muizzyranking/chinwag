---
description: "Fix common Chinwag problems: links that do nothing, missing notifications, tray icon, lag on Wayland, offline banner."
---

# Troubleshooting

## "No internet connection" strip

When your computer loses its connection, or an app cannot load because of it, a strip appears
across the top of that app: **No internet connection**. You do not have to do anything. As soon
as the connection is back, Chinwag reloads the app and the strip goes away.

**Retry now** checks straight away instead of waiting. If it says **Still offline**, the
connection really is down. Because the app is reloaded when the connection returns, a half-written
message in it may be lost.

If the strip stays after you are online, press Ctrl+R to reload by hand. Some networks (hotel or
office Wi-Fi) sign you in on a web page first; do that, then press **Retry now**.

## Links do nothing

1. **Settings → Links**: is the row's switch on? "Currently opened by …" means another program holds it.
2. `xdg-mime query default x-scheme-handler/tg` should print `chinwag-links.desktop`. If it prints nothing, `xdg-utils` may be missing.
3. A web link (`https://…`) clicked in your browser stays in your browser. Paste it in **Links → Open a link now**, or run `chinwag '<link>'`.

## An app shows a blank page after sign-in

Some sign-in providers refuse apps like this. For company single sign-on, add the login
domain under **Other domains it signs in through** when you add the app as **Any website**.

## An app stays on its loading screen

Open the app's options and press **Clear cache**. This clears cached files and Service
Worker storage but keeps the sign-in, so you do not have to scan a QR code or sign in
again. Then open the app once more.

If that does not help, **Sign out** deletes the app's sign-in and data on this computer.
Use it only when you are ready to sign in from the start.

## A page freezes or stops responding

Chromium reports a frozen page to Chinwag. A dialog offers **Wait**, **Reload**, and, in
the tab layout, **Sleep tab**. Sleeping unloads the tab until you open it again, which
frees its memory without deleting anything.

For a page that misbehaves in another way, press **Ctrl+Shift+I** (or start with
`chinwag --devtools`) to open its developer tools. The **Console** shows errors and the
**Network** tab shows requests that never finish. Check what you share: the page may put
message text in an error.

## No notifications

- Install a notification daemon and `notify-send` (`libnotify`).
- Check the app's **Notifications** switch.
- A sleeping app cannot notify you. Turn off **Sleep when idle** for apps you rely on.

## No tray icon

Your panel needs a StatusNotifier tray. GNOME needs an AppIndicator extension. See
[Desktop notes](/desktop). Without a tray, turn **Show a tray icon** off so closing the
window quits instead of hiding it.

## Icons are letters

The site gave no usable icon, or you were offline when you added the app. Open the app's
options and press **Fetch again**, or **Choose image**.

## It does not start at login

On Hyprland, sway or i3, add a line to the window manager's config. See
[Tray and startup](/startup#hyprland-sway-i3-and-similar).

## Lag on Wayland

**Automatic** asks Chromium to pick Wayland or X11 for your desktop (`--ozone-platform-hint=auto`).
If Chinwag still lags or loads slowly on a Wayland desktop, set **Display system** to
**Wayland** and restart. If native Wayland lags on your hardware, set it to **X11** instead.
See [Desktop notes](/desktop#lag-on-wayland).
If it is still slow, press **Copy report** soon after a slow start and attach it to an issue.

## Start from scratch

To clear one app instead, open its options and press **Sign out**. That deletes its
sign-in and data but keeps the app in your list.

To clear everything, quit Chinwag, then delete `~/.config/Chinwag`. That also deletes all
sign-ins.
