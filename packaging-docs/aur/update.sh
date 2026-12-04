#!/usr/bin/env bash
# Bump the AUR package to a new Chinwag release.
# Usage: ./update.sh 1.0.1
# Run on Arch (needs pacman-contrib for updpkgsums, and makepkg).
set -euo pipefail
cd "$(dirname "$0")"

ver="${1:?usage: ./update.sh <version>   e.g. ./update.sh 1.0.1}"
ver="${ver#v}"

sed -i "s/^pkgver=.*/pkgver=$ver/; s/^pkgrel=.*/pkgrel=1/" PKGBUILD
updpkgsums                       # downloads both sources and writes sha256sums
makepkg --printsrcinfo > .SRCINFO

echo
echo "PKGBUILD and .SRCINFO updated for $ver. Test it, then publish:"
echo "  makepkg -f && namcap PKGBUILD *.pkg.tar.zst"
echo "  git add PKGBUILD .SRCINFO && git commit -m 'Update to $ver' && git push"
