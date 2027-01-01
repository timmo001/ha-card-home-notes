/**
 * The settings of one group, and how the list tells what's in it.
 *
 * @module
 */
import { html } from "lit";
import { LEVELS, STATUSES, TYPES } from "../board/note";
import type { HomeAssistant } from "../ha/types";
import {
  CHOICES,
  DEFAULT_GROUP,
  KEYS,
  PRESET_NAMES,
  RANGES,
  setOnly,
  type Filter,
  type GroupConfig,
  type HomeNotesCardConfig,
  type PresetName,
} from "../settings/settings";
import { WORDS } from "../words";
import { safeIcon } from "../settings/safe";
import { filtersOf, presetOf, unless, withFilter, withSetting } from "./config";
import { choicesOf, dropdown, groupSections, inOrder } from "./sections";
import { setting } from "./setting";

const { editor: words, form } = WORDS;

/** With what its preset and the defaults fill in. */
const filledIn = (group: GroupConfig) => ({
  ...DEFAULT_GROUP,
  ...setOnly(presetOf(group)),
  ...setOnly(group),
});

export const nameOfGroup = (group: GroupConfig, index: number) =>
  filledIn(group).title || words.groupAt(index + 1);

/**
 * What's already known has the icon of its first note. In the preview, that's
 * this one.
 */
const usualIcon = (group: GroupConfig) =>
  group.preset === "already_known"
    ? "mdi:alert-circle-outline"
    : (presetOf(group).icon ?? undefined);

/** The one the card draws, if it draws any. */
export const iconOfGroup = (group: GroupConfig) =>
  safeIcon(group.icon) ?? usualIcon(group);

const capitalized = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const describe = ({ status, type, level, category }: Filter) => {
  const said = [
    status?.map((name) => words.statuses[name]),
    type?.map((name) => words.types[name]),
    level?.map((name) => words.levels[name]),
    category,
  ].flatMap((names) => (names?.length ? [words.list(names)] : []));

  // A group called Done would only say "Done" again
  return status?.length && said.length === 1
    ? words.onlyStatus(said[0])
    : said.join(" · ") || words.anyNote;
};

const filtersSaid = (group: GroupConfig) =>
  filtersOf(group).filters.map(describe);

/** "Known notes · starts closed · shows names" */
export const describeGroup = (group: GroupConfig) => {
  const { closed, closed_shows } = filledIn(group);

  return [
    capitalized(filtersSaid(group).join(words.or) || words.noNote),
    ...(closed ? [words.startsClosed(closed_shows)] : []),
  ].join(" · ");
};

interface GroupEdit {
  hass: HomeAssistant;
  config: GroupConfig;
  save: (config: GroupConfig) => string | undefined;
  card: HomeNotesCardConfig;
  /** In use on the board, to pick from. */
  categories: readonly string[];
}

const filterSettings = ({ hass, config, save, categories }: GroupEdit) => {
  const { filters, single } = filtersOf(config);

  if (!single) {
    return html`<p>${filters.length ? words.manyFilters : words.noFilters}</p>
      <ul>
        ${filtersSaid(config).map((said) => html`<li>${capitalized(said)}</li>`)}
      </ul>`;
  }

  const ticks = <Choice extends string>(
    key: "status" | "type" | "level",
    choices: readonly Choice[],
    labels: Record<Choice, string>,
    change: (ticked: Choice[] | undefined) => string | undefined,
    value: readonly Choice[] | null | undefined
  ) =>
    setting<readonly Choice[]>(hass, {
      label: words.fields[key],
      selector: {
        select: {
          mode: "list",
          multiple: true,
          options: choicesOf(choices, labels),
        },
      },
      value: value ?? [],
      change: (ticked) => change(inOrder(choices, ticked)),
    });

  const set = <Key extends keyof Filter>(
    key: Key,
    value: Filter[Key] | undefined
  ) =>
    save(
      withFilter(
        config,
        withSetting(single, key, value?.length ? value : undefined, KEYS.filter)
      )
    );

  const used = single.category ?? [];

  return html`<p>${words.whichHint}</p>
    <div class="ticks">
      ${ticks("status", STATUSES, words.choices.status, (ticked) => set("status", ticked), single.status)}
      ${ticks("type", TYPES, form.types, (ticked) => set("type", ticked), single.type)}
      ${ticks("level", LEVELS, form.levels, (ticked) => set("level", ticked), single.level)}
    </div>
    ${setting<string[]>(hass, {
      label: words.fields.category,
      selector: {
        select: {
          mode: "dropdown",
          multiple: true,
          custom_value: true,
          options: [...new Set([...used, ...categories])].map((name) => ({
            value: name,
            label: name,
          })),
        },
      },
      value: used,
      change: (picked) => set("category", picked),
    })}`;
};

export const groupSettings = (edit: GroupEdit, element: HTMLElement) => {
  const { hass, config, save, card } = edit;

  const usual: GroupConfig = {
    ...DEFAULT_GROUP,
    ...setOnly(presetOf(config)),
  };

  const of = <
    Key extends Exclude<
      keyof typeof words.fields & keyof GroupConfig,
      "preset" | "look_wins"
    >,
  >(
    key: Key
  ) => ({
    label: words.fields[key],
    value: config[key],
    usual: usual[key],
    change: (value: GroupConfig[Key] | undefined) =>
      save(withSetting(config, key, unless(value, usual[key]), KEYS.group)),
  });

  return html`<section>
      ${setting<PresetName | "none">(hass, {
        label: words.fields.preset,
        helper: words.fields.presetHint,
        selector: dropdown(["none", ...PRESET_NAMES], words.choices.preset),
        value: config.preset,
        usual: "none",
        change: (preset) =>
          save(
            withSetting(
              config,
              "preset",
              preset === "none" ? undefined : preset,
              KEYS.group
            )
          ),
      })}
      ${setting(hass, { ...of("title"), selector: { text: {} } })}
      ${setting(hass, {
        ...of("icon"),
        helper:
          config.preset === "already_known"
            ? words.fields.firstIconHint
            : undefined,
        selector: { icon: { placeholder: usualIcon(config) } },
      })}
      ${setting(hass, {
        ...of("show_title"),
        helper: words.fields.showTitleHint,
        selector: { boolean: {} },
      })}
    </section>
    <section>
      <h3>${words.whichNotes}</h3>
      ${filterSettings(edit)}
    </section>
    <section>
      <h3>${words.howItShows}</h3>
      ${setting(hass, { ...of("closed"), selector: { boolean: {} } })}
      <div class="pairs">
        ${setting(hass, {
          ...of("closed_shows"),
          selector: dropdown(CHOICES.closed_shows, words.choices.closed_shows),
        })}
        ${setting(hass, {
          ...of("limit"),
          selector: {
            number: { min: RANGES.limit[0], max: RANGES.limit[1], mode: "box" },
          },
        })}
        ${setting(hass, {
          ...of("order"),
          selector: dropdown(CHOICES.order, words.choices.order),
        })}
        ${setting(hass, {
          ...of("empty_text"),
          helper: words.fields.emptyTextHint,
          selector: { text: {} },
        })}
      </div>
      ${groupSections({ hass, config, save }, card, element)}
    </section>`;
};
