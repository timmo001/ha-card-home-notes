# Home notes card

A Home Assistant dashboard card, `custom:home-notes-card`, in Lit and TypeScript, built into one module, `dist/home-notes-card.js`. It shows the notes of the Home notes integration, in `timmo001/ha-integration-home-notes`, which keeps them and checks every change.

## Layout

- `src/home-notes-card.ts`: the entry point
- `src/settings/settings.ts`: every setting with its choices, limits, default and presets, and how a config is checked. The card and its editor read them only here
- `src/settings/groups.ts`: which group a note goes in, and where in it
- `src/settings/look.ts`: which setting wins for a note, and what `auto` comes to
- `src/settings/safe.ts`: checks links, colors and icons. Nothing of a note gets into a style, a link or an icon without it
- `src/board/note.ts`: a note and the board's events, as the integration sends them
- `src/board/board.ts`: the subscription, shared by every card on the page. It subscribes again by itself, and knows which notes were announced
- `src/board/rights.ts`: which buttons a person gets
- `src/card/card.ts`: the card, with what a person opened and what they asked to change
- `src/card/note.ts`: one note
- `src/card/times.ts`: times in the person's language, clock and time zone
- `src/card/samples.ts`: the made-up notes of the card picker and the card editor
- `src/form/`: the form to write or edit a note. `fields.ts` decides what's sent
- `src/editor/editor.ts`: the card's editor, with the list of groups. `group.ts` is the page of one group, `sections.ts` the two folded sections a card and a group both have, and `setting.ts` one setting in Home Assistant's own form
- `src/editor/config.ts`: what an edit does to a config
- `src/ha/load.ts`: loads Home Assistant's form parts
- `src/ha/types.ts`: the parts of the frontend's `hass` the card uses
- `src/ha/person.ts`: a person's picture. The only file that uses `@home-assistant/frontend-sdk`
- `src/words.ts`: every word the card shows

## Rules

- What a note is, what the board sends and what the settings are called is agreed with the integration. Change both repositories together, or neither.
- A note's text comes from anyone. It goes on the page as text, never as HTML or Markdown.
- Settings are only read through `readSettings`, and the card works without any.
- Spaces come from the theme's variables until a person sets a number.
- Nothing moves while someone reads it: progress and alerts are placed by when they came, not by when they changed.
- Only new errors and warnings are announced, and only once.
- The card picker and the card editor show made-up notes, and never send anything.
- The editor sends nothing until a person changes something. It saves only what differs from the defaults, or from a group's preset, and keeps what it doesn't know.
- Never try a change on a real home: use a throwaway Home Assistant.
- Tests cover what could break unnoticed: which group a note goes in, which setting wins, what has to be refused, the subscription, what the form sends, and what the editor saves.

## Checks

`mise run check` runs lint, the format check, the tests and the build.

`hk.pkl` is the pre-push hook: the shared Markdown, YAML, Actions and shell lints, plus Oxlint. Install it once with `hk install`.

## Rollout

- CI runs Lint, Build, Test and Marketplace Validate from the shared workflows in `timmo001/workflows`, pinned to a tag. Renovate's config is read by Upkeep, which opens and lands dependency updates.
- A release is a published GitHub release. Bump `version` in `package.json` first. The Release workflow builds `home-notes-card.js` and attaches it. That name has to stay the same as `filename` in `hacs.json`. Don't hand-edit `dist/`.
- There's no `demo.yaml` yet: timmo.dev shows one from each release, and its demo page doesn't answer `home_notes/subscribe`, so the card would only ever load. The file from before is in the history. Put it back once the page answers.
- The notes in pictures and demos are made up: never use a real home's.
- The README's install steps are what Marketplace users follow, so keep them accurate when install changes.
