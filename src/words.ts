/**
 * Every word the card, its form and its editor show, so they can be translated in one
 * place.
 *
 * @module
 */
import type { NoteAction } from "./board/rights";
import type { Span } from "./card/times";

const ACTIONS: Record<NoteAction, string> = {
  known: "Known",
  open: "Open again",
  done: "Done",
  remove: "Remove",
  edit: "Edit",
};

/** "1 hr 5 min" */
const spanOf = ({ days, hours, minutes }: Span) =>
  [
    days ? `${days} ${days === 1 ? "day" : "days"}` : "",
    hours ? `${hours} hr` : "",
    minutes ? `${minutes} min` : "",
  ]
    .filter(Boolean)
    .join(" ");

/** "errors, warnings, and information" */
const LIST = new Intl.ListFormat("en");

/** Keeps the parts in order where the rest is written from right to left. */
const leftToRight = (text: string) => `\u2066${text}\u2069`;

/** A name keeps its own direction, and doesn't turn the words around it. */
const isolated = (name: string) => `\u2068${name}\u2069`;

export const WORDS = {
  actions: ACTIONS,
  notes: "Notes",
  writeNote: "Write a note",
  showMore: "Show more",
  showLess: "Show less",
  showOthers: (count: number) => `Show ${count} more`,
  openLink: "Open",
  /** Starts as what's seen, for who says it to press it. */
  openNamed: (name: string) => `Open: ${name}`,
  from: (source: string) => `From ${source}`,
  progress: "Progress",
  finishes: (when: string, today: boolean, left?: Span) =>
    `Finishes ${today ? "at " : ""}${when}${left ? ` (${spanOf(left)})` : ""}`,
  left: (left: Span) => `${spanOf(left)} left`,
  ago: (since: Span | undefined) =>
    since ? `${spanOf(since)} ago` : "Just now",
  wasDue: (when: string, today: boolean) =>
    `Was due ${today ? "at " : ""}${when}`,
  doneAt: (when: string, today: boolean) => `Done ${today ? "at " : ""}${when}`,
  announce: (level: string, name: string) =>
    `${level === "error" ? "Error" : "Warning"}: ${name}`,
  remove: {
    title: "Remove this note?",
    text: (name: string) =>
      leftToRight(`“${isolated(name)}” goes for everyone, not only for you.`),
    confirm: "Remove",
    cancel: "Cancel",
  },
  states: {
    missing:
      "This card shows the notes of the Home notes integration, and that isn't installed yet.",
    missingLink: "Open in Marketplace",
    not_set_up: "The Home notes integration is installed, but not set up yet.",
    notSetUpLink: "Set up",
    askAdmin: "Ask an administrator of your home to add it.",
    stopped: "The Home notes integration isn't running.",
    stoppedLink: "Open integration",
    lost: "Connection lost. These notes may be out of date.",
  },
  form: {
    write: "Write a note",
    edit: "Edit note",
    send: "Send",
    save: "Save",
    gone: "This note was removed.",
    sendAgain: "Send as a new note",
    cancel: "Cancel",
    failed: "The note couldn't be saved.",
    look: "Look",
    type: "Type",
    level: "Level",
    title: "Title",
    message: "Text",
    until: "Until",
    expires: "Ends",
    progress: "How far along",
    ends: "Finishes",
    category: "Category",
    link: "Link",
    icon: "Icon",
    color: "Color",
    types: { alert: "Alert", progress: "Progress", message: "Message" },
    levels: {
      error: "Error",
      warning: "Warning",
      info: "Information",
      success: "Success",
    },
    untils: {
      hour: "1 hour",
      tonight: "Tonight",
      tomorrow: "Tomorrow",
      none: "Until removed",
    },
    helpers: {
      category: "Dashboards can show notes of one category in their own group.",
      becomes: (name: string) =>
        name
          ? `It's saved as ${name}.`
          : "It needs a letter from a to z or a number, so the note gets no category.",
      link: "A path in Home Assistant, like /lovelace/home, or a web address.",
      progress: (done: number, max: number) => leftToRight(`${done} of ${max}`),
    },
    errors: {
      empty: "Write a title or a text.",
      tooLong: (most: number, now: number) =>
        `Use up to ${most} characters. There are ${now} now.`,
      link: "Use a path that starts with /, or an address that starts with http:// or https://.",
      past: "Pick a time that's still to come.",
    },
  },
  editor: {
    groups: "Groups",
    groupsHint: "A note goes in the first group it fits.",
    add: "Add group",
    edit: (name: string) => `Edit ${name}`,
    remove: (name: string) => `Remove ${name}`,
    removed: (name: string) => `${name} removed`,
    move: (name: string) => `Move ${name}`,
    moveHint: "Drag, or press the up and down arrow keys",
    moved: (name: string, place: number, count: number) =>
      `${name} is now ${place} of ${count}`,
    moveUp: "Move up",
    moveDown: "Move down",
    copy: "Copy group",
    copied: (name: string) => `This is the copy of ${name}`,
    back: "Back to the card",
    group: "Group",
    groupAt: (place: number) => `Group ${place}`,
    noGroups: "Without a group, the card shows no notes.",
    allFit: "Every note on the board fits a group.",
    noneFit: (count: number) =>
      count === 1
        ? "1 note on the board fits no group, so this card doesn't show it."
        : `${count} notes on the board fit no group, so this card doesn't show them.`,
    sameAsCard: "Same as the card",
    sameAsPreset: "Same as the preset",
    likeCard: "What you don't change here is the same as the card.",
    forCard: "For the whole card. A group can have its own.",
    changed: (names: string[]) => `Changed: ${LIST.format(names)}`,
    spaces: (between: number, lines: boolean) =>
      `${between} px between notes · lines ${lines ? "on" : "off"}`,
    themeSpaces: "Use the theme's spaces",
    look: "Look",
    spacing: "Spacing and separators",
    space: "Space",
    lines: "Lines",
    whichNotes: "Which notes",
    whichHint: "Where you pick nothing, any note fits.",
    howItShows: "How it shows",
    manyFilters:
      "This group has more than one filter. They can only be changed in YAML, in the code editor.",
    noFilters:
      "This group has an empty list of filters, so no note fits. That can only be changed in YAML, in the code editor.",
    startsClosed: (shows: "names" | "count") =>
      `starts closed · shows ${shows === "names" ? "names" : "how many"}`,
    anyNote: "any note",
    noNote: "no note",
    statuses: { open: "open", known: "known", done: "done" },
    onlyStatus: (statuses: string) => `${statuses} notes`,
    or: ", or ",
    types: { alert: "alerts", progress: "progress", message: "messages" },
    levels: {
      error: "errors",
      warning: "warnings",
      info: "information",
      success: "success",
    },
    list: (names: string[]) => LIST.format(names),
    card: {
      title: "Title",
      write_note: "Write a note button",
      when_empty: "When there's nothing to say",
      empty_text: "Text",
      empty_icon: "Icon",
      card_opacity: "Card opacity",
      opacityHint: "Opacity of the card background and border",
    },
    fields: {
      preset: "Preset",
      presetHint: "Fills in the rest. What you change here stays.",
      title: "Title",
      icon: "Icon",
      firstIconHint: "If you pick none, it has the icon of its first note.",
      show_title: "Show the title",
      showTitleHint: "A closed group always shows it.",
      status: "Status",
      type: "Type",
      level: "Level",
      category: "Category",
      closed: "Start closed",
      closed_shows: "When closed, show",
      limit: "How many show",
      order: "Order",
      empty_text: "Text when it's empty",
      emptyTextHint: "Without a text, the group hides when it's empty.",
      look_wins: "Goes before a note's own look",
    },
    looks: {
      icon: "Icon",
      color: "Color",
      box: "Box",
      title: "Title",
      text_lines: "Text",
      time: "Time",
      sender: "Sender",
      progress: "Progress",
      percentage: "Percentage",
      finish_time: "Finish time",
      time_left: "Time left",
      link: "Link",
      buttons: "Buttons",
      show_buttons: "Show the buttons",
    },
    ownIcon: "Which icon",
    spacings: {
      between_notes: "Between notes",
      between_groups: "Between groups",
      inside_note: "Inside a note",
      inside_card: "Inside the card",
    },
    insideCardHint: "Not used while the card opacity is 0.",
    separators: {
      between_notes: "Line between notes",
      between_groups: "Line between groups",
      thickness: "Thickness",
      color: "Color",
      length: "Length",
      style: "Style",
    },
    divider: "Theme: divider",
    lineCount: (count: number | "all") => {
      if (count === "all") {
        return "All of it";
      }

      if (count === 0) {
        return "Hidden";
      }

      return count === 1 ? "1 line" : `Up to ${count} lines`;
    },
    choices: {
      preset: {
        none: "None",
        needs_attention: "Needs attention",
        messages: "Messages",
        happening_now: "Happening now",
        done: "Done",
        already_known: "Already known",
      },
      icon: { auto: "Automatic", none: "None", own: "One icon for all" },
      status: { open: "Open", known: "Known", done: "Done" },
      when_empty: { text: "Show a text", hide: "Hide the card" },
      box: { filled: "Filled", outlined: "Outlined", plain: "None" },
      time: {
        auto: "Automatic",
        hidden: "Hidden",
        relative: "How long ago",
        clock: "Clock time",
      },
      sender: {
        auto: "Automatic",
        hidden: "Hidden",
        name: "Name",
        picture: "Picture and name",
      },
      progress: { bar: "Bar", blocks: "Blocks" },
      link: { link: "Link", button: "Button", hidden: "Hidden" },
      buttons: {
        known: "Known",
        done: "Done",
        remove: "Remove",
        edit: "Edit",
      },
      show_buttons: { pressed: "When a note is pressed", always: "Always" },
      length: { full: "Full", inset: "Inset", short: "Short" },
      style: { solid: "Solid", dashed: "Dashed", dotted: "Dotted" },
      closed_shows: { names: "Names", count: "How many" },
      order: {
        serious: "Most serious first",
        newest: "Newest first",
        oldest: "Oldest first",
      },
    },
  },
};
