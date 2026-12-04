# Desktop notes

Chinwag has no code for any particular desktop or window manager. It relies on
standard Linux pieces, and your desktop decides how they behave.

| Feature                   | Needs                                                                             |
| ------------------------- | --------------------------------------------------------------------------------- |
| Notifications             | A notification daemon, and `notify-send`                                          |
| Tray icon                 | A bar or panel with a StatusNotifier tray. GNOME needs an AppIndicator extension. |
| Opening links             | `xdg-mime`, from `xdg-utils`                                                      |
| Screen sharing on Wayland | `xdg-desktop-portal` with the backend for your desktop                            |

With the tray off, closing a window quits Chinwag. See [Tray and startup](/startup).

## Window class

| Window                  | Class (Wayland app ID)                         |
| ----------------------- | ---------------------------------------------- |
| Chinwag                 | `chinwag`                                      |
| Chinwag run from source | `chinwag-dev`                                  |
| A separate app          | `chinwag-<id>`, for example `chinwag-whatsapp` |

The pattern `^chinwag(-.*)?$` matches all of them.

## Lag on Wayland

If scrolling or typing lags, open **Settings** and set **Display system** to **X11**,
then press **Restart now**. This has fixed it on an Intel Skylake laptop running
Hyprland. The cause is not yet known, so try it and see.

The same choice from a terminal, remembered if you had not chosen before:

```sh
chinwag --ozone-platform=x11
```

X11 apps on a Wayland session run through XWayland. With fractional scaling they
can look blurred.

### Still slow?

Open **Settings** and press **Copy report** soon after a slow start, then attach it
to an issue. It records how recent launches started, what graphics features were in
use and how much memory was free. Links on the command line are removed. It also
prints with `chinwag --report`.

## Hyprland

These examples use the Lua configuration.

Let Chinwag bring its window forward when you click a notification or a link:

```lua
hl.window_rule({ match = { class = "^chinwag(-.*)?$" }, focus_on_activate = true })
```

Start it quietly when you log in. Hyprland does not read the autostart folder, so the
**Start when I log in** switch alone does nothing unless you use `uwsm`. See
[Tray and startup](/startup).

```lua
hl.on("hyprland.start", function() hl.exec_cmd("chinwag --hidden") end)
```

## Sway

```text
focus_on_window_activation focus
```

## Known limits

- A site that sends notifications from its background worker may not have them shown
  under its own name.
- Some sign-in providers refuse to work inside apps like this one.
- Single sign-on through a company domain needs that domain listed, which is only
  possible for apps added as **Any website**.
- A bare window manager does not run login programs for you; see
  [Tray and startup](/startup).
