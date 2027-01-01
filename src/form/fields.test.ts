import { expect, it } from "vitest";
import { aNote } from "../board/note.fixture";
import { Times } from "../card/times";
import {
  categoryOf,
  changedNoteData,
  formDataOf,
  newFormData,
  newNoteData,
  problemsOf,
} from "./fields";

const times = new Times({
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { state: "RUNNING", components: [], time_zone: "America/New_York" },
});

// 13:00 in New York
const NOW = Date.parse("2027-01-01T18:00:00Z");

it("ends a new note tonight, by the home's clock", () => {
  const data = { ...newFormData(times, NOW), title: " Hi ", message: "" };

  expect(newNoteData(data, times)).toEqual({
    type: "message",
    level: "info",
    title: "Hi",
    expires_at: "2027-01-02T02:00:00.000Z",
  });
});

it.each([
  ["18:59", "tonight", "2027-01-01 21:00:00"],
  ["19:00", "tonight", "2027-01-01 23:59:59"],
  ["21:59", "tonight", "2027-01-01 23:59:59"],
  ["22:00", "tomorrow", "2027-01-02 21:00:00"],
])("at %s a new note is for %s", (clock, until, expires) => {
  const now = times.moment(`2027-01-01 ${clock}:00`);

  expect(newFormData(times, now)).toMatchObject({ until, expires });
});

it("says never for a note that stays until it's removed", () => {
  const data = { ...newFormData(times, NOW), title: "Hi" };

  expect(newNoteData({ ...data, until: "none" }, times).expires_at).toBe(
    "never"
  );
});

it("sends only what was edited, and null for what was cleared", () => {
  const before = formDataOf(
    aNote({
      message: "Text",
      link: "/a",
      expires_at: "2027-01-01T20:00:00.123+00:00",
    }),
    times
  );

  expect(changedNoteData(before, { ...before }, times)).toEqual({});
  expect(
    changedNoteData(
      before,
      { ...before, title: "New", message: "", until: "none" },
      times
    )
  ).toEqual({ title: "New", message: null, expires_at: null });
});

it("keeps the maximum of a progress note", () => {
  const before = formDataOf(
    aNote({ type: "progress", progress: 3, progress_max: 5 }),
    times
  );

  const data = { ...before, progress: 4 };

  expect(changedNoteData(before, data, times)).toEqual({ progress: 4 });
  expect(newNoteData(data, times)).toMatchObject({
    progress: 4,
    progress_max: 5,
  });
});

it("reads a time on the day the clocks change", () => {
  const moment = Date.parse("2027-03-14T07:30:00Z");

  expect(times.clock(moment)).toBe("2027-03-14 03:30:00");
  expect(times.moment("2027-03-14 03:30:00")).toBe(moment);
});

it("finds what can't be sent", () => {
  const data = newFormData(times, NOW);

  expect(problemsOf(data, times, NOW)).toEqual({ base: "empty" });
  expect(
    problemsOf(
      {
        ...data,
        title: "x".repeat(121),
        link: "//example.com",
        expires: "2027-01-01 12:59:00",
      },
      times,
      NOW
    )
  ).toEqual({ title: "tooLong", link: "link", expires: "past" });
});

it("writes a category as the integration wants it", () => {
  expect(categoryOf(" Über garden & waste ")).toBe("uber_garden_waste");
  expect(categoryOf("!!")).toBe("");
});
