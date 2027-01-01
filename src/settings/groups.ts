/**
 * Which group a note goes in, and where in it.
 *
 * @module
 */
import { LEVELS, placedAt, type Note } from "../board/note";
import type { Filter, Group } from "./settings";

const allows = (list: readonly string[] | null | undefined, value: string) =>
  !list || list.length === 0 || list.includes(value);

const fits = (note: Note, filter: Filter) =>
  allows(filter.status, note.status) &&
  allows(filter.type, note.type) &&
  allows(filter.level, note.level) &&
  allows(filter.category, note.category ?? "");

/** The first group it fits, or -1. */
export const groupOf = (note: Note, groups: readonly Group[]) =>
  groups.findIndex(({ filters }) =>
    filters.some((filter) => fits(note, filter))
  );

const newest = (a: Note, b: Note) =>
  placedAt(b) - placedAt(a) || b.note_id.localeCompare(a.note_id);

const ORDERS: Record<Group["order"], (a: Note, b: Note) => number> = {
  newest,
  oldest: (a, b) => newest(b, a),
  serious: (a, b) =>
    LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || newest(a, b),
};

/** The notes of every group, in the order of the groups. */
export const placeNotes = (
  notes: readonly Note[],
  groups: readonly Group[]
): Note[][] => {
  const placed = groups.map((): Note[] => []);

  for (const note of notes) {
    placed[groupOf(note, groups)]?.push(note);
  }

  return placed.map((list, index) => list.sort(ORDERS[groups[index].order]));
};
