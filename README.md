# Chinwag

Turn web apps like WhatsApp, Discord and Slack into Linux desktop apps, as separate
windows or tabs.

## Why

Some chat services have no Linux app, and others keep interrupting you to update.
Chinwag turns their web versions into real desktop apps, each with its own sign-in
and launcher entry, sharing one engine and needing no browser.

- **Separate apps or tabs.** Switch any time and stay signed in.
- **Links open the right app.** WhatsApp, Telegram, Discord, Slack and more, plus link types you define yourself.
- **Real icons**, fetched from each service on your computer, and a quiet light or dark interface.
- **Your choice of tray and startup**: show a tray or not, keep running when closed or quit, start at login.
- **Notifications with names**, through your own notification daemon.
- WhatsApp, Telegram, Discord, Slack, Teams, LinkedIn and X built in; add any other.
- Works with any desktop or window manager.

The price is size: Chinwag is built on Electron, roughly 270 MB installed.

It is not made or endorsed by any of the services it opens.

## Install

Download and install in one step (the link always points at the newest release):

```sh
# Arch Linux
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.pacman
sudo pacman -U ./chinwag-linux-x64.pacman

# Fedora
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.rpm
sudo dnf install ./chinwag-linux-x64.rpm

# Ubuntu / Debian
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.deb
sudo apt install ./chinwag-linux-x64.deb
```

More options (checksums, a specific version, AUR) are in the [install guide](docs/install.md).

Or [build it yourself](docs/install.md#build-it-yourself).

## Documentation

<https://muizzyranking.github.io/chinwag/>

- [Getting started](docs/getting-started.md)
- [Apps](docs/apps.md), [Links and schemes](docs/links.md), [Settings](docs/settings.md), [Tray and startup](docs/startup.md)
- [Desktop notes](docs/desktop.md): Hyprland rules, lag on Wayland, trays
- [Contributing](docs/contributing.md)
- [How it works](docs/architecture.md)

## Licence

[MIT](LICENSE)
