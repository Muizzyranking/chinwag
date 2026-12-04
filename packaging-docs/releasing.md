# Cutting a release

1. Pick the version. Update `version` in `package.json` and run `npm install --package-lock-only`
   so `package-lock.json` matches.
2. Run `npm test` and `npm run build`.
3. Commit, then tag with a leading `v`, and push the tag:

   ```sh
   git tag v1.0.1
   git push origin main v1.0.1
   ```

4. The **CI** workflow checks that the tag matches `package.json`, builds the packages, installs
   each on Ubuntu, Fedora and Arch as a smoke test, then creates the GitHub release with all
   files and `SHA256SUMS`. If the tag and version disagree it stops early.
5. When the release is up, update the AUR package: see [`aur.md`](aur.md#updating-for-a-new-release).

If a release is broken, fix forward with a new tag. Avoid moving a tag, because AUR users
already have checksums for the old files.
