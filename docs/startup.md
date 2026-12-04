# Tray and startup

Three independent switches under **Settings → Preferences → Tray and startup**.

| Show a tray icon | Keep running when closed | What happens when you close the window                    |
| :--------------: | :----------------------: | --------------------------------------------------------- |
|        On        |            On            | Chinwag hides in the tray and keeps notifying you.        |
|        On        |           Off            | Chinwag quits. The tray icon is there only while it runs. |
|       Off        |          (off)           | Chinwag quits.                                            |

So you can have a tray without anything staying in the background after you close the window.

In the separate layout each app has its own tray icon, with the same rules.

## Starting at login

Turn on **Start when I log in**. Chinwag then starts quietly, in the background:

- with the tab layout, it loads your apps and, if the tray is on, waits there;
- with separate apps, it starts each app that is turned on and not set to sleep.

Without a tray there is nothing to click, so Chinwag shows its window instead.

### How it works

Chinwag writes one file in your home folder, `~/.config/autostart/chinwag.desktop`, and
deletes it when you turn the switch off. This is the standard "autostart" mechanism. It is
scoped to your user, needs no root, and no background service of its own.

GNOME, KDE Plasma, Xfce, Cinnamon, MATE, LXQt and most other desktops read that folder when you log
in. Session managers such as `uwsm`, and `dex`, read it for window managers too.

### Hyprland, sway, i3 and similar

A bare window manager does not read the autostart folder at all, so the switch alone starts
nothing. This is not something an app can fix. Add one line to the window manager's own config
(the switch is then optional):

```lua
-- Hyprland, Lua config
hl.on("hyprland.start", function() hl.exec_cmd("chinwag --hidden") end)
```

```ini
# Hyprland, hyprlang config
exec-once = chinwag --hidden
```

```text
# sway and i3
exec chinwag --hidden
```

If you start Hyprland with `uwsm`, the autostart switch works and you need no line.

### Why not a systemd service?

A user service (`systemctl --user enable`) would also be scoped to your user. It starts
only when your session activates `graphical-session.target`, which GNOME, KDE and `uwsm` do and a
plain window manager does not. The environment it gets lacks your display variables unless the
session imports them. The autostart file reaches the same desktops with fewer moving parts, so
that is what Chinwag uses.

## Quitting for good

```sh
chinwag --quit     # quit Chinwag and every separate app
```

Or **Quit** in the tray menu, or **Ctrl+Q** in a window.
