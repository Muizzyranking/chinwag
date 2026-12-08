---
description: "Install Chinwag on Arch, Fedora or Ubuntu with one curl command, check the download, update, or build it from source."
---

# Install

Chinwag is for x86_64 Linux. Packages exist for Arch, Fedora and Ubuntu.

## From a release

Each command downloads the newest release with `curl` and installs it with your
package manager. No browser needed, so it also works over SSH.

::: code-group

```sh [Arch Linux]
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.pacman
sudo pacman -U ./chinwag-linux-x64.pacman
```

```sh [Fedora]
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.rpm
sudo dnf install ./chinwag-linux-x64.rpm
```

```sh [Ubuntu / Debian]
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.deb
sudo apt install ./chinwag-linux-x64.deb
```

:::

`-L` follows GitHub's redirect and `-O` keeps the file name. The package manager
pulls in the libraries Chinwag needs.

### Check the download

Every release also has a `SHA256SUMS` file. To verify a package before installing it:

```sh
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/SHA256SUMS
sha256sum --ignore-missing -c SHA256SUMS
```

You should see `OK` next to the file you downloaded.

### A specific version

Replace `latest/download` with `download/<tag>`, where `<tag>` is the release tag
(it starts with `v`):

```sh
curl -LO https://github.com/muizzyranking/chinwag/releases/download/<tag>/chinwag-linux-x64.pacman
```

### Any distribution: the AppImage

One file that runs on most distributions without installing anything.

```sh
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.AppImage
chmod +x chinwag-linux-x64.AppImage
./chinwag-linux-x64.AppImage
```

- It needs FUSE 2 to start (`libfuse2` on Ubuntu, `fuse2` on Arch and Fedora). Without it, run
  `./chinwag-linux-x64.AppImage --appimage-extract-and-run`.
- On Ubuntu 24.04 and later, the system restricts the sandbox Chromium needs, so an AppImage may refuse to
  start. Use the `.deb` there.
- It does not add a launcher entry for the main program, but links and your apps' launcher entries still
  work. Keep the file in one place, because those entries point to it.

### Any distribution: the tarball

`chinwag-linux-x64.tar.gz` holds the unpacked app, for distributions without a package.

```sh
curl -LO https://github.com/muizzyranking/chinwag/releases/latest/download/chinwag-linux-x64.tar.gz
tar xzf chinwag-linux-x64.tar.gz
./chinwag-linux-x64/chinwag
```

It does not add a launcher entry or an icon; the packages do.

### Update

Run the same commands again. Your apps and settings live in `~/.config/Chinwag`
and are kept.

### Package repositories

Apt, dnf and AUR packages are planned, so that `apt install chinwag` and updates work. Until then, use the commands above.

## Build it yourself

You need Node 22.12 or newer and two packaging tools.

| Distribution | Tools |
| --- | --- |
| Arch Linux | `sudo pacman -S --needed nodejs npm rpm-tools libarchive libxcrypt-compat` |
| Fedora | `sudo dnf install nodejs npm rpm-build bsdtar libxcrypt-compat` |
| Ubuntu | `sudo apt install rpm libarchive-tools`, plus Node from nodejs.org |

```sh
git clone https://github.com/muizzyranking/chinwag.git
cd chinwag
npm ci
npm run build
npx electron-builder --linux pacman --publish never   # or: rpm, deb
```

The package appears in `release/`. Install it with `sudo pacman -U release/chinwag-linux-x64.pacman` (or the `dnf` / `apt` equivalent).
The first build downloads Electron and the packaging tools, and compressing the
package takes a few minutes.

`npm run dist` builds all three formats at once.

## Run without installing

```sh
npm ci
npm start
```

This adds a launcher entry called **Chinwag (dev)** that points at the folder you
ran it from.

## Update and remove

There is no automatic update. Install a newer package over the old one.

To remove Chinwag, uninstall the `chinwag` package. Sign-ins stay in
`~/.config/Chinwag`; delete that folder to remove them too. Launcher entries for
separate apps are in `~/.local/share/applications/`, named `chinwag-*.desktop`.
Switching to the tab layout before uninstalling removes them for you. Turn off **Start when I log in** first, or delete `~/.config/autostart/chinwag.desktop`.
