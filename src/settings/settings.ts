/**
 * The card's settings: their choices, limits, defaults and presets, and how a
 * config is read and checked. The card and its editor both read them here.
 *
 * @module
 */
import * as v from "valibot";
import { LEVELS, STATUSES, TYPES } from "../board/note";
import type { LovelaceCardConfig } from "../ha/types";
import { safeColor, safeIcon } from "./safe";

export const CHOICES = {
  when_empty: ["text", "hide"],
  box: ["filled", "outlined", "plain"],
  time: ["auto", "hidden", "relative", "clock"],
  sender: ["auto", "hidden", "name", "picture"],
  progress: ["bar", "blocks"],
  link: ["link", "button", "hidden"],
  buttons: ["known", "done", "remove", "edit"],
  show_buttons: ["pressed", "always"],
  length: ["full", "inset", "short"],
  style: ["solid", "dashed", "dotted"],
  closed_shows: ["names", "count"],
  order: ["serious", "newest", "oldest"],
} as const;

/** The lowest and the highest number. */
export const RANGES = {
  card_opacity: [0, 100],
  text_lines: [0, 10],
  between_notes: [0, 32],
  between_groups: [0, 48],
  inside_note: [0, 24],
  inside_card: [0, 32],
  thickness: [1, 8],
  limit: [1, 50],
} as const;

// Checking

const YES_OR_NO = v.nullish(v.boolean("must be true or false"));

const TEXT = v.nullish(v.string("must be a text"));

const ICON_HELP = 'an icon like "mdi:bell"';

const oneOf = <const Choices extends readonly string[]>(choices: Choices) =>
  v.nullish(v.picklist(choices, `must be one of: ${choices.join(", ")}`));

const listOf = <const Choices extends readonly string[]>(choices: Choices) => {
  const message = `must be a list of: ${choices.join(", ")}`;

  return v.nullish(v.array(v.picklist(choices, message), message));
};

const numberIn = ([min, max]: readonly [number, number], or = "") => {
  const message = `must be a number from ${min} to ${max}${or}`;

  return v.pipe(
    v.number(message),
    v.minValue(min, message),
    v.maxValue(max, message)
  );
};

const range = (name: keyof typeof RANGES) => v.nullish(numberIn(RANGES[name]));

const colorOr = (word: string) =>
  v.nullish(
    v.pipe(
      v.string("must be a text"),
      v.check(
        (color) => color === word || safeColor(color) !== undefined,
        `must be ${word}, a theme color like "red", or a color like "#ff8800"`
      )
    )
  );

const iconOr = (...words: string[]) =>
  v.nullish(
    v.pipe(
      v.string("must be a text"),
      v.check(
        (icon) => words.includes(icon) || safeIcon(icon) !== undefined,
        `must be ${[...words, ICON_HELP].join(" or ")}`
      )
    )
  );

/** What a note can set for itself. */
const NOTE_LOOK = v.object({
  icon: iconOr("auto", "none"),
  color: colorOr("auto"),
  box: oneOf(CHOICES.box),
  title: YES_OR_NO,
  text_lines: v.nullish(
    v.union(
      [v.literal("all"), numberIn(RANGES.text_lines)],
      "must be a number from 0 to 10, or all"
    )
  ),
  time: oneOf(CHOICES.time),
  sender: oneOf(CHOICES.sender),
  progress: oneOf(CHOICES.progress),
  percentage: YES_OR_NO,
  finish_time: YES_OR_NO,
  time_left: YES_OR_NO,
  link: oneOf(CHOICES.link),
});

const SETTINGS_LIST = "must be a list of settings";

const LOOK = v.object(
  {
    ...NOTE_LOOK.entries,
    buttons: listOf(CHOICES.buttons),
    show_buttons: oneOf(CHOICES.show_buttons),
  },
  SETTINGS_LIST
);

const SPACING = v.object(
  {
    between_notes: range("between_notes"),
    between_groups: range("between_groups"),
    inside_note: range("inside_note"),
    /** Only of the card: a group has no inside of its own. */
    inside_card: range("inside_card"),
  },
  SETTINGS_LIST
);

const SEPARATORS = v.object(
  {
    between_notes: YES_OR_NO,
    between_groups: YES_OR_NO,
    thickness: range("thickness"),
    color: colorOr("divider"),
    length: oneOf(CHOICES.length),
    style: oneOf(CHOICES.style),
  },
  SETTINGS_LIST
);

const FILTER = v.object(
  {
    status: listOf(STATUSES),
    type: listOf(TYPES),
    level: listOf(LEVELS),
    category: v.nullish(
      v.array(v.string("must be a text"), "must be a list of texts")
    ),
  },
  SETTINGS_LIST
);

export const PRESET_NAMES = [
  "needs_attention",
  "messages",
  "happening_now",
  "done",
  "already_known",
] as const;

const PARTS = {
  look: v.nullish(LOOK),
  spacing: v.nullish(SPACING),
  separators: v.nullish(SEPARATORS),
};

const GROUP = v.object(
  {
    preset: oneOf(PRESET_NAMES),
    title: TEXT,
    icon: iconOr(),
    show_title: YES_OR_NO,
    // By hand, a problem is named where it is, not only for the whole filter
    filter: v.nullish(
      v.lazy((filter) => (Array.isArray(filter) ? v.array(FILTER) : FILTER))
    ),
    closed: YES_OR_NO,
    closed_shows: oneOf(CHOICES.closed_shows),
    limit: range("limit"),
    order: oneOf(CHOICES.order),
    empty_text: TEXT,
    look_wins: YES_OR_NO,
    ...PARTS,
  },
  SETTINGS_LIST
);

const CARD = v.object({
  title: TEXT,
  write_note: YES_OR_NO,
  when_empty: oneOf(CHOICES.when_empty),
  empty_text: TEXT,
  empty_icon: iconOr(),
  card_opacity: range("card_opacity"),
  ...PARTS,
  groups: v.nullish(v.array(GROUP, "must be a list of groups")),
});

/** The names of the settings, in the order an editor writes them. */
export const KEYS = {
  card: Object.keys(CARD.entries),
  group: Object.keys(GROUP.entries),
  look: Object.keys(LOOK.entries),
  spacing: Object.keys(SPACING.entries),
  separators: Object.keys(SEPARATORS.entries),
  filter: Object.keys(FILTER.entries),
};

export type NoteLook = v.InferOutput<typeof NOTE_LOOK>;

export type LookConfig = v.InferOutput<typeof LOOK>;

export type SpacingConfig = v.InferOutput<typeof SPACING>;

export type SeparatorsConfig = v.InferOutput<typeof SEPARATORS>;

export type Filter = v.InferOutput<typeof FILTER>;

export type GroupConfig = v.InferOutput<typeof GROUP>;

export type HomeNotesCardConfig = LovelaceCardConfig &
  v.InferOutput<typeof CARD>;

export type PresetName = (typeof PRESET_NAMES)[number];

export type NoteButton = (typeof CHOICES.buttons)[number];

/** With every setting filled in. */
type Filled<Config> = {
  [Key in keyof Config]-?: NonNullable<Config[Key]>;
};

export type Look = Filled<LookConfig>;

export type Separators = Filled<SeparatorsConfig>;

// Defaults

export const DEFAULT_LOOK: Look = {
  icon: "auto",
  color: "auto",
  box: "filled",
  title: true,
  text_lines: 4,
  time: "auto",
  sender: "auto",
  progress: "bar",
  percentage: true,
  finish_time: true,
  time_left: true,
  link: "link",
  buttons: [...CHOICES.buttons],
  show_buttons: "pressed",
};

/**
 * What the theme's spaces come to today, for an editor to start from. The card
 * uses `THEME_SPACING`, so it follows a theme that changes them.
 */
export const DEFAULT_SPACING = {
  between_notes: 8,
  between_groups: 16,
  inside_note: 8,
  inside_card: 16,
} as const;

export const THEME_SPACING = {
  between_notes: "var(--ha-space-2, 8px)",
  between_groups: "var(--ha-space-4, 16px)",
  inside_note: "var(--ha-space-2, 8px)",
  inside_card: "var(--ha-space-4, 16px)",
} as const;

export const DEFAULT_SEPARATORS: Separators = {
  between_notes: false,
  between_groups: false,
  thickness: 1,
  color: "divider",
  length: "full",
  style: "solid",
};

export const DEFAULT_GROUP = {
  show_title: false,
  closed: false,
  closed_shows: "names",
  limit: 5,
  order: "serious",
  look_wins: false,
} as const;

export const PRESETS = {
  needs_attention: {
    title: "Needs attention",
    icon: "mdi:alert-outline",
    filter: { status: ["open"], type: ["alert"], level: ["error", "warning"] },
  },
  messages: {
    title: "Messages",
    icon: "mdi:message-text-outline",
    filter: { status: ["open"], type: ["message"] },
    order: "newest",
  },
  happening_now: {
    title: "Happening now",
    icon: "mdi:progress-clock",
    filter: [
      { status: ["open"], type: ["progress"] },
      { status: ["open"], type: ["alert"], level: ["info", "success"] },
    ],
  },
  done: {
    title: "Done",
    icon: "mdi:check-circle-outline",
    filter: { status: ["done"] },
    order: "newest",
  },
  already_known: {
    title: "Already known",
    icon: "mdi:alert-circle-outline",
    filter: { status: ["known"] },
    closed: true,
    closed_shows: "names",
    look: { color: "secondary-text" },
    look_wins: true,
  },
} satisfies Record<PresetName, GroupConfig>;

export const DEFAULT_CARD = {
  write_note: true,
  when_empty: "text",
  empty_text: "All quiet",
  empty_icon: "mdi:check",
  card_opacity: 100,
} as const;

export const DEFAULT_GROUPS: readonly GroupConfig[] = PRESET_NAMES.map(
  (preset) => ({ preset })
);

/** A group with everything filled in. What's undefined is as the card has it. */
export interface Group {
  title: string | undefined;
  icon: string | undefined;
  show_title: boolean;
  filters: Filter[];
  closed: boolean;
  closed_shows: (typeof CHOICES.closed_shows)[number];
  limit: number;
  order: (typeof CHOICES.order)[number];
  empty_text: string | undefined;
  look: LookConfig;
  look_wins: boolean;
  spacing: SpacingConfig;
  separators: Separators;
}

export interface Settings {
  title: string | undefined;
  write_note: boolean;
  when_empty: (typeof CHOICES.when_empty)[number];
  empty_text: string;
  empty_icon: string;
  card_opacity: number;
  look: LookConfig;
  spacing: SpacingConfig;
  separators: Separators;
  groups: Group[];
}

// Reading

/** Without what's empty, so it can be laid over something else. */
export const setOnly = <Config extends object>(
  config: Config | null | undefined
): Partial<Filled<Config>> => {
  const kept: Partial<Filled<Config>> = {};

  for (const key in config) {
    const value = config[key];

    if (value !== null && value !== undefined) {
      kept[key] = value;
    }
  }

  return kept;
};

const filtersOf = ({ filter }: GroupConfig): Filter[] => {
  if (!filter) {
    return [{}];
  }

  return Array.isArray(filter) ? filter : [filter];
};

const readGroup = (config: GroupConfig, card: SeparatorsConfig): Group => {
  const preset: GroupConfig = config.preset ? PRESETS[config.preset] : {};
  const group = { ...DEFAULT_GROUP, ...setOnly(preset), ...setOnly(config) };

  return {
    title: group.title,
    icon: group.icon,
    show_title: group.show_title,
    filters: filtersOf(group),
    closed: group.closed,
    closed_shows: group.closed_shows,
    limit: group.limit,
    order: group.order,
    empty_text: group.empty_text,
    look: { ...setOnly(preset.look), ...setOnly(config.look) },
    look_wins: group.look_wins,
    spacing: setOnly(config.spacing),
    separators: {
      ...DEFAULT_SEPARATORS,
      ...setOnly(card),
      ...setOnly(config.separators),
    },
  };
};

/** "Group 2, look.box must be one of: filled, outlined, plain" */
const describe = (issue: v.InferIssue<typeof CARD>) => {
  const path = v.getDotPath(issue) ?? "The card";

  const where = path.replace(
    /^groups\.(\d+)\.?/,
    (_, index: string) => `Group ${Number(index) + 1}, `
  );

  return `${where} ${issue.message}`.replace(",  ", " ");
};

const checked = (config: HomeNotesCardConfig) => {
  const result = v.safeParse(CARD, config);

  if (!result.success) {
    throw new Error(describe(result.issues[0]));
  }

  return result.output;
};

/** Fills in the defaults. Throws when a setting can't be what it's set to. */
export const readSettings = (written: HomeNotesCardConfig): Settings => {
  const config = checked(written);

  const card = { ...DEFAULT_CARD, ...setOnly(config) };

  return {
    title: config.title || undefined,
    write_note: card.write_note,
    when_empty: card.when_empty,
    empty_text: card.empty_text,
    empty_icon: card.empty_icon,
    card_opacity: card.card_opacity,
    look: setOnly(config.look),
    spacing: setOnly(config.spacing),
    separators: { ...DEFAULT_SEPARATORS, ...setOnly(config.separators) },
    groups: (config.groups ?? DEFAULT_GROUPS).map((group) =>
      readGroup(group, config.separators ?? {})
    ),
  };
};

/** A note comes from anyone, so what it can't set is left out instead. */
export const readNoteLook = (look: NoteLook | null): Partial<NoteLook> => {
  const wrong = new Set(
    v.safeParse(NOTE_LOOK, look ?? {}).issues?.map(({ path }) => path?.[0].key)
  );

  return Object.fromEntries(
    Object.entries(setOnly(look)).filter(
      ([key]) => key in NOTE_LOOK.entries && !wrong.has(key)
    )
  );
};
