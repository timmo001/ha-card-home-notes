# Home notes card

A Home Assistant dashboard card that shows the notes of your home in groups: what needs attention, messages, what's happening now and what's done.

It shows the notes of the [Home notes integration](https://github.com/timmo001/ha-integration-home-notes), so install that first. Automations, scripts and people send the notes, and everyone at home sees the same ones.

| Light                                                                                                                                                                                                        | Dark                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| ![The card in light: a freezer that's getting warm, an open front door, two messages, the washing machine's progress, a finished dishwasher and a robot vacuum everyone knows about](images/board-light.png) | ![The same card in dark](images/board-dark.png) |

On a phone:

| Light                                                   | Dark                                                  |
| ------------------------------------------------------- | ----------------------------------------------------- |
| ![The card on a phone in light](images/phone-light.png) | ![The card on a phone in dark](images/phone-dark.png) |

It needs Home Assistant 2027.1 or newer.

<!-- ha-marketplace:exclude-start -->

## Installation

### Marketplace (Recommended)

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=timmo001&repository=ha-card-home-notes&category=plugin)

1. Install the [integration](https://github.com/timmo001/ha-integration-home-notes#installation) and set it up
2. Open the repository in the Marketplace with the button above, or add `https://github.com/timmo001/ha-card-home-notes` as a custom repository of the type **Dashboard**
3. Select **Install**
4. Reload your browser

The Marketplace adds the dashboard resource for you.

### Manual

1. Download `home-notes-card.js` from the [latest release](https://github.com/timmo001/ha-card-home-notes/releases/latest)
2. Put it in the `www` folder of your configuration
3. Add `/local/home-notes-card.js` as a dashboard resource of the type **JavaScript module**

<!-- ha-marketplace:exclude-end -->

## Add a card

Edit a dashboard, select **Add card** and pick **Home notes** under the community cards. It works without any settings:

```yaml
type: custom:home-notes-card
```

Everything can be set in the card's editor, without YAML: the groups and what goes in them, how notes look, and the space and lines between them. Only a group with more than one filter, such as **Happening now**, has its filters changed in the code editor.

| Light                                                                                         | Dark                                                 |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| ![The card's editor in light, with the list of groups and a preview](images/editor-light.png) | ![The card's editor in dark](images/editor-dark.png) |

It works on a phone too. This is one group:

| Light                                                                        | Dark                                                                       |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![The settings of a group on a phone in light](images/group-phone-light.png) | ![The settings of a group on a phone in dark](images/group-phone-dark.png) |

## Use it

Press a note to see what you can do with it:

| Light                                                                                     | Dark                                              |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------- |
| ![A pressed note with the buttons Known, Done, Remove and Edit](images/pressed-light.png) | ![The same note in dark](images/pressed-dark.png) |

- **Known** moves it to the closed group at the bottom. Use it for something you've seen and can't do anything about for now.
- **Done** turns it green. It goes by itself after 12 hours, or as long as the integration's options say.
- **Remove** takes it away for everyone at home, right away.
- **Edit** changes its text and the rest.

**Write a note** leaves a message for everyone, with your name and picture. Switch the button off with `write_note` if only automations send notes.

To send notes from automations, scripts and speakers, see the [integration](https://github.com/timmo001/ha-integration-home-notes#send-a-note).

## Options

These are the same settings in YAML. The card only saves what differs from the defaults.

| Option         | Does                                                                        | Default          |
| -------------- | --------------------------------------------------------------------------- | ---------------- |
| `title`        | A title at the top of the card                                              | None             |
| `write_note`   | Shows the **Write a note** button                                           | `true`           |
| `when_empty`   | `text` shows a text when there's nothing to show, `hide` hides the card     | `text`           |
| `empty_text`   | That text                                                                   | `All quiet`      |
| `empty_icon`   | Its icon                                                                    | `mdi:check`      |
| `card_opacity` | 0 to 100. At 0 the notes line up with the heading above them                | `100`            |
| `look`         | How the notes look, see [Look](#look)                                       |                  |
| `spacing`      | The space between and inside things, see [Spacing](#spacing-and-separators) |                  |
| `separators`   | The lines between things, see [Separators](#spacing-and-separators)         |                  |
| `groups`       | The groups, from top to bottom, see [Groups](#groups)                       | The five presets |

### Look

The nearest setting wins: the note's own, then its group's, then the card's.

| Option         | Choices                                                     | Default                  |
| -------------- | ----------------------------------------------------------- | ------------------------ |
| `icon`         | `auto`, `none` or an icon                                   | `auto`                   |
| `color`        | `auto`, a theme color like `red`, or a color like `#ff8800` | `auto`                   |
| `box`          | `filled`, `outlined`, `plain`                               | `filled`                 |
| `title`        | `true`, `false`                                             | `true`                   |
| `text_lines`   | 0 to 10 lines before **Show more**, or `all`                | `4`                      |
| `time`         | `auto`, `hidden`, `relative`, `clock`                       | `auto`: only on messages |
| `sender`       | `auto`, `hidden`, `name`, `picture`                         | `auto`: only on messages |
| `progress`     | `bar`, `blocks`                                             | `bar`                    |
| `percentage`   | `true`, `false`                                             | `true`                   |
| `finish_time`  | `true`, `false`                                             | `true`                   |
| `time_left`    | `true`, `false`                                             | `true`                   |
| `link`         | `link`, `button`, `hidden`                                  | `link`                   |
| `buttons`      | A list of `known`, `done`, `remove` and `edit`              | All four                 |
| `show_buttons` | `pressed`, once a note is pressed, or `always`              | `pressed`                |

### Spacing and separators

Spaces are in pixels. Without a number they follow your theme.

```yaml
type: custom:home-notes-card
spacing:
  between_notes: 12 # 0 to 32
  between_groups: 12 # 0 to 48
  inside_note: 8 # 0 to 24
  inside_card: 16 # 0 to 32
separators:
  between_notes: true
  between_groups: true
  thickness: 1 # 1 to 8
  color: divider # or a theme color, or a color like #ff8800
  length: full # full, inset, short
  style: solid # solid, dashed, dotted
```

### Groups

A note goes in the first group it fits. One that fits no group isn't shown.

```yaml
type: custom:home-notes-card
groups:
  - preset: needs_attention
  - title: Bins
    icon: mdi:trash-can
    show_title: true
    filter:
      category: [bins]
    empty_text: No bins this week
  - preset: messages
  - preset: already_known
```

| Option                          | Does                                                                                                                      | Default      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `preset`                        | Starts from `needs_attention`, `messages`, `happening_now`, `done` or `already_known`. Anything set beside it wins        | None         |
| `title`, `icon`                 | Its title and icon. The icon shows beside the title. Without one, `already_known` has the icon of its first note          | The preset's |
| `show_title`                    | Shows the title above an open group. A closed group always shows it                                                       | `false`      |
| `filter`                        | Which notes: `status`, `type`, `level` and `category`, each a list. With a list of filters, a note has to fit one of them | All notes    |
| `closed`                        | Starts closed                                                                                                             | `false`      |
| `closed_shows`                  | What a closed group shows: the `names` of its notes, or their `count`                                                     | `names`      |
| `limit`                         | How many notes show at first, 1 to 50                                                                                     | `5`          |
| `order`                         | The most `serious`, the `newest` or the `oldest` first                                                                    | `serious`    |
| `empty_text`                    | Shown when this group is empty and another isn't                                                                          | Hidden       |
| `look`, `spacing`, `separators` | The same options as the card's, for this group                                                                            | The card's   |
| `look_wins`                     | Puts the group's look before the look of its notes                                                                        | `false`      |

## Known limitations

- The card, its form and its editor are in English only. Notes can be in any language.
- There's one board for the home, so a note can't be hidden for one person. Use `filter` to show other notes on another card.
- Notes are plain text: no bold, no pictures and no buttons that run an action.
- Progress doesn't finish by itself. Once its time has passed, the card says when it was due until the sender marks it as done.

## Troubleshooting

### "Custom element doesn't exist: home-notes-card"

Your browser hasn't loaded the card yet. Reload the page. In the app on a phone, close the app and open it again. If you installed it by hand, check that the dashboard resource is there and is a **JavaScript module**.

### The card doesn't show any notes

The card says so when the [integration](https://github.com/timmo001/ha-integration-home-notes) isn't installed, set up or running. If only some notes are missing, they don't fit any of the card's groups: the editor says so under the list of groups.

### A note doesn't have all four buttons

The integration can protect other people's notes. Then only administrators and the person who sent a note can change or remove it. A note that's already known or done offers to open it again instead.

### A note comes back after I removed it

Its automation sent it again. Mark it as known instead.

For anything else, [open an issue](https://github.com/timmo001/ha-card-home-notes/issues).

## Removal

1. Remove the card from your dashboards
2. Remove Home notes in the Marketplace. If you installed it by hand, delete the dashboard resource and `www/home-notes-card.js`
3. Reload your browser

Your notes stay in the integration. To delete those too, [remove it](https://github.com/timmo001/ha-integration-home-notes#removal).

## Development

The tools are pinned with [mise](https://mise.jdx.dev):

```bash
mise install
mise run check
```

`mise run check` lints, checks formatting, runs the tests and builds `dist/home-notes-card.js`. `pnpm start` rebuilds on every change and serves `dist/` on port 4000, and `pnpm publish-to-local` copies a build to a Home Assistant instance over SSH, set in `.env` (see `.env.example`).
