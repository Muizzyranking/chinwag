# Packaging Chinwag

Notes for people who package or release Chinwag. Not part of the user docs.

| File                             | What it is                                                              |
| -------------------------------- | ----------------------------------------------------------------------- |
| [`aur.md`](aur.md)               | Step by step: publish and maintain the `chinwag-bin` package on the AUR |
| [`releasing.md`](releasing.md)   | How a release is cut and which files it contains                        |
| [`aur/PKGBUILD`](aur/PKGBUILD)   | The AUR recipe (installs the prebuilt release tarball)                  |
| [`aur/update.sh`](aur/update.sh) | Bumps the version and checksums for a new release                       |

## What a release contains

Every `v*` tag builds these files and attaches them to the GitHub release. The names do not
contain a version on purpose, so `releases/latest/download/<name>` always works.

| File                       | For                                                |
| -------------------------- | -------------------------------------------------- |
| `chinwag-linux-x64.pacman` | Arch Linux (`pacman -U`)                           |
| `chinwag-linux-x64.rpm`    | Fedora and other RPM distributions (`dnf install`) |
| `chinwag-linux-x64.deb`    | Ubuntu, Debian (`apt install`)                     |
| `chinwag-linux-x64.tar.gz` | Everything else, and the AUR package               |
| `SHA256SUMS`               | Checksums of the files above                       |

Only x86_64 is built.

## Other ways to ship it, later

- **APT or DNF repository.** Lets users run `apt install chinwag` and receive updates. Needs a
  signing key and somewhere to host the repository (GitHub Pages works). Worth doing once
  there are regular releases.
- **AppImage.** One file that runs anywhere. electron-builder supports the target; it is
  not built yet.
- **Flathub.** Reaches the most people, but the sandbox restricts what Chinwag does with
  `xdg-mime` and `~/.config`, so it needs real changes first.
