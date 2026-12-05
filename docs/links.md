---
description: "Make links like tg://, whatsapp:// and mailto: open in the right Chinwag app, and add link types for apps of your own."
---

# Links and schemes

Chinwag can open links in the right app: a `tg://` link from a web page, a Discord invite
from a terminal, a post in X, or a link you click inside another Chinwag app.

<Shot name="links-page" alt="The Links page" hint="Settings, Links page: Open a link now box, then rows with switches." />

## Two kinds of link

A **web link** starts with `https://`, like `https://discord.gg/abc` or
`https://x.com/someone/status/123`. Every browser can open these.

A **scheme link** starts with a short name instead, like `tg://resolve?domain=durov` or
`whatsapp://send?phone=…`. The name before the colon is the **scheme**. It is a message to
your computer: "open this with the program that handles *this* name". Programs register for
the names they handle. Browsers pass scheme links to whoever registered.

## Schemes that apps already have

These are built in. You do not set anything up.

| App | Schemes | Web links it understands |
| --- | --- | --- |
| WhatsApp | `whatsapp:` | `wa.me`, `api.whatsapp.com`, invite links |
| Telegram | `tg:` | `t.me` addresses |
| Discord | `discord:` | `discord.gg`, `discord.com/channels`, invites |
| Slack | `slack:` | `*.slack.com` links |
| Teams | `msteams:` | `teams.microsoft.com` and meeting links |
| X | `twitter:` | `x.com` and `twitter.com` posts and profiles |
| Zoom | `zoommtg:`, `zoomus:` | `zoom.us/j/…` invite links |
| LinkedIn | none | `linkedin.com` pages and posts |

LinkedIn does not use a scheme, so it opens web links only.

An app that is not on this list can have a scheme too. You can tell Chinwag about it. See
[Your own link types](#your-own-link-types).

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
2. **A scheme**, such as `mailto`. Letters, digits, `+`, `-` and `.`, starting with a letter.
   Web schemes such as `http` and a few system ones are not allowed.
3. **The address to open**, with placeholders for what was in the link.

| Placeholder | Is replaced with |
| --- | --- |
| `{url}` | The whole link, encoded |
| `{path}` | What follows `scheme:` and any `//`, up to `?` |
| `{query}` | The part after `?` |
| `{param:name}` | One value from the query, such as `{param:id}` |

Example. Scheme `mailto`, address `https://mail.google.com/mail/?view=cm&to={path}`:

| A link such as | Opens |
| --- | --- |
| `mailto:ada@example.com` | `https://mail.google.com/mail/?view=cm&to=ada@example.com` |

A live preview under the fields shows what a sample link would open.

**Safety.** The address must be `https://` and written with its own domain, and that domain
must be one of the app's domains. A link therefore cannot send an app somewhere else.

<Shot name="custom-website" alt="Adding a website with a link type" hint="The Add a website form with one link type and the preview line visible." />

### Example: open email links in Gmail

Every email link on a web page or in a document starts with `mailto:`, for example
`mailto:ada@example.com?subject=Hello`. Normally nothing on a Linux desktop opens it. Here is how
to make those links open a new message in Gmail inside Chinwag.

1. Press **Add app**, choose **Any website**, name it `Gmail` and use the address
   `https://mail.google.com`.
2. Open Gmail's options and press **Add a link type**.
3. In the first box type `mailto`. In the second type
   `https://mail.google.com/mail/?view=cm&to={path}&{query}`.
4. Save. Chinwag now handles `mailto:` links.
5. Try it. Run this in a terminal, or paste the link into **Links → Open a link now**:

```sh
xdg-open "mailto:ada@example.com?subject=Hello"
```

A Gmail compose window opens addressed to `ada@example.com` with the subject filled in.

What the boxes mean: the **first box** is the start of the link, before the colon, typed without
`://`. The **second box** is the web address Chinwag opens instead. `{path}` becomes
`ada@example.com`, the part after `mailto:`. `{query}` becomes `subject=Hello`, the part after `?`.

The same steps work for any app that has a link of its own. Find out what its links look like,
type the start in the first box, and write the matching web address in the second.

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
