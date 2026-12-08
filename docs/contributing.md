---
description: "How to build, test and contribute to Chinwag, an open source Electron app for Linux."
---

# Contributing

## Set up

Node 22.12 or newer.

```sh
npm ci
npm test            # unit tests
npm start           # build and run
npm run docs:dev    # this site, locally
```

`npm start` uses the same data folder as an installed Chinwag, so quit one before
running the other.

## Add an app to the built-in list

Add an entry to `src/shared/catalog.ts`:

```ts
{ type: 'example', name: 'Example', url: 'https://app.example.com/',
  hosts: ['app.example.com', 'login.example.com'], colour: '#52525b',
  schemes: [], icons: ['https://app.example.com/'] },
```

- `type` is permanent. It is saved in people's settings and used in folder names.
- `hosts` are the domains whose pages stay inside the app and may use the camera,
  microphone and notifications. List as few as the app needs. `*.example.com`
  matches subdomains.
- `schemes` are link schemes the app opens; if any, add their conversion to `src/shared/deeplinks.ts`.
- `icons` are pages or image files to look for the service's own icon, best first.
- `colour` is used for the letter icon if no icon can be found.

Do not add another company's logo to the repository. Chinwag fetches icons from each
site on the user's computer.

Then sign in to the app, send yourself a notification and say in the pull request
what you tried.

## Before a pull request

- `npm test` passes.
- Logic that does not need Electron goes in `src/shared/`, with a test.
- Nothing depends on a particular window manager or desktop.
- Update these pages if behaviour changes.

## Releasing

GitHub Actions tests and builds every push to `main` and every pull request, then
installs each package on Ubuntu, Fedora and Arch. To publish a release, set the
version in `package.json`, commit, and push a matching tag:

```sh
tag="v$(node -p "require('./package.json').version")"
git tag "$tag"
git push origin "$tag"
```

## Publishing these pages

In the repository, open **Settings → Pages** and set **Source** to **GitHub
Actions**. The `Docs` workflow then publishes the site whenever `docs/` changes on
`main`.
