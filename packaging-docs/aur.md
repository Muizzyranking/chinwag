# Publishing Chinwag on the AUR

The AUR (Arch User Repository) is where Arch users find packages that are not in the official
repositories. People install from it with a helper such as `yay` or `paru`:

```sh
yay -S chinwag-bin
```

The `-bin` suffix is the convention for packages that install a prebuilt release instead of
compiling. Chinwag is an Electron app, so `chinwag-bin` is the right shape: it downloads the
release tarball from GitHub and puts it in place. There is nothing to compile on the user's side.

The recipe is [`aur/PKGBUILD`](aur/PKGBUILD). Everything below needs an Arch system, because
`makepkg` and the AUR tools are Arch tools.

## One-time setup

1. **Make an AUR account** at <https://aur.archlinux.org/register>.
2. **Make an SSH key** just for the AUR and add the public key under _My Account → SSH Public Key_:

   ```sh
   ssh-keygen -t ed25519 -f ~/.ssh/aur -C "aur"
   cat ~/.ssh/aur.pub
   ```

3. **Tell SSH to use it** for the AUR, in `~/.ssh/config`:

   ```
   Host aur.archlinux.org
     IdentityFile ~/.ssh/aur
     User aur
   ```

4. **Install the tools:**

   ```sh
   sudo pacman -S --needed base-devel git namcap pacman-contrib
   ```

## First publication

1. Make sure a GitHub release exists with `chinwag-linux-x64.tar.gz` attached (see
   [`releasing.md`](releasing.md)). The PKGBUILD downloads it.
2. Clone the (still empty) AUR repository. The AUR creates the package when you first push:

   ```sh
   git clone ssh://aur@aur.archlinux.org/chinwag-bin.git
   cd chinwag-bin
   ```

   Git warns that you cloned an empty repository. That is expected.
3. Copy the recipe in and set your name in the `# Maintainer:` line:

   ```sh
   cp /path/to/chinwag/packaging-docs/aur/PKGBUILD .
   ```

4. Fill in the checksums. The PKGBUILD ships with `SKIP`, which is not acceptable for a
   published package. This downloads both sources and writes their SHA-256 sums:

   ```sh
   updpkgsums
   ```

5. Build it and look for mistakes:

   ```sh
   makepkg -f
   namcap PKGBUILD
   namcap chinwag-bin-*.pkg.tar.zst
   ```

   Warnings about the bundled Electron libraries are normal for `-bin` packages. Errors are not.
6. Install what you built and try it:

   ```sh
   sudo pacman -U chinwag-bin-*.pkg.tar.zst
   chinwag
   ```

   Check the launcher entry appears, the icon shows, and a link such as
   `xdg-open "tg://resolve?domain=durov"` behaves as expected.
7. Write `.SRCINFO`, which is what the AUR website reads. It must be regenerated on every change:

   ```sh
   makepkg --printsrcinfo > .SRCINFO
   ```

8. Commit and push. The branch must be called `master`:

   ```sh
   git add PKGBUILD .SRCINFO
   git commit -m "Initial import: chinwag-bin 1.0.0"
   git push origin master
   ```

   Do not commit the downloaded tarballs or the built package. The `.gitignore` in `aur/` lists
   them; copy it over too if you like.

The package now appears at `https://aur.archlinux.org/packages/chinwag-bin`.

## Updating for a new release

After a new GitHub release exists, in your `chinwag-bin` clone:

```sh
cp /path/to/chinwag/packaging-docs/aur/update.sh .
./update.sh 1.0.1
makepkg -f && namcap PKGBUILD
git add PKGBUILD .SRCINFO
git commit -m "Update to 1.0.1"
git push
```

`update.sh` sets `pkgver`, resets `pkgrel` to 1, refreshes the checksums and rewrites `.SRCINFO`.

When you change only the recipe and not the version (a missing dependency, say), raise `pkgrel`
by one instead (`pkgrel=2`), then regenerate `.SRCINFO` and push.

## Things to know

- **Name.** `chinwag-bin` provides and conflicts with `chinwag`. If a source-built `chinwag`
  package is ever added to the AUR, users can pick either.
- **Dependencies.** They match the `pacman` list in `electron-builder.yml`. If you add a
  runtime dependency there, add it to the PKGBUILD as well.
- **No `.INSTALL` script.** The AUR package makes the `/usr/bin/chinwag` link itself, so it
  does not need the post-install step the release `.pacman` file carries.
- **Install path.** The release `.pacman` installs to `/opt/Chinwag`, the AUR package to
  `/opt/chinwag`. Installing both at once is unsupported; the AUR package replaces `chinwag`
  by name.
- **Orphaning.** If you stop maintaining it, use _Disown_ on the AUR page so someone else can adopt it.
- **Rules.** The AUR has submission guidelines worth a read once:
  <https://wiki.archlinux.org/title/AUR_submission_guidelines>.

## Not tested

The PKGBUILD was checked for shell syntax only. It has not been run through `makepkg`, and nothing
has been pushed to the AUR. Do steps 5 and 6 above before the first push.
