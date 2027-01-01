/**
 * A note and the events of the board, as the integration sends them.
 *
 * @module
 */
import type { NoteLook } from "../settings/settings";

export type NoteType = "alert" | "progress" | "message";

export type Level = "error" | "warning" | "info" | "success";

export type Status = "open" | "known" | "done";

/** From the most to the least serious. */
export const LEVELS: readonly Level[] = ["error", "warning", "info", "success"];
export const TYPES: readonly NoteType[] = ["alert", "progress", "message"];
export const STATUSES: readonly Status[] = ["open", "known", "done"];

export interface Note {
  note_id: string;
  type: NoteType;
  level: Level;
  status: Status;
  title: string | null;
  message: string | null;
  tag: string | null;
  category: string | null;
  sender: { user_id: string; name: string | null } | null;
  source: string | null;
  created: string;
  updated: string;
  done_at: string | null;
  expires_at: string | null;
  link: string | null;
  link_label: string | null;
  progress: number | null;
  progress_max: number | null;
  ends_at: string | null;
  icon: string | null;
  color: string | null;
  look: NoteLook | null;
}

export type BoardEvent =
  | {
      event: "board";
      ready: boolean;
      /** Whether it's set up. An older integration doesn't say. */
      configured?: boolean;
      restricted: boolean;
      notes: Note[];
    }
  | { event: "changed"; notes: Note[] }
  | { event: "removed"; note_ids: string[] };

/** What a newer integration may send is drawn as what's closest to it. */
export const known = (note: Note): Note => ({
  ...note,
  type: TYPES.includes(note.type) ? note.type : "alert",
  level: LEVELS.includes(note.level) ? note.level : "info",
  status: STATUSES.includes(note.status) ? note.status : "open",
});

/** What a note is called where only its name fits. */
export const nameOf = ({ title, message }: Note) =>
  title || message?.split("\n", 1)[0] || "";

/**
 * When a note is from. Progress and alerts can change every minute, so they're
 * placed by when they came: otherwise they'd move while someone reads them.
 */
export const placedAt = ({ type, created, updated, done_at }: Note) =>
  Date.parse(done_at ?? (type === "message" ? updated : created));

export const percentageOf = ({ progress, progress_max }: Note) =>
  progress === null
    ? undefined
    : Math.round(
        Math.min(1, Math.max(0, progress / (progress_max || 100))) * 100
      );
