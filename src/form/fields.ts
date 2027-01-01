/**
 * What the form holds, and what's sent of it.
 *
 * @module
 */
import type { Level, Note, NoteType } from "../board/note";
import type { Times } from "../card/times";
import type { ServiceData } from "../ha/types";
import { safeLink } from "../settings/safe";

/** `at` is a time of their own, and isn't offered as a choice. */
export type Until = "hour" | "tonight" | "tomorrow" | "none" | "at";

/** As Home Assistant's form has it: what's cleared is left out or empty. */
export interface FormData {
  type: NoteType;
  level: Level;
  title?: string;
  message?: string;
  until: Until;
  /** As the datetime selector writes it. */
  expires?: string;
  progress?: number;
  /** What `progress` counts up to. Kept as the sender set it. */
  progress_max?: number;
  ends?: string;
  category?: string;
  link?: string;
  icon?: string;
  color?: string;
}

/** The longest text of each field. */
export const LENGTHS = { title: 120, message: 2000, category: 32 } as const;

const HOUR = 3_600_000;

/** Tonight and tomorrow end at nine in the evening. */
const EVENING = 21;

/** From seven, nine is too soon, and tonight lasts until the day ends. */
const LATE = 19;

/** From ten, a new note is for tomorrow. */
const NIGHT = 22;

const SECOND = 1_000;

export const formDataOf = (note: Note, times: Times): FormData => ({
  type: note.type,
  level: note.level,
  title: note.title ?? undefined,
  message: note.message ?? undefined,
  until: note.expires_at ? "at" : "none",
  expires: note.expires_at
    ? times.clock(Date.parse(note.expires_at))
    : undefined,
  progress: note.progress ?? undefined,
  progress_max: note.progress_max ?? undefined,
  ends: note.ends_at ? times.clock(Date.parse(note.ends_at)) : undefined,
  category: note.category ?? undefined,
  link: note.link ?? undefined,
  icon: note.icon ?? undefined,
  color: note.color ?? undefined,
});

const tonightEnds = (times: Times, now: number) =>
  now < times.at(LATE, 0, now)
    ? times.at(EVENING, 0, now)
    : times.at(0, 1, now) - SECOND;

/** Tonight isn't a choice once it's nearly over. */
export const untilsAt = (times: Times, now: number): Exclude<Until, "at">[] => [
  "hour",
  ...(now < times.at(NIGHT, 0, now) ? (["tonight"] as const) : []),
  "tomorrow",
  "none",
];

/** Keeps the choice and its time together, whichever of them was changed. */
export const withUntil = (
  before: FormData,
  data: FormData,
  times: Times,
  now: number
): FormData => {
  if (data.until === before.until) {
    return data.expires === before.expires ? data : { ...data, until: "at" };
  }

  switch (data.until) {
    case "hour":
      return { ...data, expires: times.clock(now + HOUR) };
    case "tonight":
      return { ...data, expires: times.clock(tonightEnds(times, now)) };
    case "tomorrow":
      return { ...data, expires: times.clock(times.at(EVENING, 1, now)) };
    default:
      return { ...data, expires: undefined };
  }
};

/** A note is written for today, unless today is nearly over. */
export const newFormData = (times: Times, now: number): FormData => {
  const [, until] = untilsAt(times, now);
  const data: FormData = { type: "message", level: "info", until: "none" };

  return withUntil(data, { ...data, until }, times, now);
};

/** "Garden waste" as `garden_waste`, or nothing when no letter is left. */
export const categoryOf = (name: string | undefined) =>
  (name ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");

/** How long a field is as it's sent. */
export const lengthOf = (data: FormData, name: keyof typeof LENGTHS) =>
  name === "category"
    ? categoryOf(data.category).length
    : (data[name]?.trim() ?? "").length;

export type Problem = "empty" | "tooLong" | "link" | "past";

export const problemsOf = (data: FormData, times: Times, now: number) => {
  const problems: Partial<Record<keyof FormData | "base", Problem>> = {};
  const title = data.title?.trim() ?? "";
  const message = data.message?.trim() ?? "";
  const link = data.link?.trim();

  if (!title && !message) {
    problems.base = "empty";
  }

  for (const name of ["title", "message", "category"] as const) {
    if (lengthOf(data, name) > LENGTHS[name]) {
      problems[name] = "tooLong";
    }
  }

  if (link && !safeLink(link)) {
    problems.link = "link";
  }

  if (
    data.until !== "none" &&
    data.expires &&
    times.moment(data.expires) <= now
  ) {
    problems.expires = "past";
  }

  return problems;
};

const timeOf = (clock: string | undefined, times: Times) =>
  clock ? new Date(times.moment(clock)).toISOString() : null;

const fieldsOf = (data: FormData, times: Times): ServiceData => {
  const fields: ServiceData = {
    type: data.type,
    level: data.level,
    title: data.title?.trim() || null,
    message: data.message?.trim() || null,
    expires_at: data.until === "none" ? null : timeOf(data.expires, times),
    category: categoryOf(data.category) || null,
    link: data.link?.trim() || null,
    icon: data.icon || null,
    color: data.color || null,
  };

  if (data.type === "progress") {
    fields.progress = data.progress ?? null;
    fields.progress_max = data.progress_max ?? null;
    fields.ends_at = timeOf(data.ends, times);
  }

  return fields;
};

/**
 * For `add_note`: only what was filled in. Without `never`, a message would end
 * when the integration thinks it's time.
 */
export const newNoteData = (data: FormData, times: Times): ServiceData => {
  const fields = fieldsOf(data, times);
  fields.expires_at ??= "never";

  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== null)
  );
};

/**
 * For `update_note`: only what the person changed, so what the sender changed
 * meanwhile stays. A cleared field is sent as `null`.
 */
export const changedNoteData = (
  before: FormData,
  data: FormData,
  times: Times
): ServiceData => {
  const old = fieldsOf(before, times);

  return Object.fromEntries(
    Object.entries(fieldsOf(data, times)).filter(
      ([key, value]) => value !== (old[key] ?? null)
    )
  );
};
