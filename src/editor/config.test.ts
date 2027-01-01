import { describe, expect, it } from "vitest";
import {
  KEYS,
  PRESETS,
  type GroupConfig,
  type HomeNotesCardConfig,
} from "../settings/settings";
import {
  filtersOf,
  groupsOf,
  moved,
  unless,
  withFilter,
  withGroups,
  withPart,
  withSetting,
} from "./config";

const BARE: HomeNotesCardConfig = { type: "custom:home-notes-card" };

describe("what's saved", () => {
  it("leaves out what's the default, and puts a new setting in its place", () => {
    const config = { ...BARE, card_opacity: 50 };

    const changed = withSetting(
      config,
      "write_note",
      unless(false, true),
      KEYS.card
    );

    expect(Object.keys(changed)).toEqual([
      "type",
      "write_note",
      "card_opacity",
    ]);

    expect(
      withSetting(changed, "write_note", unless(true, true), KEYS.card)
    ).toEqual(config);
  });

  it("gives back the same config when nothing changes", () => {
    expect(withSetting(BARE, "title", undefined, KEYS.card)).toBe(BARE);
    expect(withSetting(BARE, "type", BARE.type, KEYS.card)).toBe(BARE);
  });

  it("keeps what it doesn't know, and drops a part with nothing left", () => {
    const config = {
      ...BARE,
      spacing: { between_notes: 13, later: 1 },
      visibility: [],
    };

    const spacing = withSetting(
      config.spacing,
      "between_notes",
      undefined,
      KEYS.spacing
    );

    expect(withPart(config, "spacing", spacing, KEYS.card)).toEqual({
      ...config,
      spacing: { later: 1 },
    });

    expect(withPart(config, "spacing", {}, KEYS.card)).toEqual({
      ...BARE,
      visibility: [],
    });
  });
});

describe("groups", () => {
  it("names every group once one changes, each with its preset", () => {
    const groups = groupsOf(BARE).map((group) =>
      group.preset === "already_known"
        ? withSetting(group, "title", "Known issue", KEYS.group)
        : group
    );

    const changed = withGroups(BARE, groups);

    expect(changed.groups).toEqual([
      { preset: "needs_attention" },
      { preset: "messages" },
      { preset: "happening_now" },
      { preset: "done" },
      { preset: "already_known", title: "Known issue" },
    ]);
    expect(withGroups(changed, groupsOf(BARE))).toEqual(BARE);
  });

  it("saves that there are none", () => {
    expect(withGroups(BARE, []).groups).toEqual([]);
  });

  it("moves one both ways", () => {
    expect(moved(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moved(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });
});

describe("a group's filter", () => {
  const messages: GroupConfig = { preset: "messages" };

  it("is kept whole beside a preset, and only while it differs", () => {
    const changed = withFilter(messages, {
      ...PRESETS.messages.filter,
      level: ["error"],
    });

    expect(changed).toEqual({
      preset: "messages",
      filter: { status: ["open"], type: ["message"], level: ["error"] },
    });
    expect(
      withFilter(changed, { type: ["message"], status: ["open"] })
    ).toEqual(messages);
  });

  it("can let every note in, whatever the preset says", () => {
    expect(withFilter(messages, {})).toEqual({
      preset: "messages",
      filter: {},
    });
    expect(withFilter({ filter: { type: ["alert"] } }, {})).toEqual({});
  });

  it("has fields only when it's a single one", () => {
    expect(filtersOf({ preset: "happening_now" }).single).toBeUndefined();
    expect(filtersOf({ filter: [] }).single).toBeUndefined();
    expect(filtersOf({ filter: [{ type: ["alert"] }] }).single).toEqual({
      type: ["alert"],
    });
  });
});
