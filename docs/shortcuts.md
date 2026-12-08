---
description: "Keyboard shortcuts for switching tabs and apps in Chinwag."
---

# Shortcuts

| Keys | Action | Tabs | Separate apps |
| --- | --- | :-: | :-: |
| Ctrl+1 … Ctrl+9 | Pick a tab | ✓ | |
| Ctrl+Tab, Ctrl+Shift+Tab | Next or previous tab | ✓ | |
| Ctrl+Shift+B | Show or hide the tab bar | ✓ | |
| Ctrl+, | Settings | ✓ | |
| Ctrl+R | Reload | ✓ | ✓ |
| Ctrl+Shift+I | Developer tools for the active app | ✓ | ✓ |
| Ctrl+ +, Ctrl+ -, Ctrl+0 | Zoom | ✓ | ✓ |
| Ctrl+W | Close the window | ✓ | ✓ |
| Ctrl+Q | Quit | ✓ | ✓ |

With tabs, Chinwag takes these keys before the site sees them. As separate apps, the tab
shortcuts and Ctrl+, are left to the site, which often uses them itself. Reach Settings from
the **Chinwag** launcher entry or the tray.

## Command line

```sh
chinwag                          # open Chinwag
chinwag --hidden                 # start quietly, for login
chinwag --settings               # open Settings
chinwag --app=whatsapp           # open one app (separate layout)
chinwag 'tg://resolve?domain=x'  # open a link
chinwag --quit                   # quit Chinwag and every separate app
chinwag --report                 # print a launch report
chinwag --devtools               # open developer tools on launch
chinwag --ozone-platform=x11     # choose X11 once (remembered if none was chosen)
```

Developer tools show the page's console and network requests. They are meant for finding
out why a page will not load, not for everyday use.
