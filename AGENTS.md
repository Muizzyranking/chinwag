# Instructions for AI agents

Chinwag is a human-led project. You are an assistant: the maintainer decides what gets built and
how. Read [`AI_POLICY.md`](AI_POLICY.md) first.

## Rules

1. **Do what was asked, no more.** No unrequested refactors, renames, new dependencies or "improvements".
   If the request is unclear or there are two reasonable approaches, ask before building.
2. **Say what you did not verify.** Do not claim something works unless you ran it. List what was only
   syntax-checked or never tried, and name real-world gaps (real sites, a real desktop, a real distribution).
3. **Never invent facts** about other software (link formats, config syntax, features). Check a source or
   mark the line as unverified.
4. **Run `npm run build` and `npm test`** before saying a change is done. Add a test for new logic.
5. **Do not commit, push, tag or publish.** The maintainer does that.
6. **No other company's logos or trademarks** in the repository. Icons are fetched at runtime on the user's machine.
7. **Docs are for people who know nothing about the project.** Plain words, a real example people can copy,
   no assumed knowledge.
8. Keep changes small and easy to review. Explain the reasoning in a sentence or two.

## What this is

An Electron app (TypeScript, Linux only) that turns web apps (WhatsApp, Telegram, Discord, Slack, Teams,
LinkedIn, X, Zoom, any website) into desktop apps, as separate windows or as tabs in one window. It also
claims link schemes (`tg:`, `whatsapp:`, `mailto:` and user-defined ones) and sends them to the right app.

## Layout

| Path | What is there |
| --- | --- |
| `src/main/` | Electron main process. `hub.ts` is the settings window, tabs and link router; `standalone.ts` is one separate app (`--app=<id>`); `page.ts` is one web page and its offline banner; `links.ts`, `register.ts`, `entries.ts` handle links, scheme claims and launcher files |
| `src/shared/` | Pure logic with no Electron imports, so it is unit-tested: settings and migrations, catalog, link conversion (`deeplinks.ts`), routing, user rules (`rules.ts`) |
| `src/ui/` | Plain browser scripts (no `import`/`export`), compiled to `dist/ui` and loaded by `assets/ui/*.html` |
| `src/preload/` | The only bridge between the UI and the main process |
| `test/` | `node --test` tests, built with `tsconfig.test.json` |
| `docs/` | VitePress documentation site (`npm run docs:build`) |
| `packaging-docs/`, `promotion/` | Notes for packaging and sharing the project |

## Things that are easy to break

- Only the hub process writes `settings.json`. Standalone processes read it and send control messages.
- Settings have a version. Changing the shape needs a migration in `src/shared/settings.ts` and a test.
- A web page can only be loaded from an `https://` address. A custom scheme must be rewritten to one.
- User link rules must be https with a host that belongs to the app (see `rules.ts`).
- `src/ui/*.ts` files share one global scope; avoid top-level name clashes (wrap in a function).
- Release file names are stable on purpose (`chinwag-linux-x64.<ext>`), because the install docs link to `releases/latest/download/…`.

## Commands

```sh
npm ci
npm run build     # compile
npm test          # type-check and run unit tests
npm start         # build and run
npm run docs:dev  # docs site
```
