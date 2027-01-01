/**
 * The two folded sections, "Look" and "Spacing and separators", which a card
 * and a group both have.
 *
 * @module
 */
import { mdiArrowExpandVertical, mdiPaletteOutline } from "@mdi/js";
import { html, nothing, type TemplateResult } from "lit";
import type { HomeAssistant } from "../ha/types";
import {
  CHOICES,
  DEFAULT_GROUP,
  DEFAULT_LOOK,
  DEFAULT_SEPARATORS,
  DEFAULT_SPACING,
  KEYS,
  RANGES,
  setOnly,
  THEME_SPACING,
  type GroupConfig,
  type HomeNotesCardConfig,
  type LookConfig,
  type SeparatorsConfig,
  type SpacingConfig,
} from "../settings/settings";
import { WORDS } from "../words";
import {
  presetOf,
  same,
  unless,
  withPart,
  withSetting,
  type Parts,
} from "./config";
import { setting, type Setting } from "./setting";

const { editor: words } = WORDS;

/** To start from, when someone wants one icon for every note. */
const FIRST_ICON = "mdi:note-outline";

export const choicesOf = <Choice extends string>(
  values: readonly Choice[],
  labels: Record<Choice, string>
) => values.map((value) => ({ value, label: labels[value] }));

export const dropdown = <Choice extends string>(
  values: readonly Choice[],
  labels: Record<Choice, string>
) => ({
  select: { mode: "dropdown" as const, options: choicesOf(values, labels) },
});

/** In the order of the choices, however they were ticked. */
export const inOrder = <Choice extends string>(
  choices: readonly Choice[],
  ticked: readonly Choice[] | undefined
) => ticked && choices.filter((choice) => ticked.includes(choice));

/**
 * A color picker. Its search also offers what was typed as a color of its own,
 * so a name like "Light blue" is read as the color with that name.
 */
const colorSetting = (
  hass: HomeAssistant,
  label: string,
  auto: { value: string; label: string },
  { usual, change, ...rest }: Omit<Setting<string>, "label" | "selector">
) =>
  setting<string>(hass, {
    ...rest,
    label,
    usual,
    selector: {
      ui_color: {
        default_color: usual ?? auto.value,
        extra_options: [{ ...auto, icon: "mdi:palette-outline" }],
      },
    },
    change: (picked) => {
      const name = picked?.trim().toLowerCase().replaceAll(" ", "-");

      return change(
        picked?.toLowerCase() === auto.label.toLowerCase() ? auto.value : name
      );
    },
  });

const slider = (name: keyof typeof RANGES) => ({
  number: {
    min: RANGES[name][0],
    max: RANGES[name][1],
    mode: "slider" as const,
    unit_of_measurement: "px",
  },
});

/** One of the parts, and how to change it. */
interface Part<Config> {
  config: Config;
  /** What's used without it. */
  usual: Required<Config>;
  set: <Key extends keyof Config & string>(
    key: Key,
    value: Config[Key] | undefined
  ) => string | undefined;
  /** What a button to clear this setting says. */
  clear: (key: keyof Config) => string | undefined;
}

/** What a setting of this name needs, whatever it's drawn with. */
const of = <Config, Key extends keyof Config & string>(
  { config, usual, set, clear }: Part<Config>,
  key: Key
) => ({
  value: config[key],
  usual: usual[key],
  change: (value: Config[Key] | undefined) => set(key, value),
  clear: clear(key),
});

const panel = (
  header: string,
  secondary: string,
  icon: string,
  content: TemplateResult
) =>
  html`<ha-expansion-panel outlined .header=${header} .secondary=${secondary}>
    <ha-svg-icon slot="leading-icon" .path=${icon}></ha-svg-icon>
    <div class="panel">${content}</div>
  </ha-expansion-panel>`;

// Look

const YES_OR_NO = { boolean: {} };

const LINES = [
  ...Array.from({ length: RANGES.text_lines[1] + 1 }, (_, count) => count),
  "all" as const,
].map((count) => ({ value: String(count), label: words.lineCount(count) }));

const asText = (lines: LookConfig["text_lines"]) =>
  lines === null || lines === undefined ? undefined : String(lines);

const kindOf = (icon: string) =>
  icon === "auto" || icon === "none" ? icon : "own";

const iconSettings = (hass: HomeAssistant, part: Part<LookConfig>) => {
  const { value, usual, change, clear } = of(part, "icon");
  const icon = value ?? usual ?? "auto";

  const kind: Setting<"auto" | "none" | "own"> = {
    label: words.looks.icon,
    selector: dropdown(["auto", "none", "own"], words.choices.icon),
    value: value ? kindOf(value) : undefined,
    usual: kindOf(usual ?? "auto"),
    change: (picked) => change(picked === "own" ? FIRST_ICON : picked),
    clear,
  };

  return html`${setting(hass, kind)}
  ${
    kindOf(icon) === "own"
      ? setting<string>(hass, {
          label: words.ownIcon,
          selector: { icon: {} },
          value,
          usual: usual && kindOf(usual) === "own" ? usual : undefined,
          change,
        })
      : nothing
  }`;
};

const lookSettings = (hass: HomeAssistant, part: Part<LookConfig>) => {
  const lines = of(part, "text_lines");
  const buttons = of(part, "buttons");
  const color = of(part, "color");

  const pick = (
    key: "box" | "time" | "sender" | "progress" | "link" | "show_buttons"
  ) =>
    setting(hass, {
      ...of(part, key),
      label: words.looks[key],
      selector: dropdown<string>(CHOICES[key], words.choices[key]),
    });

  const toggle = (key: "title" | "percentage" | "finish_time" | "time_left") =>
    setting(hass, {
      ...of(part, key),
      label: words.looks[key],
      selector: YES_OR_NO,
    });

  return html`<div class="pairs">
      ${iconSettings(hass, part)}
      ${colorSetting(
        hass,
        words.looks.color,
        {
          value: "auto",
          label: words.choices.icon.auto,
        },
        { ...color, usual: color.usual ?? undefined }
      )}
      ${pick("box")}
      ${setting<string>(hass, {
        label: words.looks.text_lines,
        selector: { select: { mode: "dropdown", options: LINES } },
        value: asText(lines.value),
        usual: asText(lines.usual),
        change: (picked) =>
          lines.change(
            picked === undefined || picked === "all" ? picked : Number(picked)
          ),
        clear: lines.clear,
      })}
      ${pick("time")} ${pick("sender")} ${pick("link")} ${pick("progress")}
    </div>
    <div>
      ${toggle("title")} ${toggle("percentage")} ${toggle("finish_time")}
      ${toggle("time_left")}
    </div>
    ${setting(hass, {
      ...buttons,
      label: words.looks.buttons,
      selector: {
        select: {
          mode: "list",
          multiple: true,
          options: choicesOf(CHOICES.buttons, words.choices.buttons),
        },
      },
      change: (ticked) =>
        buttons.change(inOrder(CHOICES.buttons, ticked ?? undefined)),
    })}
    ${pick("show_buttons")}`;
};

// Spacing and separators

/** What the theme's spaces come to here. */
const themeSpacing = (element: HTMLElement): Required<SpacingConfig> => {
  const style = getComputedStyle(element);

  const read = (name: keyof typeof DEFAULT_SPACING) => {
    const [variable = ""] = /--[\w-]+/.exec(THEME_SPACING[name]) ?? [];

    const [, size] =
      /^\s*(\d+)px\s*$/.exec(style.getPropertyValue(variable)) ?? [];

    return size ? Number(size) : DEFAULT_SPACING[name];
  };

  return {
    between_notes: read("between_notes"),
    between_groups: read("between_groups"),
    inside_note: read("inside_note"),
    inside_card: read("inside_card"),
  };
};

const spacingSettings = (
  hass: HomeAssistant,
  part: Part<SpacingConfig>,
  names: readonly (keyof SpacingConfig)[],
  hint?: string
) =>
  names.map((name) =>
    setting(hass, {
      ...of(part, name),
      label: words.spacings[name],
      helper: name === "inside_card" ? hint : undefined,
      selector: slider(name),
    })
  );

const separatorSettings = (
  hass: HomeAssistant,
  part: Part<SeparatorsConfig>
) => {
  const color = of(part, "color");

  const toggle = (key: "between_notes" | "between_groups") =>
    setting(hass, {
      ...of(part, key),
      label: words.separators[key],
      selector: YES_OR_NO,
    });

  const pick = (key: "length" | "style") =>
    setting(hass, {
      ...of(part, key),
      label: words.separators[key],
      selector: dropdown<string>(CHOICES[key], words.choices[key]),
    });

  return html`<div>${toggle("between_notes")} ${toggle("between_groups")}</div>
    ${setting(hass, {
      ...of(part, "thickness"),
      label: words.separators.thickness,
      selector: slider("thickness"),
    })}
    ${colorSetting(
      hass,
      words.separators.color,
      {
        value: "divider",
        label: words.divider,
      },
      { ...color, usual: color.usual ?? undefined }
    )}
    <div class="pairs">${pick("length")} ${pick("style")}</div>`;
};

// For a card, and for a group

interface Owner<Config extends Parts> {
  hass: HomeAssistant;
  config: Config;
  save: (config: Config) => string | undefined;
}

type PartName = keyof Parts;

type PartOf<Name extends PartName> = NonNullable<Parts[Name]>;

/** A group keeps what's picked, also when the card has the same today. */
const partOf = <Config extends Parts, Name extends PartName>(
  { config: owner, save }: Owner<Config>,
  name: Name,
  {
    config,
    below,
    preset,
    order,
  }: {
    config: PartOf<Name>;
    /** What the card has, or the defaults of a card. */
    below: Required<PartOf<Name>>;
    /** Only of a group. */
    preset?: PartOf<Name>;
    order: readonly string[];
  }
): Part<PartOf<Name>> => {
  const usual = { ...below, ...setOnly(preset) };

  return {
    config,
    usual,
    set: (key, value) =>
      save(
        withPart(
          owner,
          name,
          withSetting(
            config,
            key,
            unless(value, preset ? setOnly(preset)[key] : usual[key]),
            KEYS[name]
          ),
          order
        )
      ),
    clear: (key) => {
      if (!preset) {
        return undefined;
      }

      return key in setOnly(preset) ? words.sameAsPreset : words.sameAsCard;
    },
  };
};

const SPACES = ["between_notes", "between_groups", "inside_note"] as const;

const spacesOf = (spacing: SpacingConfig, separators: SeparatorsConfig) =>
  words.spaces(
    spacing.between_notes ?? 0,
    Boolean(separators.between_notes || separators.between_groups)
  );

const isSet = (part: Parts[PartName]) => Object.keys(setOnly(part)).length > 0;

const looksOf = (look: LookConfig) =>
  Object.entries(words.looks).flatMap(([key, label]) =>
    key in setOnly(look) ? [label] : []
  );

const without = <Config extends object>(
  config: Config,
  names: readonly (keyof Config & string)[]
) =>
  names.reduce((rest, name) => withSetting(rest, name, undefined, []), config);

/** `element` is where the theme's spaces are read. */
export const cardSections = (
  owner: Owner<HomeNotesCardConfig>,
  element: HTMLElement
) => {
  const { hass, config, save } = owner;
  const look = config.look ?? {};
  const spacing = config.spacing ?? {};
  const separators = config.separators ?? {};
  const order = KEYS.card;
  const theme = themeSpacing(element);
  const bare = without(spacing, [...SPACES, "inside_card"]);

  return html`${panel(
    words.look,
    isSet(look) ? words.changed(looksOf(look)) : words.forCard,
    mdiPaletteOutline,
    lookSettings(
      hass,
      partOf(owner, "look", { config: look, below: DEFAULT_LOOK, order })
    )
  )}
  ${panel(
    words.spacing,
    spacesOf({ ...theme, ...setOnly(spacing) }, separators),
    mdiArrowExpandVertical,
    html`<p>${words.forCard}</p>
      <h4>${words.space}</h4>
      ${spacingSettings(
        hass,
        partOf(owner, "spacing", { config: spacing, below: theme, order }),
        [...SPACES, "inside_card"],
        config.card_opacity === 0 ? words.insideCardHint : undefined
      )}
      <ha-button
        appearance="plain"
        .disabled=${same(bare, spacing)}
        @click=${() => save(withPart(config, "spacing", bare, order))}
        >${words.themeSpaces}</ha-button
      >
      <h4>${words.lines}</h4>
      ${separatorSettings(
        hass,
        partOf(owner, "separators", {
          config: separators,
          below: DEFAULT_SEPARATORS,
          order,
        })
      )}`
  )}`;
};

export const groupSections = (
  owner: Owner<GroupConfig>,
  card: HomeNotesCardConfig,
  element: HTMLElement
) => {
  const { hass, config, save } = owner;
  const look = config.look ?? {};
  const spacing = config.spacing ?? {};
  const separators = config.separators ?? {};
  const order = KEYS.group;
  const preset = presetOf(config);

  const spaces = { ...themeSpacing(element), ...setOnly(card.spacing) };
  const lines = { ...DEFAULT_SEPARATORS, ...setOnly(card.separators) };

  const looks = looksOf({ ...setOnly(preset.look), ...setOnly(look) });

  return html`${panel(
    words.look,
    looks.length ? words.changed(looks) : words.sameAsCard,
    mdiPaletteOutline,
    html`<p>${words.likeCard}</p>
      ${setting(hass, {
        label: words.fields.look_wins,
        selector: YES_OR_NO,
        value: config.look_wins,
        usual: preset.look_wins ?? DEFAULT_GROUP.look_wins,
        change: (value) =>
          save(
            withSetting(
              config,
              "look_wins",
              unless(value, preset.look_wins ?? DEFAULT_GROUP.look_wins),
              order
            )
          ),
      })}
      ${lookSettings(
        hass,
        partOf(owner, "look", {
          config: look,
          below: { ...DEFAULT_LOOK, ...setOnly(card.look) },
          preset: preset.look ?? {},
          order,
        })
      )}`
  )}
  ${panel(
    words.spacing,
    isSet(spacing) || isSet(separators)
      ? spacesOf(
          { ...spaces, ...setOnly(spacing) },
          { ...lines, ...setOnly(separators) }
        )
      : words.sameAsCard,
    mdiArrowExpandVertical,
    html`<p>${words.likeCard}</p>
      <h4>${words.space}</h4>
      ${spacingSettings(
        hass,
        partOf(owner, "spacing", {
          config: spacing,
          below: spaces,
          preset: {},
          order,
        }),
        SPACES
      )}
      <h4>${words.lines}</h4>
      ${separatorSettings(
        hass,
        partOf(owner, "separators", {
          config: separators,
          below: lines,
          preset: {},
          order,
        })
      )}`
  )}`;
};
