# Home notes card

A Home Assistant dashboard card that shows the notes of your home in groups: what needs attention, messages, what's happening now and what's done.

It shows the notes of the [Home notes integration](https://github.com/timmo001/ha-integration-home-notes), so install that first. Automations, scripts and people send the notes, and everyone at home sees the same ones.

It needs Home Assistant 2027.1.0 or later.

<!-- ha-marketplace:exclude-start -->

## Installation

### Marketplace (Recommended)

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=timmo001&repository=ha-card-home-notes&category=plugin)

1. Open the repository in the Marketplace with the button above, or add `https://github.com/timmo001/ha-card-home-notes` as a custom repository of the type **Dashboard**
2. Select **Install**
3. Reload your browser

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

Press a note to mark it as known or done, remove it or edit it. A removed note goes for everyone.

## Options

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

| Option                          | Does                                                                                                                      | Default    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `preset`                        | Starts from `needs_attention`, `messages`, `happening_now`, `done` or `already_known`. Anything set beside it wins        | None       |
| `title`, `icon`                 | Its title and icon                                                                                                        | None       |
| `show_title`                    | Shows the title above an open group. A closed group always shows it                                                       | `false`    |
| `filter`                        | Which notes: `status`, `type`, `level` and `category`, each a list. With a list of filters, a note has to fit one of them | All notes  |
| `closed`                        | Starts closed                                                                                                             | `false`    |
| `closed_shows`                  | What a closed group shows: the `names` of its notes, or their `count`                                                     | `names`    |
| `limit`                         | How many notes show at first, 1 to 50                                                                                     | `5`        |
| `order`                         | The most `serious`, the `newest` or the `oldest` first                                                                    | `serious`  |
| `empty_text`                    | Shown when this group is empty and another isn't                                                                          | Hidden     |
| `look`, `spacing`, `separators` | The same options as the card's, for this group                                                                            | The card's |
| `look_wins`                     | Puts the group's look before the look of its notes                                                                        | `false`    |

## Development

The tools are pinned with [mise](https://mise.jdx.dev):

```bash
mise install
mise run check
```

`mise run check` lints, checks formatting, runs the tests and builds `dist/home-notes-card.js`. `pnpm start` rebuilds on every change and serves `dist/` on port 4000, and `pnpm publish-to-local` copies a build to a Home Assistant instance over SSH, set in `.env` (see `.env.example`).
