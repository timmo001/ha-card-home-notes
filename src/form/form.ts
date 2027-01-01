/**
 * The form to write a note or edit one, out of Home Assistant's own parts.
 *
 * @module
 */
import { mdiPaletteOutline } from "@mdi/js";
import { css, html, LitElement, nothing } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import * as v from "valibot";
import { LEVELS, TYPES } from "../board/note";
import { Times } from "../card/times";
import { fire, type HomeAssistant } from "../ha/types";
import { WORDS } from "../words";
import {
  categoryOf,
  changedNoteData,
  formDataOf,
  lengthOf,
  LENGTHS,
  newNoteData,
  newFormData,
  problemsOf,
  untilsAt,
  withUntil,
  type FormData,
  type Problem,
} from "./fields";
import type { FormParams } from "./open";

const { form: words } = WORDS;

/** The ones of Home Assistant's selectors the form uses. */
type Selector =
  | { button_toggle: { options: Choice[] } }
  | {
      select: {
        mode: "dropdown" | "box";
        box_max_columns?: number;
        custom_value?: boolean;
        options: readonly (Choice | string)[];
      };
    }
  | { text: { multiline?: boolean } }
  | { number: { min: number; max: number; step?: "any"; mode: "slider" } }
  | { datetime: object }
  | { icon: object }
  | { ui_color: object };

interface Choice {
  value: string;
  label: string;
}

interface Field {
  name: string;
  required?: boolean;
  selector: Selector;
}

interface Section {
  name: string;
  type: "expandable" | "grid";
  flatten: true;
  title?: string;
  iconPath?: string;
  schema: Field[];
}

const pick = (name: string, options: Choice[]): Field => ({
  name,
  required: true,
  selector: { select: { mode: "dropdown", options } },
});

const progressFields = (max: number): Field[] => [
  {
    name: "progress",
    selector: {
      number: {
        min: 0,
        max,
        step: Number.isInteger(max) ? undefined : "any",
        mode: "slider",
      },
    },
  },
  { name: "ends", selector: { datetime: {} } },
];

const EXPIRES_FIELD: Field = {
  name: "expires",
  required: true,
  selector: { datetime: {} },
};

const schemaOf = (
  data: FormData,
  categories: readonly string[],
  times: Times,
  now: number
): (Field | Section)[] => [
  {
    name: "type",
    required: true,
    selector: {
      button_toggle: {
        options: TYPES.map((value) => ({ value, label: words.types[value] })),
      },
    },
  },
  pick(
    "level",
    LEVELS.map((value) => ({ value, label: words.levels[value] }))
  ),
  { name: "title", selector: { text: {} } },
  { name: "message", selector: { text: { multiline: true } } },
  ...(data.type === "progress" ? progressFields(data.progress_max || 100) : []),
  {
    name: "until",
    selector: {
      select: {
        mode: "box",
        box_max_columns: 2,
        options: untilsAt(times, now).map((value) => ({
          value,
          label: words.untils[value],
        })),
      },
    },
  },
  ...(data.until === "none" ? [] : [EXPIRES_FIELD]),
  {
    name: "category",
    selector: {
      select: { mode: "dropdown", custom_value: true, options: categories },
    },
  },
  { name: "link", selector: { text: {} } },
  {
    name: "look",
    type: "expandable",
    flatten: true,
    title: words.look,
    iconPath: mdiPaletteOutline,
    schema: [
      { name: "icon", selector: { icon: {} } },
      { name: "color", selector: { ui_color: {} } },
    ],
  },
];

const LABELS = new Map(
  Object.entries({
    type: words.type,
    level: words.level,
    title: words.title,
    message: words.message,
    until: words.until,
    expires: words.expires,
    progress: words.progress,
    ends: words.ends,
    category: words.category,
    link: words.link,
    icon: words.icon,
    color: words.color,
  })
);

/** What Home Assistant says when an action fails. */
const FAILURE = v.object({ message: v.pipe(v.string(), v.nonEmpty()) });

/** The first thing in it that's typed in or pressed, inside its own parts too. */
const controlIn = (element: Element): HTMLElement | undefined => {
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLButtonElement
  ) {
    return element;
  }

  for (const child of [
    ...(element.shadowRoot?.children ?? []),
    ...element.children,
  ]) {
    const control = controlIn(child);

    if (control) {
      return control;
    }
  }

  return undefined;
};

@customElement("home-notes-form")
export class HomeNotesForm extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @state() private _params?: FormParams;

  @state() private _open = false;

  @state() private _data!: FormData;

  /** Problems only show once it was tried to send. */
  @state() private _tried = false;

  @state() private _sending = false;

  @state() private _error?: string;

  /** The note was removed while it was edited, so it can only be sent anew. */
  @state() private _gone = false;

  @query("ha-form") private _form?: LitElement;

  private _stopListening?: () => void;

  /** It was opened, and hasn't been shown yet. */
  private _fresh = false;

  private _before!: FormData;

  /** Called by Home Assistant, which also gives it `hass`. */
  public showDialog(params: FormParams) {
    if (!this.hass) {
      return;
    }

    const times = new Times(this.hass);
    this._params = params;
    this._before = params.note
      ? formDataOf(params.note, times)
      : newFormData(times, Date.now());
    this._data = this._before;
    this._tried = false;
    this._sending = false;
    this._error = undefined;
    this._gone = false;
    this._open = true;
    this._fresh = true;

    const { note, board } = params;
    this._stopListening?.();

    this._stopListening =
      note &&
      board?.listen(() => {
        this._gone =
          board.state === "ready" &&
          board.notes.every(({ note_id }) => note_id !== note.note_id);
      });
  }

  public closeDialog() {
    this._open = false;

    return true;
  }

  protected override render() {
    if (!this._params || !this.hass) {
      return nothing;
    }

    const { note, categories } = this._params;
    const times = new Times(this.hass);
    const now = Date.now();

    return html`<ha-adaptive-dialog
      .open=${this._open}
      header-title=${note ? words.edit : words.write}
      prevent-scrim-close
      @after-show=${this._shown}
      @closed=${this._closed}
    >
      ${
        this._gone
          ? html`<ha-alert alert-type="warning">${words.gone}</ha-alert>`
          : nothing
      }
      ${
        this._error
          ? html`<ha-alert alert-type="error">${this._error}</ha-alert>`
          : nothing
      }
      <ha-form
        autofocus
        .hass=${this.hass}
        .data=${this._data}
        .schema=${schemaOf(this._data, categories, times, now)}
        .error=${this._tried ? problemsOf(this._data, times, now) : undefined}
        .disabled=${this._sending}
        .computeLabel=${({ name }: { name: string }) => LABELS.get(name) ?? ""}
        .computeHelper=${this._helper}
        .computeError=${this._problem}
        @value-changed=${this._changed}
      ></ha-form>
      <ha-dialog-footer slot="footer">
        <ha-button
          slot="secondaryAction"
          appearance="plain"
          .disabled=${this._sending}
          @click=${() => this.closeDialog()}
        >
          ${words.cancel}
        </ha-button>
        <ha-button
          slot="primaryAction"
          .loading=${this._sending}
          @click=${this._send}
        >
          ${this._gone ? words.sendAgain : note ? words.save : words.send}
        </ha-button>
      </ha-dialog-footer>
    </ha-adaptive-dialog>`;
  }

  private _problem = (problem: Problem, { name }: { name?: string }) => {
    if (problem !== "tooLong") {
      return words.errors[problem];
    }

    return name === "title" || name === "message" || name === "category"
      ? words.errors.tooLong(LENGTHS[name], lengthOf(this._data, name))
      : "";
  };

  private _helper = ({ name }: { name: string }) => {
    switch (name) {
      case "category": {
        const { category } = this._data;
        const sent = categoryOf(category);

        return category && category !== sent
          ? words.helpers.becomes(sent)
          : words.helpers.category;
      }

      case "link":
        return words.helpers.link;

      case "progress":
        return this._data.progress_max
          ? words.helpers.progress(
              this._data.progress ?? 0,
              this._data.progress_max
            )
          : undefined;
      default:
        return undefined;
    }
  };

  private _changed = (ev: CustomEvent<{ value: FormData }>) => {
    ev.stopPropagation();

    if (this.hass) {
      this._data = withUntil(
        this._data,
        ev.detail.value,
        new Times(this.hass),
        Date.now()
      );
    }
  };

  private _closed = () => {
    this._open = false;
    this._params = undefined;
    this._stopListening?.();
    this._stopListening = undefined;
    fire(this, "dialog-closed", { dialog: this.localName });
  };

  /**
   * To the first of these fields, as Home Assistant's form can only focus the
   * first of its own.
   */
  private async _focusField(names: readonly string[]) {
    await this.updateComplete;

    await this._form?.updateComplete;

    const field = [
      ...(this._form?.shadowRoot?.querySelectorAll("ha-selector") ?? []),
    ].find(({ name }) => names.includes(name));

    // What's wrong is said above the field
    field?.scrollIntoView({ block: "center" });
    (field && controlIn(field))?.focus({ preventScroll: true });
  }

  /** The first field is a row of buttons, which doesn't take the focus. */
  private _shown = () => {
    // A list that opens in the form says so too
    if (this._fresh) {
      this._fresh = false;
      void this._focusField(["title"]);
    }
  };

  private _send = async () => {
    if (!this.hass || !this._params || this._sending) {
      return;
    }

    const note = this._gone ? undefined : this._params.note;
    const times = new Times(this.hass);
    this._tried = true;

    const problems = Object.keys(problemsOf(this._data, times, Date.now()));

    if (problems.length) {
      await this._focusField(
        problems.map((name) => (name === "base" ? "title" : name))
      );

      return;
    }

    const data = note
      ? changedNoteData(this._before, this._data, times)
      : newNoteData(this._data, times);

    if (note && !Object.keys(data).length) {
      this.closeDialog();

      return;
    }

    this._sending = true;
    this._error = undefined;

    try {
      // The error shows in the form, which stays open with what was written
      await this.hass.callService(
        "home_notes",
        note ? "update_note" : "add_note",
        note ? { note_id: note.note_id, ...data } : data,
        undefined,
        false
      );
      this.closeDialog();
    } catch (error) {
      // It went just before, which the form says by itself
      if (!note || !this._gone) {
        this._error = v.is(FAILURE, error) ? error.message : words.failed;
      }
    } finally {
      this._sending = false;
    }
  };

  static override styles = css`
    ha-alert {
      display: block;
      margin-bottom: var(--ha-space-4, 16px);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "home-notes-form": HomeNotesForm;
    /** A field of Home Assistant's form. */
    "ha-selector": HTMLElement & { name: string };
  }
}
