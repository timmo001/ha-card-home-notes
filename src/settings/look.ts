/**
 * Which setting wins for a note: its own, its group's, the card's, then what
 * its type and level ask for.
 *
 * @module
 */
import {
  mdiAlertCircleOutline,
  mdiAlertOutline,
  mdiCheckboxMarkedCircleOutline,
  mdiInformationOutline,
  mdiMessageTextOutline,
  mdiProgressClock,
} from "@mdi/js";
import type { Level, Note } from "../board/note";
import { safeColor, safeIcon } from "./safe";
import {
  DEFAULT_LOOK,
  readNoteLook,
  setOnly,
  type Group,
  type Look,
  type LookConfig,
  type Settings,
} from "./settings";

const LEVEL_ICONS: Record<Level, string> = {
  error: mdiAlertCircleOutline,
  warning: mdiAlertOutline,
  info: mdiInformationOutline,
  success: mdiCheckboxMarkedCircleOutline,
};

/** By name, or drawn by path for the ones the card picks itself. */
export type Icon = { name: string } | { path: string };

/** A look with every `auto` worked out. */
export interface NoteDrawing extends Omit<
  Look,
  "icon" | "color" | "time" | "sender"
> {
  icon: Icon | undefined;
  /** Checked, and safe in a style. */
  color: string;
  time: Exclude<Look["time"], "auto">;
  sender: Exclude<Look["sender"], "auto">;
}

const levelOf = ({ status, level }: Note): Level =>
  status === "done" ? "success" : level;

/** An error or a warning shows how serious it is, whatever its type. */
export const autoIcon = (note: Note) => {
  const level = levelOf(note);

  if (level === "info" && note.type === "message") {
    return mdiMessageTextOutline;
  }

  return level === "info" && note.type === "progress"
    ? mdiProgressClock
    : LEVEL_ICONS[level];
};

const lookOf = (note: Note, group: Group, card: LookConfig): Look => {
  const own = {
    ...readNoteLook(note.look),
    ...readNoteLook({ icon: note.icon, color: note.color }),
  };

  const layers = group.look_wins ? [own, group.look] : [group.look, own];

  return Object.assign({}, DEFAULT_LOOK, setOnly(card), ...layers);
};

const iconOf = (note: Note, icon: string): Icon | undefined => {
  if (icon === "none") {
    return undefined;
  }

  const name = safeIcon(icon);

  return name ? { name } : { path: autoIcon(note) };
};

/** The picture stands where the icon is, so an icon someone chose keeps it. */
const senderOf = (note: Note, { sender, icon }: Look) => {
  if (sender !== "auto") {
    return sender;
  }

  if (note.type !== "message") {
    return "hidden";
  }

  return icon === "auto" ? "picture" : "name";
};

const timeOf = (note: Note, time: Look["time"]) => {
  if (time !== "auto") {
    return time;
  }

  return note.type === "message" ? "clock" : "hidden";
};

export const drawingOf = (
  note: Note,
  group: Group,
  { look: card }: Settings
): NoteDrawing => {
  const look = lookOf(note, group, card);

  return {
    ...look,
    icon: iconOf(note, look.icon),
    color: safeColor(look.color) ?? `var(--${levelOf(note)}-color)`,
    time: timeOf(note, look.time),
    sender: senderOf(note, look),
  };
};
