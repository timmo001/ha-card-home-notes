/**
 * What the signed-in person may do with a note. It only decides which buttons
 * show: the integration checks again on every call.
 *
 * @module
 */
import type { User } from "../ha/types";
import type { NoteButton } from "../settings/settings";
import type { Note } from "./note";

export type NoteAction = NoteButton | "open";

export const mayChange = (
  note: Note,
  restricted: boolean,
  user: User | undefined
) =>
  !restricted ||
  user?.is_admin === true ||
  (user !== undefined && note.sender?.user_id === user.id);

/** Without what would change nothing. A known or done note can open again. */
export const actionsFor = (
  { status }: Note,
  buttons: readonly NoteButton[]
): NoteAction[] => {
  const actions: [NoteAction, boolean][] = [
    ["known", status === "open" && buttons.includes("known")],
    ["open", status !== "open" && buttons.includes(status)],
    ["done", status !== "done" && buttons.includes("done")],
    ["remove", buttons.includes("remove")],
    ["edit", buttons.includes("edit")],
  ];

  return actions.flatMap(([action, offered]) => (offered ? [action] : []));
};
