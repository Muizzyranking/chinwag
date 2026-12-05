# AI policy

AI tools helped write Chinwag, and contributors may use them too. What matters is that a person
stands behind every change.

## For contributors

- **You are responsible for what you submit**, whoever or whatever wrote it. If you cannot explain a change in
  your own words, do not open the pull request yet.
- **Read all of it.** Do not submit generated code you do not understand.
- **Run it.** `npm run build` and `npm test` must pass, and you must have used the change in the real app. In
  the pull request, say what you tried: distribution, desktop or window manager, Wayland or X11, what you clicked.
  A change that was never run is not ready, however plausible it looks.
- **Add tests** for new logic, and update the docs when behaviour changes.
- **Say so when AI did a large part of the work.** One line in the pull request is enough. It is not
  held against you; it tells the reviewer where to look harder.
- **Keep it small.** Large generated changes that touch many files for no clear reason will be asked to be split or
  will be closed.
- **Do not paste unverified claims.** Do not state facts about other software (a link format, a config option)
  without checking a source. Mark anything you could not check.
- **Issues and replies are written by you.** Bug reports must come from something you actually ran; do not post
  machine-written reports, made-up logs or invented screenshots. Translation or grammar help is fine.
- **Security reports** must be reproduced by you before you send them.

## For AI agents

[`AGENTS.md`](AGENTS.md) holds the instructions. In short: do what the human asked and no more, say what was not
tested, never invent facts, and leave committing and publishing to the maintainer.

## What maintainers may do

Close a pull request or issue that looks unreviewed, untested or generated in bulk, without a long discussion.
