# Links and schemes

Chinwag can open links in the right app: a `tg://` link from a web page, a Discord invite
from a terminal, a post in X, or a link you click inside another Chinwag app.

<Shot name="links-page" alt="The Links page" hint="Settings, Links page: Open a link now box, then rows with switches." />

## Two kinds of link

A **web link** starts with `https://`, like `https://discord.gg/abc` or
`https://x.com/someone/status/123`. Every browser can open these.

A **scheme link** starts with a short name instead, like `tg://resolve?domain=durov` or
`whatsapp://send?phone=…`. The name before the colon is the **scheme**. It is a message to
your computer: "open this with the program that handles _this_ name". Programs register for
the names they handle. Browsers pass scheme links to whoever registered.

## Schemes that apps already have

These are built in. You do not set anything up.

| App      | Schemes     | Web links it understands                      |
| -------- | ----------- | --------------------------------------------- |
| WhatsApp | `whatsapp:` | `wa.me`, `api.whatsapp.com`, invite links     |
| Telegram | `tg:`       | `t.me` addresses                              |
| Discord  | `discord:`  | `discord.gg`, `discord.com/channels`, invites |
| Slack    | `slack:`    | `*.slack.com` links                           |
| Teams    | `msteams:`  | `teams.microsoft.com` and meeting links       |
| X        | `twitter:`  | `x.com` and `twitter.com` posts and profiles  |
| LinkedIn | none        | `linkedin.com` pages and posts                |

LinkedIn has no scheme on Linux: its `linkedin://` is for phones. That is why it only
opens web links. You can still give any app a scheme of your own, below.

## Making Chinwag the handler

Open **Settings → Links**. Every kind of link your apps open is listed with a switch.

- **On**: Chinwag asked your system to send those links to it.
- **Off**: it is left to whatever else handles them, or nothing.

The installed package only takes a kind of link nobody else has. You can switch any of them
on or off yourself. Web addresses (`https://…`) in your browser stay with the browser;
Chinwag does not replace it.

You can see the same thing in a terminal:

```sh
xdg-mime query default x-scheme-handler/tg   # chinwag-links.desktop
```

## Your own link types

The Links page, an app's options and the **Any website** form all have **Add a link type**.

<Shot name="link-type" alt="The Add a link type dialog" hint="The Add a link type dialog filled in: app, scheme, address, with the preview line." />

You choose three things:

1. **The app** that should open it.
2. **A scheme**, such as `mymail`. Letters, digits, `+`, `-` and `.`, starting with a letter.
   Web schemes such as `http` and a few system ones are not allowed.
3. **The address to open**, with placeholders for what was in the link.

| Placeholder    | Is replaced with                               |
| -------------- | ---------------------------------------------- |
| `{url}`        | The whole link, encoded                        |
| `{path}`       | What follows `scheme:` and any `//`, up to `?` |
| `{query}`      | The part after `?`                             |
| `{param:name}` | One value from the query, such as `{param:id}` |

Example. Scheme `mymail`, address `https://mail.example.com/compose?to={path}`:

| A link such as           | Opens                                                 |
| ------------------------ | ----------------------------------------------------- |
| `mymail:ada@example.com` | `https://mail.example.com/compose?to=ada@example.com` |

A live preview under the fields shows what a sample link would open.

**Safety.** The address must be `https://` and written with its own domain, and that domain
must be one of the app's domains. A link therefore cannot send an app somewhere else.

### Adding a scheme to an app that has none

Open the app's options (or use the Links page) and **Add a link type**. This works for
built-in apps too, such as LinkedIn: give it `linkedin-open` and
`https://www.linkedin.com/{path}`, and `linkedin-open:feed/` opens the feed. Your new scheme is
claimed for you straight away.

### Example: Reddit

Reddit has no desktop app on Linux and no scheme for the web version, so this is a good case
for inventing one. The scheme is yours; nothing else needs to know it.

1. **Add an app** → **Any website**. Name it `Reddit`, address `https://www.reddit.com`.
2. Open its options and **Add a link type**. Scheme `reddit`, address
   `https://www.reddit.com/{path}`.
3. Claim it (it is claimed for you straight away), then test it from a terminal:

```sh
xdg-open "reddit:r/archlinux"
```

Reddit opens on `https://www.reddit.com/r/archlinux`. Type the scheme without `://`.
Reddit's own phone apps use `reddit://`, which is a different thing that desktops do not
handle, which is why a scheme of your own is needed.

The same idea works for any site you use: Linear, Notion, a company wiki. Pick a scheme,
give the address with `{path}` or `{param:name}` where the link's content goes.

### Example: Zoom

Zoom's desktop app opens links like `zoommtg://zoom.us/join?confno=123456789`. To send them to
Zoom's web client instead, add Zoom as a website (`https://zoom.us`) and a link type with scheme
`zoommtg` and address `https://zoom.us/wc/{param:confno}/join`. Zoom's own site decides what
the web client accepts, so check a real invitation before you rely on it. Passcodes
(`pwd=`) are not carried over by this address.

## Opening a link right now

At the top of the Links page, paste any link and press **Open**. Chinwag finds the app and
opens it there. This is how you open an X or LinkedIn post in the app instead of your
browser:

1. Copy the post's address.
2. Settings → Links → paste → **Open**.

The same from a terminal, or a keybinding:

```sh
chinwag 'https://x.com/someone/status/123'
```

## Links inside apps

A web link to a service, clicked inside another Chinwag app, opens in that service's app, if
you have it and its **Open its web links here** switch is on. So a Slack link in WhatsApp
opens Slack.

## More than one account

With two Telegram accounts, which one should open `tg://…`? Chinwag asks, and **Always use
this one** remembers the answer. Change it later on the Links page.

## WhatsApp details

A `wa.me` link clicked in a browser opens there first. The page then hands over to
`whatsapp://`, sometimes after you press its button, and the browser may ask permission to
open the app. Chinwag opens the chat in the window you already have, without reloading it.
