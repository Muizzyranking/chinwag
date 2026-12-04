# How it works

## Processes

One program plays two parts.

- The **hub** (`chinwag`) shows settings, routes links and writes the launcher
  entries. In the tab layout it also holds every app.
- An **app process** (`chinwag --app=<id>`) exists only in the separate layout and
  holds one app. Having its own process gives it its own window class, which is how
  a desktop tells apps apart.

Each part holds a single-instance lock on its own folder, so starting it again
hands the command line to the copy already running. That is how links, `--quit` and
settings changes (`--reload`) travel.

## One rule about data

Both layouts store an app's sign-in in `apps/<id>/profile`. **Only one process may
open a profile at a time**; two at once silently lose data. So the hub stops app
processes before changing layout, removing an app or turning it off, and changing
from tabs restarts the hub so that it lets go of every profile.

Only the hub writes `settings.json`.

## Source

| File                                             | Job                                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `src/shared/`                                    | Logic with no Electron: catalog, settings, link parsing, layout, icons, launcher text. Unit tested. |
| `src/main/index.ts`                              | Decides which part this process plays; applies the display setting                                  |
| `src/main/hub.ts`                                | Settings window, tabs, tray, changes to apps                                                        |
| `src/main/standalone.ts`                         | One app in its own window                                                                           |
| `src/main/page.ts`                               | A loaded site: navigation rules, retries, unread count                                              |
| `src/main/web.ts`                                | Sessions and permissions                                                                            |
| `src/main/links.ts`, `register.ts`, `deliver.ts` | Choosing where a link goes, claiming schemes, handing WhatsApp links over                           |
| `src/ui/`, `assets/ui/`                          | Settings page and tab bar                                                                           |
| `src/main/notify.ts`, `src/preload/web.ts`       | Notifications                                                                                       |
| `src/preload/home.ts`, `bar.ts`                  | Chinwag's own two pages                                                                             |

## Notifications

A script run before the site replaces `window.Notification`. The message goes to the
main process, which checks that it came from the app's own domain and calls
`notify-send` with the app's name and icon. A click travels back to the page, so the
site opens the right chat. If `notify-send` is missing, Chinwag falls back to
Electron's notifications with the app's name in the title.

## Links

`shared/routing.ts` decides, for a link and the list of apps, which apps can open it
and what address each should load. Built-in services convert their links in
`shared/deeplinks.ts`; your own link types are templates (`shared/rules.ts`) whose
domain must belong to the app. When several apps qualify, `links.ts` uses the app the
link was clicked in, then the remembered choice, then asks.

WhatsApp Web opens a chat in place when a `wa.me` link is clicked inside it. Chinwag
adds such a link to the page and clicks it. If the page does not handle the click,
Chinwag loads the address instead. Short links that only WhatsApp can resolve are
followed in a small window until they turn into a chat link. This depends on how
WhatsApp Web behaves today. Other apps simply load the converted address; Telegram
needs a reload when only the `#` part changes.

The system sends links to a separate entry, `chinwag-links.desktop`, whose `MimeType`
lists only the schemes you handed over. `register.ts` sets and reads defaults with
`xdg-mime`, and removes them by editing `mimeapps.list`, since `xdg-mime` cannot.

## Interface and theme

Chinwag's own pages are plain scripts in `src/ui/` compiled to `dist/ui/`, loaded by
the HTML in `assets/ui/` under a strict content security policy, and talk to the main
process only through `preload/ui.ts`. The theme sets Electron's `nativeTheme`, which
websites also see.

## Icons

`main/icons.ts` reads a site's page, web app manifest and usual file names, ranks the
candidates, decodes `.ico` files itself when needed and saves a PNG or SVG. Icons for
the Add dialog are cached as `catalog-<type>` and copied when an app is added.

## The display setting

Chromium picks X11 or Wayland before any application code runs. When a saved choice
is missing from the command line, Chinwag restarts itself once with
`--ozone-platform` added. Launcher entries it writes include the flag already.

## Security

Sites run sandboxed, with no access to Node. Camera, microphone, clipboard and
notifications are granted only to an app's listed domains. Other links open in your
browser, apart from Google and Apple sign-in pages, which stay inside the app and
are granted nothing.
