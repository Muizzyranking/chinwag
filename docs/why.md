---
description: "Why use Chinwag instead of a browser shortcut: separate sign-ins, launcher entries, link handling and notifications."
---

# Why Chinwag

Some chat services have no Linux app, and others keep interrupting you to update.
Chinwag turns their web versions into real desktop apps, each with its own sign-in
and launcher entry, sharing one engine and needing no browser.

## What a browser shortcut does not give you

A browser can pin a site to your launcher, and for one account that may be enough.
It tends to fall short when:

- a link should go to the window you already have, not open another one;
- you use several browser profiles, and the app belongs to one of them;
- you want the app to keep running, and notifying you, with the browser closed;
- notifications should say which app they came from.

## What it costs

Chinwag is built on [Electron](https://www.electronjs.org/), which carries its own
copy of Chromium. Expect roughly 270 MB installed, however many apps you add. That
is paid once: ten apps do not mean ten copies.

Memory is a different matter. Every loaded site uses its own, often hundreds of
megabytes for a large one, much as it would in a browser tab. If that matters to you:

- the tab layout shares more between apps than separate apps do;
- **Sleep when idle** unloads apps you rarely use;
- turning an app off stops it altogether.

## What it is not

Chinwag is not made or endorsed by WhatsApp, Meta, Discord or any other service it
opens. It shows their web apps as they are. If a site changes what it supports,
Chinwag is affected like any browser would be.
