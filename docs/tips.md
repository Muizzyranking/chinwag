---
description: "Tips for Chinwag on Hyprland, sway, i3, GNOME and KDE: notifications, focus, workspaces, screen sharing and more."
---

# Tips

Small things that make Chinwag nicer to live with. The first half applies everywhere. Then
come sections for particular desktops and window managers.

## Everyday tips

**Give each person their own sign-in.** Add the same service twice (two WhatsApp accounts, a
work and a personal Slack) and each copy keeps its own session. See [Apps](/apps).

**Tabs or separate apps is only a preference.** Tabs keep everything in one window. Separate apps give each
service its own window and launcher entry. Neither is better, and you can switch whenever you like without signing in again.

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
`{path}` in it. See [the Gmail example](/links#example-open-email-links-in-gmail).

**Pin a launcher to a key.** In the separate layout, `chinwag --app=<id>` opens one app,
so you can give it a shortcut in any desktop. The id is shown in the app's launcher entry and in its options.

**Back up your setup.** Everything is in `~/.config/Chinwag` (settings, and one folder per app
with its sign-in). Copy it, and a new computer starts where the old one stopped. Chinwag should
be closed while you copy.

**Quit everything cleanly.** `chinwag --quit` closes Chinwag and every separate app, which is
handy before an update.

**Update by installing again.** Run the same install command as the first time. Settings stay.

## Notifications

Many apps show a desktop notification and also play their own sound. If you also hear your
desktop's notification sound, you get two sounds at once. Turning one of them off fixes it:

- **Keep the app's own sound, silence the desktop's.** Set your notification daemon (mako,
  dunst, GNOME, KDE) to be silent. Each app then keeps its own recognisable sound, and the
  desktop only shows the pop-up.
- **Keep the desktop's sound, silence the app's.** Turn the sound off inside the app. In WhatsApp
  Web: *Settings → Notifications → Sounds*. Telegram, Discord and Slack have a similar switch in
  their own notification settings. Chinwag leaves this to each app on purpose, because muting a
  page completely would also mute calls and voice messages.

More about notifications:

- Notifications go to your desktop's own notification daemon. Chinwag does not draw its own, so
  do-not-disturb modes there apply.
- If a notification arrives but clicking it does not bring the window forward, your window
  manager is refusing the request. See the notes for your desktop below.
- If you see none at all, run `notify-send "test"` in a terminal. If that shows nothing either,
  the problem is the notification daemon, not Chinwag.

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

These snippets use Hyprland's Lua configuration.

::: warning Checked against community documentation
The function names below (`hl.bind`, `hl.exec_cmd`, `hl.dsp.exec_cmd`, `hl.window_rule`,
`hl.on`) match the published Lua API reference. Rule fields can change between Hyprland
releases, so if something is rejected, compare with the [Hyprland wiki](https://wiki.hypr.land/)
for your version.
:::

### Make notifications and links bring the window forward

By default Hyprland does not switch to a window that asks for attention. When you click a
notification, or open a link that belongs to one of your apps, the window opens or updates in
the background and you are left where you were. This rule tells Hyprland to focus it:

```lua
hl.window_rule({ match = { class = "^chinwag(-.*)?$" }, focus_on_activate = true })
```

**What `class` is.** Every window has a class name that window managers use to recognise it. It
is how the rule above knows which windows are Chinwag's. Chinwag's windows are named like this:

| Window | Class |
| --- | --- |
| Chinwag itself | `chinwag` |
| A separate app, such as WhatsApp | `chinwag-whatsapp` |

`^chinwag(-.*)?$` is a pattern that matches all of them. To see the class of any window, run
`hyprctl clients` and look for `class:`.

### Start Chinwag when you log in

Hyprland does not read the autostart folder (unless you start it with `uwsm`), so the
**Start when I log in** switch alone does nothing. Add this instead:

```lua
hl.on("hyprland.start", function() hl.exec_cmd("chinwag --hidden") end)
```

### Using the class for more

These need the **separate apps** layout, where each app has its own window and class.

Put an app on its own workspace:

```lua
hl.window_rule({ match = { class = "^chinwag-whatsapp$" }, workspace = "3" })
```

A key for each app:

```lua
hl.bind("SUPER+W", hl.dsp.exec_cmd("chinwag --app=whatsapp"))
hl.bind("SUPER+T", hl.dsp.exec_cmd("chinwag --app=telegram"))
```

Open an app floating at a set size:

```lua
hl.window_rule({
  match = { class = "^chinwag-telegram$" },
  float = true,
  size = "40% 80%",
})
```

Hyprland also has special workspaces, a hidden workspace you toggle with a key, which suits a
chat window. The Lua reference lists `hl.dsp.workspace.toggle_special`, but the exact rule value
that sends a window there was not in the examples we could check, so confirm it on your version.

### Tray and lag

Add the `tray` module to waybar to see Chinwag's tray icon. If scrolling or typing lags, try the X11
display system in Settings. See [Desktop notes](/desktop#lag-on-wayland).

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
- **Start when I log in** works as is, and shows up under *System Settings → Autostart*.
- To pin an app to a virtual desktop, open *System Settings → Window Management → Window Rules*
  and match the window class `chinwag-<id>`.
- Notifications follow the rules in *System Settings → Notifications*, per application.

## Other desktops

Chinwag has no code for any particular desktop. If yours is not here, the pattern holds: find the
window class (`chinwag-<id>`) with your window manager's tools, and use it in its rules.
If you write up your setup, a pull request to this page is welcome.
