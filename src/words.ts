/**
 * Every word the card and its form show, so they can be translated in one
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

export const WORDS = {
  actions: ACTIONS,
  notes: "Notes",
  writeNote: "Write a note",
  showMore: "Show more",
  showLess: "Show less",
  showOthers: (count: number) => `Show ${count} more`,
  openLink: "Open",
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
    text: (name: string) => `“${name}” goes for everyone, not only for you.`,
    confirm: "Remove",
    cancel: "Cancel",
  },
  states: {
    loading: "Loading notes…",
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
      link: "A path in Home Assistant, like /lovelace/home, or a web address.",
    },
    errors: {
      empty: "Write a title or a text.",
      tooLong: "This is too long.",
      link: "Use a path that starts with /, or an address that starts with http:// or https://.",
      past: "Pick a time that's still to come.",
    },
  },
};
