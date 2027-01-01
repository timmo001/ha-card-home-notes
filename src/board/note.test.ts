import { expect, it } from "vitest";
import { nameOf } from "./note";
import { aNote } from "./note.fixture";

it("names a note without a title by its first words", () => {
  const named = (message: string) => nameOf(aNote({ title: null, message }));

  expect(named("Bins go out tonight\nThanks")).toBe("Bins go out tonight");
  expect(named("word ".repeat(400))).toBe(`${"word ".repeat(12).trim()}…`);
  expect(named("語".repeat(2000))).toBe(`${"語".repeat(60)}…`);
});
