/**
 * One setting, in Home Assistant's own form.
 *
 * @module
 */
import { css, html, LitElement, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant } from "../ha/types";
import { same } from "./config";

interface Choice {
  value: string;
  label: string;
}

/** The ones of Home Assistant's selectors the editor uses. */
type Selector =
  | { boolean: object }
  | { text: object }
  | {
      icon: {
        /** Shown while none is picked, instead of what's usual. */
        placeholder?: string;
      };
    }
  | {
      number: {
        min: number;
        max: number;
        mode: "slider" | "box";
        unit_of_measurement?: string;
      };
    }
  | {
      ui_color: {
        default_color: string;
        extra_options: (Choice & { icon: string })[];
      };
    }
  | {
      select: {
        mode: "dropdown" | "list";
        multiple?: boolean;
        custom_value?: boolean;
        options: Choice[];
      };
    };

export type SettingValue = string | number | boolean | readonly string[];

export interface Setting<Value> {
  label: string;
  helper?: string;
  selector: Selector;
  /** What the config says. */
  value: Value | null | undefined;
  /** What it comes to when the config says nothing. */
  usual?: Value;
  /** Tells what's wrong with the value, when it can't be saved. */
  change: (value: Value | undefined) => string | undefined;
  /** What a button to clear the setting says. Without it, there's no button. */
  clear?: string;
}

const NAME = "setting";

/** These name only some of their controls, or none. */
const needsName = (selector: Selector) =>
  "number" in selector ||
  ("select" in selector && selector.select.multiple === true);

/** These show what's usual by themselves, as not set. */
const SHOW_USUAL = ["text", "number", "ui_color"];

@customElement("home-notes-setting")
export class HomeNotesSetting extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;

  @property({ attribute: false }) public setting!: Setting<SettingValue>;

  /**
   * What was entered here last. It can differ from what's saved: a default
   * isn't saved, and neither is what can't be right.
   */
  @state() private _entered?: {
    value: SettingValue | undefined;
    problem?: string;
  };

  /** What the config said after that. */
  private _after?: { value: SettingValue | undefined };

  private get _saved() {
    return this.setting.value ?? undefined;
  }

  protected override willUpdate() {
    // The editor is drawn before this is, so it has handed down what it saved
    this._after ??= { value: this._saved };

    // Changed from somewhere else since
    if (!same(this._after.value, this._saved)) {
      this._after = { value: this._saved };
      this._entered = undefined;
    }
  }

  protected override render() {
    const { label, helper, selector, usual, clear } = this.setting;
    const { value, problem } = this._entered ?? { value: this._saved };

    const showsUsual =
      SHOW_USUAL.some((name) => name in selector) ||
      ("icon" in selector && selector.icon.placeholder !== undefined);

    return html`<ha-form
        role=${needsName(selector) ? "group" : nothing}
        aria-label=${needsName(selector) ? label : nothing}
        .hass=${this.hass}
        .data=${{ [NAME]: showsUsual ? value : (value ?? usual) }}
        .schema=${[
          {
            name: NAME,
            // A dropdown always has a choice, so nothing clears it
            required: "select" in selector && !selector.select.multiple,
            default: usual,
            selector,
          },
        ]}
        .error=${problem ? { [NAME]: problem } : undefined}
        .computeError=${(text: string) => text}
        .computeLabel=${() => label}
        .computeHelper=${() => helper}
        @value-changed=${this._changed}
      ></ha-form>
      ${
        clear && this._saved !== undefined
          ? html`<ha-button
              size="s"
              appearance="plain"
              @click=${() => {
                this._enter(undefined);
                // The button goes, so the next Tab starts from here
                this.tabIndex = -1;
                this.focus();
              }}
              ><span class="unseen">${label}: </span>${clear}</ha-button
            >`
          : nothing
      }`;
  }

  private _changed = (
    ev: CustomEvent<{ value: { [NAME]?: SettingValue | null } }>
  ) => {
    ev.stopPropagation();

    const entered = ev.detail.value[NAME] ?? undefined;
    const value = entered === "" ? undefined : entered;

    if (!same(value, this._entered ? this._entered.value : this._saved)) {
      this._enter(value);
    }
  };

  private _enter(value: SettingValue | undefined) {
    const problem = this.setting.change(value);
    this._after = undefined;
    this._entered = { value, problem };
  }

  static override styles = css`
    :host {
      display: block;
      position: relative;
      min-width: 0;
      outline: none;
    }
    ha-button {
      margin-inline-start: calc(-1 * var(--ha-space-2, 8px));
    }
    .unseen {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `;
}

export const setting = <Value>(hass: HomeAssistant, one: Setting<Value>) =>
  html`<home-notes-setting .hass=${hass} .setting=${one}></home-notes-setting>`;

declare global {
  interface HTMLElementTagNameMap {
    "home-notes-setting": HomeNotesSetting;
  }
}
