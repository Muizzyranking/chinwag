# Tips

Small things that make Chinwag nicer to live with. The first half applies everywhere. Then
come sections for particular desktops and window managers.

## Everyday tips

**Give each person their own sign-in.** Add the same service twice (two WhatsApp accounts, a
work and a personal Slack) and each copy keeps its own session. See [Apps](/apps).

**Start with the layout you will actually use.** Tabs suit a laptop with one busy window.
Separate apps suit a tiling window manager or a big screen, because each app can sit on its own
workspace. Switching later keeps your sign-ins.

**Let sleeping apps sleep.** Turn on **Sleep when idle** for apps you only check now and then.
The trade-off: a sleeping app cannot notify you, so leave it off for chat apps you rely on.

**Open any link from a terminal.** `xdg-open "tg://resolve?domain=durov"` is the quickest way
to test that a link type works. In Chinwag, **Links → Open a link now** does the same.

**Check who handles a scheme.**

```sh
xdg-mime query default x-scheme-handler/tg
```

It prints the launcher entry that owns it. `chinwag-links.desktop` means Chinwag.

**Invent link types for sites you like.** The link type form takes any scheme and an address with
`{path}` in it. See [the Reddit example](/links#example-reddit).

**Pin a launcher to a key.** In the separate layout, `chinwag --app=<id>` opens one app,
so you can give it a shortcut in any desktop. The id is shown in the app's launcher entry and in its options.

**Back up your setup.** Everything is in `~/.config/Chinwag` (settings, and one folder per app
with its sign-in). Copy it, and a new computer starts where the old one stopped. Chinwag should
be closed while you copy.

**Quit everything cleanly.** `chinwag --quit` closes Chinwag and every separate app, which is
handy before an update.

**Update by installing again.** Run the same install command as the first time. Settings stay.

## Notifications

- Notifications go to your desktop's own notification daemon (mako, dunst, GNOME, KDE). Chinwag
  does not draw its own, so do-not-disturb modes there apply.
- If a notification arrives but clicking it does not raise the window, your window manager is
  blocking focus requests. See the window manager notes below.
- If you see none at all, check that `notify-send "test"` works. If that is silent too, the
  problem is the daemon, not Chinwag.

## Screen sharing and calls on Wayland

Sharing your screen from Meet, Teams or Discord needs a portal. Install
`xdg-desktop-portal` and the backend for your desktop: `xdg-desktop-portal-gnome`,
`-kde`, `-wlr` (sway and others) or `-hyprland`. Log out and back in once after installing.
Microphone and camera prompts come from the site, as in any browser.

## Memory

Chinwag is built on Electron, so every app is a Chromium page and costs memory like a browser tab.
Fewer apps running means less memory. Ways to trim it: switch on **Sleep when idle**, turn off
apps you rarely use, and turn off **Keep running when closed** if you only open Chinwag now and then.

## Hyprland

Class names: the main window is `chinwag`, a separate app is `chinwag-<id>`. The pattern
`^chinwag(-.*)?$` matches all of them. These snippets use the Lua configuration.

::: warning Checked against community documentation
The function names below (`hl.bind`, `hl.exec_cmd`, `hl.dsp.exec_cmd`, `hl.window_rule`,
`hl.on`) match the published Lua API reference. The exact set of rule fields can change between
Hyprland releases, so if something is rejected, compare with the
[Hyprland wiki](https://wiki.hypr.land/) for your version.
:::

**Let Chinwag raise its window** when you click a notification or a link:

```lua
hl.window_rule({ match = { class = "^chinwag(-.*)?$" }, focus_on_activate = true })
```

**Start at login.** Hyprland does not read the autostart folder (unless you start it with
`uwsm`), so use the startup event:

```lua
hl.on("hyprland.start", function() hl.exec_cmd("chinwag --hidden") end)
```

**Put an app on its own workspace** (separate layout):

```lua
hl.window_rule({ match = { class = "^chinwag-whatsapp$" }, workspace = "3" })
```

**A key for each app:**

```lua
hl.bind("SUPER+W", hl.dsp.exec_cmd("chinwag --app=whatsapp"))
hl.bind("SUPER+T", hl.dsp.exec_cmd("chinwag --app=telegram"))
```

**Open an app floating at a set size** (handy for a chat you want beside your editor):

```lua
hl.window_rule({
  match = { class = "^chinwag-telegram$" },
  float = true,
  size = "40% 80%",
})
```

**A scratchpad chat.** Hyprland has special workspaces that you toggle on and off, which suits
a chat window. Move a window there with a rule, and toggle it from a key with
`hl.dsp.workspace.toggle_special`. The Lua reference lists both functions; the exact
rule value for a special workspace (`special:name`) is not shown in the examples we could check,
so verify it on your version.

**Tray in waybar.** Add the `tray` module to waybar. With the tray off in Chinwag's settings
there is nothing to show, and with it on you get one icon with Show, Settings and Quit.

**Slow or laggy?** Try the X11 display system in Settings. See [Desktop notes](/desktop#lag-on-wayland).

## Sway

```text
focus_on_window_activation focus
assign [app_id="chinwag-whatsapp"] workspace number 3
bindsym $mod+w exec chinwag --app=whatsapp
exec chinwag --hidden
```

The first line lets a clicked notification raise the window. The rest put WhatsApp on workspace 3,
give it a key, and start Chinwag quietly. Use `swaymsg -t get_tree | grep app_id` to see
the real names. Under XWayland the class shows as `class`, so use `[class="..."]` instead.

## i3

```text
assign [class="chinwag-whatsapp"] 3
bindsym $mod+w exec chinwag --app=whatsapp
exec --no-startup-id chinwag --hidden
```

Find a window's class with `xprop WM_CLASS` and a click. i3 runs on X11, so Chinwag uses X11
there with no setting needed.

## GNOME

- The tray needs an extension. GNOME removed tray icons, so install **AppIndicator and
  KStatusNotifierItem Support**. Without it, turn off **Tray icon** in Settings, or closing a window
  with keep-running on leaves Chinwag with no visible way back except its launcher entry.
- **Start when I log in** works as is. It uses the standard autostart folder.
- Separate apps appear in the Activities overview as their own icons.

## KDE Plasma

- The tray works out of the box.
- **Start when I log in** works as is, and shows up under _System Settings → Autostart_.
- To pin an app to a virtual desktop, open _System Settings → Window Management → Window Rules_
  and match the window class `chinwag-<id>`.
- Notifications follow the rules in _System Settings → Notifications_, per application.

## Other desktops

Chinwag has no code for any particular desktop. If yours is not here, the pattern holds: find the
window class (`chinwag-<id>`) with your window manager's tools, and use it in its rules.
If you write up your setup, a pull request to this page is welcome.
