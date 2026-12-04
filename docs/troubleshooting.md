# Troubleshooting

## Links do nothing

1. **Settings → Links**: is the row's switch on? "Currently opened by …" means another program holds it.
2. `xdg-mime query default x-scheme-handler/tg` should print `chinwag-links.desktop`. If it prints nothing, `xdg-utils` may be missing.
3. A web link (`https://…`) clicked in your browser stays in your browser. Paste it in **Links → Open a link now**, or run `chinwag '<link>'`.

## An app shows a blank page after sign-in

Some sign-in providers refuse apps like this. For company single sign-on, add the login
domain under **Other domains it signs in through** when you add the app as **Any website**.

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

Set **Display system** to **X11** and restart. See [Desktop notes](/desktop#lag-on-wayland).
If it is still slow, press **Copy report** soon after a slow start and attach it to an issue.

## Start from scratch

Quit Chinwag, then delete `~/.config/Chinwag`. That also deletes all sign-ins.
