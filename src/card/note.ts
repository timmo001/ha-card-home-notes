/**
 * One note, in a box that looks like Home Assistant's `ha-alert`. What it's
 * called, what it says and what can be done with it come from the card; it
 * only says what was pressed.
 *
 * @module
 */
import {
  mdiCheck,
  mdiEyeOffOutline,
  mdiPencil,
  mdiRestore,
  mdiTrashCanOutline,
} from "@mdi/js";
import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { styleMap } from "lit/directives/style-map.js";
import { nameOf, percentageOf, type Note } from "../board/note";
import type { NoteAction } from "../board/rights";
import "../ha/person";
import type { Icon, NoteDrawing } from "../settings/look";
import { safeLink } from "../settings/safe";
import { WORDS } from "../words";
import { buttonStyle } from "./styles";
import { Times } from "./times";

const ACTION_ICONS: Record<NoteAction, string> = {
  known: mdiEyeOffOutline,
  open: mdiRestore,
  done: mdiCheck,
  remove: mdiTrashCanOutline,
  edit: mdiPencil,
};

/** More blocks than this can't be told apart. */
const MOST_BLOCKS = 20;

export type NoteEvent = CustomEvent<NoteAction | "press" | "more">;

/** The card works these out anew each time, mostly to the same. */
const saysOther = <Value extends NoteDrawing | readonly NoteAction[]>(
  now: Value,
  before: Value | undefined
) => JSON.stringify(now) !== JSON.stringify(before);

export const drawIcon = (icon: Icon) =>
  "name" in icon
    ? html`<ha-icon aria-hidden="true" .icon=${icon.name}></ha-icon>`
    : html`<ha-svg-icon aria-hidden="true" .path=${icon.path}></ha-svg-icon>`;

@customElement("home-notes-note")
export class HomeNotesNote extends LitElement {
  @property({ attribute: false }) public note!: Note;

  @property({ attribute: false, hasChanged: saysOther })
  public drawing!: NoteDrawing;

  @property({ attribute: false }) public times!: Times;

  @property({ attribute: false }) public now = 0;

  /** What the person may do with it. */
  @property({ attribute: false, hasChanged: saysOther })
  public actions: readonly NoteAction[] = [];

  /** Its buttons show. */
  @property({ type: Boolean }) public pressed = false;

  /** All of its text shows. */
  @property({ type: Boolean }) public long = false;

  @property({ type: Boolean }) public disabled = false;

  /** There's more text than its lines have room for. */
  @state() private _cut = false;

  @query(".text") private _text?: HTMLElement;

  @query("button:not(:disabled), a") private _control?: HTMLElement;

  private _resized = new ResizeObserver(() => this._measure());

  public override connectedCallback() {
    super.connectedCallback();
    this._resized.observe(this);
  }

  public override disconnectedCallback() {
    super.disconnectedCallback();
    this._resized.disconnect();
  }

  /** On the note itself, or on the first thing in it that takes the focus. */
  public override focus(options?: FocusOptions) {
    this._control?.focus(options);
  }

  protected override updated(changed: PropertyValues<this>) {
    // The size is watched already
    if (changed.has("note") || changed.has("drawing") || changed.has("long")) {
      this._measure();
    }
  }

  protected override render() {
    const { note, drawing } = this;

    const presses =
      this.actions.length > 0 && drawing.show_buttons === "pressed";

    const shown = this.actions.length > 0 && (!presses || this.pressed);

    return html`<div
      class=${classMap({
        note: true,
        [drawing.box]: true,
        pressed: presses && this.pressed,
      })}
      style=${styleMap({ "--note-color": drawing.color })}
    >
      ${
        presses
          ? html`<button
              type="button"
              class="press"
              aria-label=${nameOf(note)}
              aria-expanded=${this.pressed}
              @click=${() => this._say("press")}
            ></button>`
          : nothing
      }
      ${this._renderLead()}
      <div class="body">
        ${
          drawing.title && note.title
            ? html`<div class="title" dir="auto">${note.title}</div>`
            : nothing
        }
        ${this._renderText()} ${this._renderProgress()} ${this._renderEnd()}
        ${this._renderMeta()} ${this._renderLink()}
        ${
          shown
            ? html`<div class="actions">
                ${this.actions.map(
                  (action) =>
                    html`<button
                      type="button"
                      class="action"
                      ?disabled=${this.disabled}
                      @click=${() => this._say(action)}
                    >
                      ${drawIcon({ path: ACTION_ICONS[action] })}
                      ${WORDS.actions[action]}
                    </button>`
                )}
              </div>`
            : nothing
        }
      </div>
    </div>`;
  }

  private _say(what: NoteEvent["detail"]) {
    this.dispatchEvent(new CustomEvent("note-pressed", { detail: what }));
  }

  /** The person of a note, unless something else sent it. */
  private get _person() {
    return this.note.source ? null : this.note.sender;
  }

  private _renderLead() {
    const person = this._person;

    if (this.drawing.sender === "picture" && person) {
      return html`<home-notes-person
        class="lead"
        .userId=${person.user_id}
        .name=${person.name ?? ""}
      ></home-notes-person>`;
    }

    return this.drawing.icon
      ? html`<div class="lead icon">${drawIcon(this.drawing.icon)}</div>`
      : nothing;
  }

  private _renderText() {
    const { message } = this.note;
    const { text_lines: lines } = this.drawing;

    if (!message) {
      return nothing;
    }

    const limited = lines !== "all" && !this.long;

    return html`${
      lines === 0 && !this.long
        ? nothing
        : html`<div
            class=${classMap({ text: true, limited })}
            dir="auto"
            style=${styleMap({ "--lines": limited ? String(lines) : null })}
            .textContent=${message}
          ></div>`
    }${
      lines !== "all" && (lines === 0 || this._cut || this.long)
        ? html`<button
            type="button"
            class="text-button more"
            aria-expanded=${this.long}
            @click=${() => this._say("more")}
          >
            ${this.long ? WORDS.showLess : WORDS.showMore}
          </button>`
        : nothing
    }`;
  }

  /** Nothing is cut while all of it shows, and then it stays as it was. */
  private _measure() {
    if (this._text && !this.long) {
      this._cut = this._text.scrollHeight > this._text.clientHeight + 1;
    }
  }

  private _renderProgress() {
    const { note, drawing } = this;
    const percentage = percentageOf(note);

    if (
      note.type !== "progress" ||
      note.status === "done" ||
      percentage === undefined
    ) {
      return nothing;
    }

    return html`<div class="progress">
      <div
        class=${drawing.progress}
        role="progressbar"
        aria-label=${nameOf(note) || WORDS.progress}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow=${percentage}
      >
        ${
          drawing.progress === "blocks"
            ? this._renderBlocks(percentage)
            : html`<div style=${styleMap({ width: `${percentage}%` })}></div>`
        }
      </div>
      ${
        drawing.percentage
          ? html`<span aria-hidden="true">${percentage}%</span>`
          : nothing
      }
    </div>`;
  }

  /** One for each step when it counts a few, like 3 of 5. */
  private _renderBlocks(percentage: number) {
    const steps = this.note.progress_max;

    const counts =
      steps !== null &&
      Number.isInteger(steps) &&
      steps > 1 &&
      steps <= MOST_BLOCKS;

    const count = counts ? steps : 10;
    const full = Math.floor((percentage / 100) * count + 0.05);

    return Array.from(
      { length: count },
      (_, index) => html`<div class=${index < full ? "full" : nothing}></div>`
    );
  }

  private _renderEnd() {
    const line = this._end();

    return line ? html`<div dir="auto">${line}</div>` : nothing;
  }

  private _end() {
    const { note, drawing, times, now } = this;

    if (note.status === "done") {
      const done = Date.parse(note.done_at ?? note.updated);

      return drawing.finish_time
        ? WORDS.doneAt(times.when(done, now), times.isToday(done, now))
        : undefined;
    }

    if (note.type !== "progress" || !note.ends_at) {
      return undefined;
    }

    const ends = Date.parse(note.ends_at);
    const when = times.when(ends, now);
    const today = times.isToday(ends, now);

    if (ends <= now) {
      return drawing.finish_time || drawing.time_left
        ? WORDS.wasDue(when, today)
        : undefined;
    }

    const left = drawing.time_left ? Times.span(now, ends) : undefined;

    if (drawing.finish_time) {
      return WORDS.finishes(when, today, left);
    }

    return left && WORDS.left(left);
  }

  private _renderMeta() {
    const { note, drawing, times, now } = this;

    const sender = note.source
      ? WORDS.from(note.source)
      : (note.sender?.name ?? "");

    const at = Date.parse(note.updated);

    const parts = [
      drawing.sender === "hidden" ? "" : sender,
      drawing.time === "relative" ? WORDS.ago(Times.since(at, now)) : "",
      drawing.time === "clock" ? times.when(at, now) : "",
    ].filter(Boolean);

    return parts.length
      ? html`<div class="meta">
          ${parts.map((part, place) => html`${place ? " · " : ""}<bdi>${part}</bdi>`)}
        </div>`
      : nothing;
  }

  private _renderLink() {
    const link = safeLink(this.note.link);

    if (!link || this.drawing.link === "hidden") {
      return nothing;
    }

    return html`<a
      class=${this.drawing.link === "button" ? "action" : "link"}
      href=${link.href}
      target=${link.away ? "_blank" : nothing}
      rel=${link.away ? "noopener noreferrer" : nothing}
      aria-label=${this.note.link_label ? nothing : WORDS.openNamed(nameOf(this.note))}
      >${this.note.link_label || WORDS.openLink}</a
    >`;
  }

  static override styles = [
    buttonStyle,
    css`
      :host {
        display: block;
      }
      .note {
        position: relative;
        display: flex;
        gap: var(--ha-space-2, 8px);
        padding: var(--inside-note);
        border-radius: var(--ha-border-radius-sm, 4px);
        color: var(--primary-text-color);
        font-size: var(--ha-font-size-m, 14px);
        line-height: normal;
      }
      .note::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background: var(--note-color);
        opacity: 0.12;
        pointer-events: none;
      }
      .outlined::after {
        border: 1px solid var(--note-color);
        background: none;
        opacity: 0.6;
      }
      .plain::after {
        display: none;
      }
      .pressed {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
      }
      .press {
        position: absolute;
        inset: 0;
        border-radius: inherit;
      }
      .lead {
        flex: none;
        width: 24px;
        height: 24px;
      }
      .icon {
        color: var(--note-color);
      }
      .body {
        flex: 1;
        min-width: 0;
        margin-inline-end: var(--ha-space-2, 8px);
        overflow-wrap: anywhere;
      }
      /* In its own direction, and still beside the icon */
      [dir="auto"] {
        text-align: -webkit-match-parent;
        text-align: match-parent;
      }
      .title {
        margin-top: 2px;
        font-weight: var(--ha-font-weight-bold, 700);
      }
      .text {
        white-space: pre-line;
      }
      .limited {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: var(--lines);
      }
      .more,
      .link {
        position: relative;
        z-index: 1;
        color: var(--primary-color);
        text-decoration: underline;
      }
      .link {
        display: inline-block;
        border-radius: 2px;
      }
      @media (pointer: coarse) {
        /* More to press, without moving anything or reaching out of the note */
        .more::before,
        .link::before {
          content: "";
          position: absolute;
          inset-inline-start: 0;
          width: max(100%, 40px);
        }
        .more {
          /* Over a link that has no room beside it and is on the next line */
          z-index: 2;
        }
        .more::before {
          top: -24px;
          bottom: 0;
        }
        .link::before {
          top: -16px;
          bottom: calc(-1 * min(8px, var(--inside-note)));
        }
        .more:first-child::before,
        .link:first-child::before {
          top: calc(-1 * min(8px, var(--inside-note)));
          bottom: -16px;
        }
      }
      .progress {
        display: flex;
        align-items: center;
        gap: var(--ha-space-2, 8px);
        margin: 5px 0 3px;
      }
      .bar,
      .blocks {
        flex: 1;
        display: flex;
        height: 6px;
      }
      .bar,
      .blocks > * {
        overflow: hidden;
        border-radius: 3px;
        background: color-mix(in srgb, var(--note-color) 25%, transparent);
      }
      .bar > * {
        border-radius: 3px;
        background: var(--note-color);
        transition: width var(--ha-animation-duration-normal, 250ms);
      }
      .blocks {
        gap: 3px;
        height: 8px;
      }
      .blocks > * {
        flex: 1;
        border-radius: 2px;
      }
      .blocks > .full {
        background: var(--note-color);
      }
      .meta {
        margin-top: 2px;
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s, 12px);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: var(--ha-space-2, 8px);
      }
      a.action {
        width: fit-content;
        margin-top: 6px;
        padding-inline-start: 10px;
      }
      @media (prefers-reduced-motion: reduce) {
        .bar > * {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        .note {
          border: 1px solid CanvasText;
        }
        .bar,
        .blocks > * {
          border: 1px solid CanvasText;
        }
        .bar > *,
        .blocks > .full {
          background: Highlight;
          forced-color-adjust: none;
        }
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    "home-notes-note": HomeNotesNote;
  }

  interface HTMLElementEventMap {
    "note-pressed": NoteEvent;
  }
}
