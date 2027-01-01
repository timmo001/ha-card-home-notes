/**
 * What an edit does to a config. Only what differs from the default is kept,
 * and so is everything the editor doesn't know.
 *
 * @module
 */
import {
  DEFAULT_GROUPS,
  KEYS,
  PRESETS,
  setOnly,
  type Filter,
  type GroupConfig,
  type HomeNotesCardConfig,
  type LookConfig,
  type SeparatorsConfig,
  type SpacingConfig,
} from "../settings/settings";

/** What a card and a group both have. */
export interface Parts {
  look?: LookConfig | null;
  spacing?: SpacingConfig | null;
  separators?: SeparatorsConfig | null;
}

export const same = <Value>(a: Value, b: Value) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Sets one setting, or removes it. A new one goes before the ones that come
 * later in `order`, and nothing else moves.
 */
export const withSetting = <Config extends object, Key extends keyof Config>(
  config: Config,
  key: Key & string,
  value: Config[Key] | undefined,
  order: readonly string[]
): Config => {
  if (value === undefined) {
    if (!(key in config)) {
      return config;
    }

    const rest = { ...config };
    delete rest[key];

    return rest;
  }

  if (key in config) {
    return same<Config[Key] | undefined>(config[key], value)
      ? config
      : { ...config, [key]: value };
  }

  const later = order.slice(order.indexOf(key) + 1);
  const before = { ...config };
  const after: Partial<Config> = {};
  let passed = false;

  for (const name in config) {
    passed ||= later.includes(name);

    if (passed) {
      after[name] = config[name];
      delete before[name];
    }
  }

  return { ...before, [key]: value, ...after };
};

/** Without the value, when it's the one that's used anyway. */
export const unless = <Value>(
  value: Value | undefined,
  usual: Value | undefined
) => (same(value, usual) ? undefined : value);

/** A part with nothing in it goes too. */
export const withPart = <Owner extends Parts, Part extends keyof Parts>(
  owner: Owner,
  part: Part,
  changed: NonNullable<Parts[Part]>,
  order: readonly string[]
): Owner =>
  withSetting<Owner, Part>(
    owner,
    part,
    Object.keys(changed).length ? changed : undefined,
    order
  );

// Groups

export const groupsOf = ({
  groups,
}: HomeNotesCardConfig): readonly GroupConfig[] => groups ?? DEFAULT_GROUPS;

export const withGroups = (
  config: HomeNotesCardConfig,
  groups: readonly GroupConfig[]
): HomeNotesCardConfig =>
  withSetting(
    config,
    "groups",
    unless([...groups], [...DEFAULT_GROUPS]),
    KEYS.card
  );

export const moved = <Item>(
  items: readonly Item[],
  from: number,
  to: number
): Item[] => {
  const rest = items.filter((_, index) => index !== from);

  return [...rest.slice(0, to), items[from], ...rest.slice(to)];
};

export const presetOf = ({ preset }: GroupConfig): GroupConfig =>
  preset ? PRESETS[preset] : {};

/** Its filters, and whether they're one that has fields to edit it with. */
export const filtersOf = (group: GroupConfig) => {
  const filter = group.filter ?? presetOf(group).filter ?? {};
  const filters = Array.isArray(filter) ? filter : [filter];

  return { filters, single: filters.length === 1 ? filters[0] : undefined };
};

const tidy = (filter: GroupConfig["filter"]) =>
  [filter ?? {}].flat().map((one) =>
    Object.entries(setOnly(one))
      .filter(([, list]) => list.length)
      .sort(([a], [b]) => a.localeCompare(b))
  );

/** A group's filter replaces its preset's, so it's kept whole. */
export const withFilter = (group: GroupConfig, changed: Filter) =>
  withSetting(
    group,
    "filter",
    same(tidy(changed), tidy(presetOf(group).filter))
      ? undefined
      : Array.isArray(group.filter)
        ? [changed]
        : changed,
    KEYS.group
  );
