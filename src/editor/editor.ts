/**
 * The card's editor: the list of groups, the page of one group, and the
 * settings of the card. Nothing is sent until someone changes something.
 *
 * @module
 */
import {
  mdiAlertOutline,
  mdiArrowLeft,
  mdiCheckCircleOutline,
  mdiDeleteOutline,
  mdiDragHorizontalVariant,
  mdiEyeOffOutline,
  mdiMessageTextOutline,
  mdiNoteMultipleOutline,
  mdiPencilOutline,
  mdiPlus,
  mdiProgressClock,
} from "@mdi/js";
import { html, LitElement, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { boardOf, type Board } from "../board/board";
import { fire, type HomeAssistant } from "../ha/types";
import { groupOf } from "../settings/groups";
import { safeIcon } from "../settings/safe";
import {
  CHOICES,
  DEFAULT_CARD,
  KEYS,
  RANGES,
  readSettings,
  type GroupConfig,
  type HomeNotesCardConfig,
  type PresetName,
} from "../settings/settings";
import { WORDS } from "../words";
import { groupsOf, moved, unless, withGroups, withSetting } from "./config";
import { describeGroup, groupSettings, nameOfGroup } from "./group";
import { cardSections, dropdown } from "./sections";
import { setting } from "./setting";
import { editorStyles } from "./styles";

const { editor: words } = WORDS;

const PRESET_ICONS: Record<PresetName, string> = {
  needs_attention: mdiAlertOutline,
  messages: mdiMessageTextOutline,
  happening_now: mdiProgressClock,
  done: mdiCheckCircleOutline,
  already_known: mdiEyeOffOutline,
};

@customElement("home-notes-card-editor")
export class HomeNotesCardEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @state() private _config?: HomeNotesCardConfig;

  /** The place of the group whose page is open. */
  @state() private _open?: number;

  /** Told to a screen reader, which doesn't see a group move. */
  @state() private _said = "";

  private _board?: Board;

  private _stopListening?: () => void;

  /** Throwing sends the person to the code editor. */
  public setConfig(config: HomeNotesCardConfig) {
    readSettings(config);
    this._config = config;
  }

  public override connectedCallback() {
    super.connectedCallback();
    // Listens again
    this.requestUpdate();
  }

  public override disconnectedCallback() {
    super.disconnectedCallback();
    this._stopListening?.();
    this._board = undefined;
  }

  protected override willUpdate() {
    if (!this._board && this.hass && this.isConnected) {
      this._board = boardOf(this.hass.connection);
      this._stopListening = this._board.listen(() => this.requestUpdate());
    }
  }

  protected override render() {
    const { hass, _config: config } = this;

    if (!hass || !config) {
      return nothing;
    }

    const group =
      this._open === undefined ? undefined : groupsOf(config)[this._open];

    return html`${
        group && this._open !== undefined
          ? this._renderGroup(hass, config, group, this._open)
          : this._renderCard(hass, config)
      }
      <div class="said" role="status">${this._said}</div>`;
  }

  /** Keeps what can't be right out of the config, and tells what's wrong. */
  private _save = (config: HomeNotesCardConfig) => {
    if (config === this._config) {
      return undefined;
    }

    try {
      readSettings(config);
    } catch (error) {
      // It shows at the setting, so it needn't say where that is
      return String(error).replace(/^.* must be /, "This must be ");
    }

    this._config = config;
    fire(this, "config-changed", { config });

    return undefined;
  };

  private _saveGroups(groups: readonly GroupConfig[]) {
    return this._config && this._save(withGroups(this._config, groups));
  }

  // The card

  private _renderCard(hass: HomeAssistant, config: HomeNotesCardConfig) {
    const defaults: HomeNotesCardConfig = {
      type: config.type,
      ...DEFAULT_CARD,
    };

    const of = <Key extends "title" | keyof typeof DEFAULT_CARD>(key: Key) => {
      const usual = defaults[key];

      return {
        label: words.card[key],
        value: config[key],
        usual,
        change: (value: HomeNotesCardConfig[Key] | undefined) =>
          this._save(withSetting(config, key, unless(value, usual), KEYS.card)),
      };
    };

    const whenEmpty = config.when_empty ?? DEFAULT_CARD.when_empty;

    return html`<section>
        <h3>${words.groups}</h3>
        <p>${words.groupsHint}</p>
        ${this._renderGroups(groupsOf(config))}
        <ha-button appearance="plain" class="add" @click=${this._add}>
          <ha-svg-icon slot="start" .path=${mdiPlus}></ha-svg-icon>
          ${words.add}
        </ha-button>
        ${this._renderCount(config)}
      </section>
      <section>
        ${setting(hass, { ...of("title"), selector: { text: {} } })}
        ${setting(hass, { ...of("write_note"), selector: { boolean: {} } })}
        ${setting(hass, {
          ...of("when_empty"),
          selector: dropdown(CHOICES.when_empty, words.choices.when_empty),
        })}
        ${
          whenEmpty === "text"
            ? html`<div class="pairs">
                ${setting(hass, {
                  ...of("empty_text"),
                  selector: { text: {} },
                })}
                ${setting(hass, {
                  ...of("empty_icon"),
                  selector: { icon: {} },
                })}
              </div>`
            : nothing
        }
        ${setting(hass, {
          ...of("card_opacity"),
          helper: words.card.opacityHint,
          selector: {
            number: {
              min: RANGES.card_opacity[0],
              max: RANGES.card_opacity[1],
              mode: "slider",
              unit_of_measurement: "%",
            },
          },
        })}
        ${cardSections({ hass, config, save: this._save }, this)}
      </section>`;
  }

  private _renderCount(config: HomeNotesCardConfig) {
    if (this._board?.state !== "ready") {
      return nothing;
    }

    const { groups } = readSettings(config);

    const count = this._board.notes.filter(
      (note) => groupOf(note, groups) === -1
    ).length;

    return count
      ? html`<ha-alert alert-type="info">${words.noneFit(count)}</ha-alert>`
      : html`<p>${words.allFit}</p>`;
  }

  private _renderGroups(groups: readonly GroupConfig[]) {
    if (!groups.length) {
      return html`<ha-alert alert-type="warning">${words.noGroups}</ha-alert>`;
    }

    return html`<ha-sortable
      handle-selector=".handle"
      draggable-selector=".group"
      @item-moved=${(
        ev: CustomEvent<{ oldIndex: number; newIndex: number }>
      ) => {
        ev.stopPropagation();
        this._move(ev.detail.oldIndex, ev.detail.newIndex);
      }}
    >
      <div class="groups" role="list">
        ${groups.map((group, index) => this._renderRow(group, index))}
      </div>
    </ha-sortable>`;
  }

  private _renderRow(group: GroupConfig, index: number) {
    const name = nameOfGroup(group, index);
    const icon = safeIcon(group.icon);

    return html`<div class="group" role="listitem">
      <div
        class="handle"
        role="button"
        tabindex="0"
        aria-label=${words.move(name)}
        title=${words.moveHint}
        @keydown=${(ev: KeyboardEvent) => this._keyDown(ev, index)}
      >
        <ha-svg-icon .path=${mdiDragHorizontalVariant}></ha-svg-icon>
      </div>
      <div class="about" @click=${() => this._openGroup(index)}>
        ${
          icon
            ? html`<ha-icon .icon=${icon}></ha-icon>`
            : html`<ha-svg-icon
                .path=${group.preset ? PRESET_ICONS[group.preset] : mdiNoteMultipleOutline}
              ></ha-svg-icon>`
        }
        <div class="names">
          <div>${name}</div>
          <div class="secondary">${describeGroup(group)}</div>
        </div>
      </div>
      <ha-icon-button
        class="edit"
        .label=${words.edit(name)}
        .path=${mdiPencilOutline}
        @click=${() => this._openGroup(index)}
      ></ha-icon-button>
      <ha-icon-button
        .label=${words.remove(name)}
        .path=${mdiDeleteOutline}
        @click=${() => this._remove(index, name)}
      ></ha-icon-button>
    </div>`;
  }

  // One group

  private _renderGroup(
    hass: HomeAssistant,
    card: HomeNotesCardConfig,
    config: GroupConfig,
    index: number
  ) {
    const groups = groupsOf(card);

    const categories = (this._board?.notes ?? []).flatMap(({ category }) =>
      category ? [category] : []
    );

    return html`<div class="top">
        <ha-icon-button
          class="back"
          .label=${words.back}
          .path=${mdiArrowLeft}
          @click=${this._close}
        ></ha-icon-button>
        <div class="names">
          <h2>${nameOfGroup(config, index)}</h2>
          <div class="secondary">${words.group}</div>
        </div>
      </div>
      ${groupSettings(
        {
          hass,
          config,
          card,
          categories,
          save: (changed) =>
            this._saveGroups(
              groups.map((group, at) => (at === index ? changed : group))
            ),
        },
        this
      )}
      <div class="buttons">
        <ha-button
          class="up"
          appearance="plain"
          .disabled=${index === 0}
          @click=${() => this._move(index, index - 1)}
          >${words.moveUp}</ha-button
        >
        <ha-button
          class="down"
          appearance="plain"
          .disabled=${index === groups.length - 1}
          @click=${() => this._move(index, index + 1)}
          >${words.moveDown}</ha-button
        >
        <ha-button appearance="plain" @click=${() => this._copy(index)}
          >${words.copy}</ha-button
        >
      </div>`;
  }

  // What's done to a group

  private _groups() {
    return this._config ? groupsOf(this._config) : [];
  }

  private _add = () => {
    const groups = this._groups();
    this._saveGroups([...groups, {}]);
    this._openGroup(groups.length);
  };

  private _copy(index: number) {
    const groups = this._groups();
    const copy = structuredClone(groups[index]);

    this._saveGroups([
      ...groups.slice(0, index + 1),
      copy,
      ...groups.slice(index + 1),
    ]);
    this._openGroup(index + 1);
    this._said = words.copied(nameOfGroup(copy, index));
  }

  private _remove(index: number, name: string) {
    const groups = this._groups();
    this._saveGroups(groups.filter((_, at) => at !== index));
    this._said = words.removed(name);
    const next = Math.min(index, groups.length - 2);
    this._focus(next < 0 ? ".add" : `.group:nth-child(${next + 1}) .edit`);
  }

  private _keyDown(ev: KeyboardEvent, index: number) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[ev.key];

    if (step === undefined || ev.ctrlKey || ev.metaKey || ev.altKey) {
      return;
    }

    ev.preventDefault();
    this._move(index, index + step);
  }

  private _move(from: number, to: number) {
    const groups = this._groups();

    if (from === to || to < 0 || to >= groups.length) {
      return;
    }

    this._saveGroups(moved(groups, from, to));
    this._said = words.moved(
      nameOfGroup(groups[from], from),
      to + 1,
      groups.length
    );

    if (this._open === undefined) {
      this._focus(`.group:nth-child(${to + 1}) .handle`);
    } else {
      this._open = to;

      // At either end, the button that was pressed is turned off
      if (to === 0 || to === groups.length - 1) {
        this._focus(to === 0 ? ".down" : ".up");
      }
    }
  }

  // Between the pages

  private _openGroup(index: number) {
    this._open = index;
    this._said = "";
    this._focus(".back", true);
  }

  private _close = () => {
    const index = this._open ?? 0;
    this._open = undefined;
    this._said = "";
    this._focus(`.group:nth-child(${index + 1}) .edit`);
  };

  /**
   * In the next frame, as Home Assistant's buttons draw themselves after this.
   * The page before may have been scrolled down.
   */
  private _focus(selector: string, top = false) {
    requestAnimationFrame(() => {
      const element = this.renderRoot.querySelector(selector);

      if (top) {
        element?.scrollIntoView({ block: "center" });
      }

      if (element instanceof HTMLElement) {
        element.focus();
      }
    });
  }

  static override styles = editorStyles;
}

declare global {
  interface HTMLElementTagNameMap {
    "home-notes-card-editor": HomeNotesCardEditor;
  }
}
