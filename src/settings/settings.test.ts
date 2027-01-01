import { describe, expect, it } from "vitest";
import { aNote } from "../board/note.fixture";
import { groupOf, placeNotes } from "./groups";
import { drawingOf } from "./look";
import {
  readSettings,
  type GroupConfig,
  type HomeNotesCardConfig,
  type LookConfig,
} from "./settings";

const read = (config: Partial<HomeNotesCardConfig> = {}) =>
  readSettings({ type: "custom:home-notes-card", ...config });

describe("which group a note goes in", () => {
  const { groups } = read();

  it.each([
    ["an open warning", aNote({ level: "warning" }), 0],
    ["an open message", aNote({ type: "message", level: "error" }), 1],
    ["progress of any level", aNote({ type: "progress", level: "error" }), 2],
    ["an alert that's only information", aNote(), 2],
    ["what's done", aNote({ level: "error", status: "done" }), 3],
    ["what's known", aNote({ type: "message", status: "known" }), 4],
  ])("places %s", (_, note, group) => {
    expect(groupOf(note, groups)).toBe(group);
  });

  it("takes the first that fits, and leaves out what fits none", () => {
    const bins = aNote({ category: "bins" });

    const placed = placeNotes(
      [bins, aNote({ status: "done" })],
      read({
        groups: [
          { filter: { category: ["doors"] } },
          { filter: { category: ["bins"] } },
          { filter: { status: ["open"] } },
        ],
      }).groups
    );

    expect(placed).toEqual([[], [bins], []]);
  });

  it("lets a group change what its preset fills in", () => {
    const { groups: changed } = read({
      groups: [{ preset: "already_known", title: "Later", closed: false }],
    });

    expect(changed[0]).toMatchObject({
      title: "Later",
      closed: false,
      look_wins: true,
      filters: [{ status: ["known"] }],
    });
  });

  it("puts the most serious first, and then the newest", () => {
    const notes = [
      aNote({ note_id: "old", level: "warning" }),
      aNote({
        note_id: "new",
        level: "warning",
        created: "2027-01-01T19:00:00+00:00",
      }),
      aNote({ note_id: "error", level: "error" }),
    ];

    expect(placeNotes(notes, groups)[0].map(({ note_id }) => note_id)).toEqual([
      "error",
      "new",
      "old",
    ]);
  });
});

describe("which setting wins", () => {
  const draw = (
    own: LookConfig,
    group: GroupConfig,
    card: LookConfig,
    note = aNote()
  ) => {
    const settings = read({ look: card, groups: [group] });

    return drawingOf({ ...note, look: own }, settings.groups[0], settings);
  };

  it("takes the note's, then its group's, then the card's", () => {
    const drawing = draw(
      { box: "plain" },
      { look: { box: "outlined", time: "clock" } },
      { box: "filled", time: "relative", title: false }
    );

    expect(drawing).toMatchObject({
      box: "plain",
      time: "clock",
      title: false,
    });
  });

  it("lets a group win from its notes", () => {
    const note = aNote({ color: "red", level: "error" });
    const look = { color: "secondary-text" };

    expect(draw({}, { look }, {}, note).color).toBe("var(--red-color)");
    expect(draw({}, { look, look_wins: true }, {}, note).color).toBe(
      "var(--secondary-text-color)"
    );
  });

  it("falls back to the level, and to success once it's done", () => {
    const note = aNote({ level: "error" });

    expect(draw({}, {}, {}, note).color).toBe("var(--error-color)");
    expect(draw({}, {}, {}, { ...note, status: "done" }).color).toBe(
      "var(--success-color)"
    );
  });

  it("ignores what a note may not set or sets wrong, and keeps the rest", () => {
    const own = {
      box: "round",
      color: "red;}",
      buttons: [],
      time: "clock",
      title: null,
    };

    // As it could come from a newer integration
    const drawing = draw(JSON.parse(JSON.stringify(own)), {}, {});

    expect(drawing).toMatchObject({
      box: "filled",
      color: "var(--info-color)",
      buttons: ["known", "done", "remove", "edit"],
      time: "clock",
      title: true,
    });
  });
});

describe("checking", () => {
  it("takes a card with no settings, and empty ones", () => {
    expect(read({ title: null, look: null, groups: null })).toEqual(read());
  });

  it("says what's wrong, and where", () => {
    const wrong = (config: string) => () => read(JSON.parse(config));

    expect(wrong('{"card_opacity": 101}')).toThrow(
      "card_opacity must be a number from 0 to 100"
    );
    expect(wrong('{"groups": [{}, {"look": {"box": "round"}}]}')).toThrow(
      "Group 2, look.box must be one of: filled, outlined, plain"
    );
    expect(wrong('{"groups": [{"filter": [{"level": ["bad"]}]}]}')).toThrow(
      "must be a list of: error, warning, info, success"
    );
  });
});
