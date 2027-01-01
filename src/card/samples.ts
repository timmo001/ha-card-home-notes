/**
 * Made-up notes, for the card picker and the card editor: nothing real shows
 * there, and nothing is sent.
 *
 * @module
 */
import type { Note } from "../board/note";

const MINUTE = 60_000;

const sample = (
  id: string,
  now: number,
  minutesAgo: number,
  note: Partial<Note>
): Note => {
  const at = new Date(now - minutesAgo * MINUTE).toISOString();

  return {
    note_id: id,
    type: "alert",
    level: "info",
    status: "open",
    title: null,
    message: null,
    tag: null,
    category: null,
    sender: null,
    source: null,
    created: at,
    updated: at,
    done_at: null,
    expires_at: null,
    link: null,
    link_label: null,
    progress: null,
    progress_max: null,
    ends_at: null,
    icon: null,
    color: null,
    look: null,
    ...note,
  };
};

export const sampleNotes = (now: number): Note[] => [
  sample("sample-door", now, 26, {
    level: "warning",
    title: "Front door is open",
    message: "For 26 minutes.",
  }),
  sample("sample-dinner", now, 23, {
    type: "message",
    title: "Dinner's at seven",
    message: "Can someone lay the table?",
    sender: { user_id: "sample", name: "Sam" },
  }),
  sample("sample-washing", now, 40, {
    type: "progress",
    title: "Washing machine",
    message: "Spinning",
    icon: "mdi:washing-machine",
    progress: 72,
    ends_at: new Date(now + 12 * MINUTE).toISOString(),
  }),
  sample("sample-dishwasher", now, 120, {
    type: "progress",
    status: "done",
    title: "Dishwasher",
    icon: "mdi:dishwasher",
    done_at: new Date(now - 57 * MINUTE).toISOString(),
  }),
  sample("sample-vacuum", now, 300, {
    level: "error",
    status: "known",
    title: "Robot vacuum",
    message: "Its maker's service is down.",
  }),
];
