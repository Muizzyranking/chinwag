# Apps

Open **Settings → Apps**. In the tab layout, Settings is the gear at the bottom of the tab
bar (or **Ctrl+,**). With separate apps, open the **Chinwag** launcher entry or the tray.

<Shot name="apps-page" alt="The Apps page" hint="Settings, Apps page with 4 or 5 apps, each row with Open, a bin icon and a switch." />

## Adding an app

Press **Add app**. WhatsApp, Telegram, Discord, Slack, Microsoft Teams, LinkedIn and X are
built in.

<Shot name="add-app" alt="The Add an app dialog" hint="The Add an app dialog with all tiles showing real icons." />

Add the same service twice to use a second account. Each copy has its own sign-in.

### Any website

Choose **Any website**. Give it:

| Field                             | Meaning                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                              | What you see in the tab bar, launcher and notifications.                                                                                                            |
| Web address                       | An `https://` address. Typing `mail.example.com` works too.                                                                                                         |
| Other domains it signs in through | Optional. If signing in goes through another domain, such as a company login page, list it here. Pages on domains that are not listed open in your browser instead. |
| Links it opens                    | Optional. See [Links and schemes](/links).                                                                                                                          |

### Icons

Chinwag ships no logos of other companies. When you open the Add dialog it fetches each
service's own icon from its site and keeps it in `~/.config/Chinwag/icons/`. That is the
only time it contacts a service before you add it. If a site has no usable icon, you get a
coloured letter. In an app's options you can **Choose image** to use your own, or **Fetch
again**.

## An app's options

Click an app's row to open its options.

<Shot name="app-options" alt="An app's options" hint="The options dialog of one app: switches, icon buttons, links it opens." />

| Option                           | What it does                                                                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                             | Click the name at the top to rename.                                                                                                                     |
| Turned on                        | Off means not loaded and no tab or launcher entry. The sign-in is kept.                                                                                  |
| In the tab bar / In the launcher | Off hides it from view. It still runs and notifies.                                                                                                      |
| Notifications                    | Whether the app may show notifications.                                                                                                                  |
| Sleep when idle                  | Saves memory. A sleeping app cannot notify you. With tabs, it is unloaded after ten idle minutes. As a separate app, it quits when you close its window. |
| Open its web links here          | Links to this service, clicked in other apps, open in this one.                                                                                          |
| Icon                             | Choose your own image, or fetch the site's again.                                                                                                        |
| Links it opens                   | The link types it handles. Add your own. See [Links](/links).                                                                                            |

## The row buttons

- **Open** starts or shows the app.
- The **switch** turns the app on or off.
- The **bin** removes the app, after asking.

<Shot name="remove-confirm" alt="Confirming removal" hint="The Remove … ? confirmation dialog." />

Removing deletes the app's sign-in and data from this computer, and its launcher entry.
It cannot be undone.

## Reordering

Press **Reorder**. Each row gets a handle. Drag a row up or down, or focus its handle and
use the arrow keys. Press **Done** when finished. The order is the order of the tabs and of
the tray menu.
