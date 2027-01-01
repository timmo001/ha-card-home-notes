/**
 * A note for the tests, with everything a real one has.
 *
 * @module
 */
import type { Note } from "./note";

export const aNote = (note: Partial<Note> = {}): Note => ({
  note_id: "note",
  type: "alert",
  level: "info",
  status: "open",
  title: "Title",
  message: null,
  tag: null,
  category: null,
  sender: null,
  source: null,
  created: "2027-01-01T18:00:00+00:00",
  updated: "2027-01-01T18:00:00+00:00",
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
});
