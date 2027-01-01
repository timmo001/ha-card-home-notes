/**
 * The card: the notes of the board in their groups, what a person opened, and
 * what they asked to change.
 *
 * @module
 */
import { mdiChevronRight, mdiPlus } from "@mdi/js";
import { html, LitElement, nothing, type PropertyValues } from "lit";
import {
  customElement,
  property,
  query,
  queryAll,
  state,
} from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { repeat } from "lit/directives/repeat.js";
import { styleMap } from "lit/directives/style-map.js";
import { boardOf, type Board, type BoardState } from "../board/board";
import { nameOf, type Note } from "../board/note";
import { actionsFor, mayChange } from "../board/rights";
import "../editor/editor";
import { openForm } from "../form/open";
import { loadParts } from "../ha/load";
import {
  fire,
  isSample,
  usesOther,
  type HomeAssistant,
  type LovelaceGridOptions,
  type ServiceData,
  type SkeletonLoading,
} from "../ha/types";
import { placeNotes } from "../settings/groups";
import { autoIcon, drawingOf } from "../settings/look";
import { safeColor } from "../settings/safe";
import {
  readSettings,
  THEME_SPACING,
  type Group,
  type HomeNotesCardConfig,
  type Separators,
  type Settings,
  type SpacingConfig,
} from "../settings/settings";
import { WORDS } from "../words";
import { drawIcon, type HomeNotesNote, type NoteEvent } from "./note";
import { sampleNotes } from "./samples";
import { buttonStyle, cardStyle } from "./styles";
import { Times } from "./times";

/** Often enough for a minute that's counted down. */
const TICK = 10_000;

/** Then it's cleared, so the same words are read again the next time. */
const ANNOUNCED = 5_000;

/** How long the board may take to say what an action changed. */
const ANSWERED = 2_000;

/** Where the focus goes once a note has moved or gone. */
interface Follow {
  note: Note;
  /** The place of its group. */
  group: number;
  /** The notes drawn after it. */
  next: string[];
  /** Only a keyboard's focus scrolls the page to where it goes. */
  preventScroll: boolean;
  until: number;
}

const ADD_LINKS: Record<
  Exclude<BoardState, "loading" | "ready">,
  { href: string; label: string }
> = {
  missing: {
    href: "/_my_redirect/marketplace_repository?owner=timmo001&repository=ha-integration-home-notes&category=integration",
    label: WORDS.states.missingLink,
  },
  not_set_up: {
    href: "/_my_redirect/config_flow_start?domain=home_notes",
    label: WORDS.states.notSetUpLink,
  },
  stopped: {
    href: "/config/integrations/integration/home_notes",
    label: WORDS.states.stoppedLink,
  },
};

const [PLACEHOLDER] = sampleNotes(0);

const [PLAIN_GROUP] = readSettings({ type: "" }).groups;

const spacingStyle = (spacing: SpacingConfig) =>
  Object.fromEntries(
    Object.entries(spacing).map(([name, size]) => [
      `--${name.replace("_", "-")}`,
      `${size}px`,
    ])
  );

const THEME_SPACING_STYLE = Object.fromEntries(
  Object.entries(THEME_SPACING).map(([name, size]) => [
    `--${name.replace("_", "-")}`,
    size,
  ])
);

const lineStyle = ({ thickness, style, color }: Separators) => ({
  "--line-thickness": `${thickness}px`,
  "--line-style": style,
  "--line-color": safeColor(color) ?? "var(--divider-color)",
});

@customElement("home-notes-card")
export class HomeNotesCard extends LitElement {
  @property({ attribute: false, hasChanged: usesOther })
  public hass?: HomeAssistant;

  /** In the card editor, and on a dashboard that's being edited. */
  @property({ type: Boolean }) public preview = false;

  /** Hidden while it's empty, it still has to hear of the next note. */
  public readonly connectedWhileHidden = true;

  @state() private _settings?: Settings;

  @state() private _now = Date.now();

  @state() private _announcement = "";

  /** By the place of the group: whether a person opened or closed it. */
  @state() private _folds: ReadonlyMap<number, boolean> = new Map();

  /** The groups that show every note. */
  @state() private _whole: ReadonlySet<number> = new Set();

  /** The notes that show all of their text. */
  @state() private _long: ReadonlySet<string> = new Set();

  /** The note whose buttons show. */
  @state() private _pressed?: string;

  /** The note that's being changed. */
  @state() private _busy?: string;

  @queryAll("home-notes-note") private _notes!: NodeListOf<HomeNotesNote>;

  @queryAll("[data-group]") private _toggles!: NodeListOf<HTMLElement>;

  @query(".content") private _content?: HTMLElement;

  private _times?: Times;

  private _follow?: Follow;

  private _sample = false;

  private _samples: readonly Note[] = [];

  private _board?: Board;

  private _stopListening?: () => void;

  private _loading = false;

  /** Lets go of the skeleton, once the card has no way to tell it. */
  private _release?: () => void;

  private _ticking?: ReturnType<typeof setInterval>;

  private _announced?: ReturnType<typeof setTimeout>;

  public static async getConfigElement() {
    await loadParts();

    return document.createElement("home-notes-card-editor");
  }

  public static getStubConfig(): Partial<HomeNotesCardConfig> {
    return {};
  }

  public setConfig(config: HomeNotesCardConfig) {
    this._settings = readSettings(config);
  }

  public getCardSize() {
    const shown = this._placed()
      .map((notes, index) => {
        const group = this._settings?.groups[index];

        return group && !this._isClosed(group, index)
          ? Math.min(notes.length, group.limit)
          : Math.min(notes.length, 1);
      })
      .reduce((sum, count) => sum + count, 0);

    return 1 + Math.ceil(shown * 1.5);
  }

  public getGridOptions(): LovelaceGridOptions {
    return { columns: 12, rows: "auto", min_columns: 3 };
  }

  public override connectedCallback() {
    super.connectedCallback();
    this._sample = isSample(this);
    this._samples = this._sample ? sampleNotes(Date.now()) : [];
    this._now = Date.now();
    this._ticking = setInterval(() => {
      this._now = Date.now();
    }, TICK);
    this._listen();
  }

  public override disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._ticking);
    clearTimeout(this._announced);
    this._announcement = "";
    this._stopListening?.();
    this._stopListening = undefined;
    this._board = undefined;
    this._release?.();
    this._release = undefined;
    this._loading = false;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has("hass")) {
      this._times = this.hass && new Times(this.hass);
      this._listen();

      const before = changed.get("hass");
      const { config } = this.hass ?? {};

      // The integration may have come with either
      if (
        before &&
        config &&
        config !== before.config &&
        (config.state !== before.config.state ||
          config.components.length !== before.config.components.length)
      ) {
        this._board?.retry();
      }
    }
  }

  protected override updated() {
    const hidden = this._hides();

    if (this.hidden !== hidden) {
      this.hidden = hidden;
      fire(this, "card-visibility-changed", { value: !hidden });
    }

    this._tellLoading(
      this._settings !== undefined &&
        this.hass !== undefined &&
        this._state === "loading"
    );
    void this._keepFocus();
  }

  private _listen() {
    if (this._board || this._sample || !this.hass || !this.isConnected) {
      return;
    }

    this._board = boardOf(this.hass.connection);
    this._stopListening = this._board.listen(() => {
      this._now = Date.now();
      this._announce();
      this.requestUpdate();
    });
  }

  /** Only what's serious and new, so the board doesn't talk over anyone. */
  private _announce() {
    const fresh = this._placed()
      .flat()
      .filter((note) => this._board?.claim(note));

    if (fresh.length) {
      this._announcement = fresh
        .map((note) => WORDS.announce(note.level, nameOf(note)))
        .join(". ");

      clearTimeout(this._announced);
      this._announced = setTimeout(() => {
        this._announcement = "";
      }, ANNOUNCED);
    }
  }

  private get _state(): BoardState {
    if (this._sample) {
      return "ready";
    }

    const state = this._board?.state ?? "loading";

    // While it starts, the integration may still come
    return state !== "ready" && this.hass?.config.state !== "RUNNING"
      ? "loading"
      : state;
  }

  private _placed() {
    return placeNotes(
      this._sample ? this._samples : (this._board?.notes ?? []),
      this._settings?.groups ?? []
    );
  }

  /** Never while it's being edited: it couldn't be found again. */
  private _hides() {
    return (
      this._settings?.when_empty === "hide" &&
      !this.preview &&
      !this._sample &&
      this._state === "ready" &&
      this._placed().every((notes) => notes.length === 0)
    );
  }

  private _isClosed(group: Group, index: number) {
    return this._folds.get(index) ?? group.closed;
  }

  protected override render() {
    const settings = this._settings;

    if (!settings || !this.hass) {
      return nothing;
    }

    const { card_opacity: opacity } = settings;

    return html`<ha-card
      class=${classMap({
        translucent: opacity < 100,
        "hide-background": opacity === 0,
      })}
      style=${styleMap({
        "--card-opacity": `${opacity}%`,
        ...THEME_SPACING_STYLE,
        ...spacingStyle(settings.spacing),
      })}
    >
      ${
        settings.title
          ? html`<h1 class="card-header">${settings.title}</h1>`
          : nothing
      }
      <div class="content" tabindex="-1">
        ${
          this._state === "ready"
            ? this._renderBoard(settings, this._times ?? new Times(this.hass))
            : this._renderState(settings, this._state)
        }
      </div>
      <div class="announce" role="alert">${this._announcement}</div>
    </ha-card>`;
  }

  private _renderState(
    settings: Settings,
    boardState: Exclude<BoardState, "ready">
  ) {
    if (boardState === "loading") {
      return this._renderPlaceholder(settings);
    }

    const link = ADD_LINKS[boardState];

    const admin = this.hass?.user?.is_admin === true;

    return html`<ha-alert
      alert-type=${boardState === "stopped" ? "warning" : "info"}
    >
      ${WORDS.states[boardState]} ${admin ? nothing : WORDS.states.askAdmin}
      ${
        admin
          ? html`<a slot="action" href=${link.href}>${link.label}</a>`
          : nothing
      }
    </ha-alert>`;
  }

  /** A note to draw the skeleton from. It's never seen or read itself. */
  private _renderPlaceholder(settings: Settings) {
    return html`<div class="placeholder" aria-hidden="true">
      <home-notes-note
        .note=${PLACEHOLDER}
        .drawing=${drawingOf(PLACEHOLDER, PLAIN_GROUP, settings)}
      ></home-notes-note>
    </div>`;
  }

  /** Home Assistant draws its own skeleton over the card while it loads. */
  private _tellLoading(loading: boolean) {
    if (loading === this._loading) {
      return;
    }

    this._loading = loading;
    const detail: SkeletonLoading = { loading };
    fire(this, "skeleton-loading", detail);
    this._release = loading ? detail.release : undefined;
  }

  private _renderBoard(settings: Settings, times: Times) {
    const placed = this._placed();
    const lost = this._board?.lost === true;
    const empty = placed.every((notes) => notes.length === 0);

    // What's empty only shows when it has a text for that
    const shown = settings.groups.flatMap((group, index) =>
      placed[index].length || group.empty_text
        ? [{ group, index, notes: placed[index] }]
        : []
    );

    return html`
      ${
        lost
          ? html`<div class="state lost" role="status">
              ${WORDS.states.lost}
            </div>`
          : nothing
      }
      ${
        empty
          ? html`<div class="empty">
              <ha-icon
                aria-hidden="true"
                .icon=${settings.empty_icon}
              ></ha-icon>
              ${settings.empty_text}
            </div>`
          : html`<div>
              ${repeat(
                shown,
                ({ index }) => index,
                ({ group, index, notes }, place) => html`
                  ${place > 0 ? this._renderGap(group, true) : nothing}
                  ${this._renderGroup(settings, times, group, index, notes)}
                `
              )}
            </div>`
      }
      ${
        settings.write_note
          ? html`<div class="write">
              <button
                type="button"
                ?disabled=${lost}
                @click=${() => this._write()}
              >
                ${drawIcon({ path: mdiPlus })} ${WORDS.writeNote}
              </button>
            </div>`
          : nothing
      }
    `;
  }

  /** The space between two things, with a line in the middle of it. */
  private _renderGap(
    { separators, spacing }: Group,
    groups: boolean,
    allowLine = true
  ) {
    const line =
      allowLine &&
      (groups ? separators.between_groups : separators.between_notes);

    return html`<div
      aria-hidden="true"
      class=${classMap({
        gap: true,
        groups,
        line,
        [separators.length]: line,
      })}
      style=${styleMap({
        ...(line && lineStyle(separators)),
        ...(groups && spacingStyle(spacing)),
      })}
    ></div>`;
  }

  private _renderGroup(
    settings: Settings,
    times: Times,
    group: Group,
    index: number,
    notes: readonly Note[]
  ) {
    const closed = this._isClosed(group, index);

    const visible =
      this._whole.has(index) || notes.length <= group.limit
        ? notes
        : notes.slice(0, group.limit);

    const folds = group.closed || closed;

    return html`<div
      class="group"
      style=${styleMap(spacingStyle(group.spacing))}
    >
      ${this._renderGroupTitle(settings, group, index, notes, closed)}
      ${
        closed
          ? nothing
          : html`
              ${folds ? this._renderGap(group, false, false) : nothing}
              ${
                notes.length
                  ? html`<div role="list">
                      ${repeat(
                        visible,
                        ({ note_id }) => note_id,
                        (note, place) =>
                          html`<div role="listitem">
                            ${
                              place > 0
                                ? this._renderGap(group, false)
                                : nothing
                            }
                            ${this._renderNote(settings, times, group, note)}
                          </div>`
                      )}
                    </div>`
                  : html`<div class="empty">${group.empty_text}</div>`
              }
              ${
                notes.length > group.limit
                  ? html`<button
                      type="button"
                      class="text-button show-others"
                      aria-expanded=${this._whole.has(index)}
                      @click=${() => this._toggleWhole(index)}
                    >
                      ${
                        this._whole.has(index)
                          ? WORDS.showLess
                          : WORDS.showOthers(notes.length - group.limit)
                      }
                    </button>`
                  : nothing
              }
            `
      }
    </div>`;
  }

  /**
   * A group that starts closed is one box with its names, which stays above
   * the notes when it's open. Any other has a small title, if it shows one.
   */
  private _renderGroupTitle(
    settings: Settings,
    group: Group,
    index: number,
    notes: readonly Note[],
    closed: boolean
  ) {
    const title = group.title ?? WORDS.notes;
    const icon = group.icon ? { name: group.icon } : undefined;

    const toggle = () => {
      this._folds = new Map(this._folds).set(index, !closed);
    };

    const chevron = html`<ha-svg-icon
      class="chevron"
      aria-hidden="true"
      .path=${mdiChevronRight}
    ></ha-svg-icon>`;

    const small = !group.closed && !closed;

    if (small && !group.show_title) {
      return nothing;
    }

    const shows =
      group.closed_shows === "count"
        ? String(notes.length)
        : notes.map(
            (note, place) =>
              html`${place ? ", " : ""}<bdi>${nameOf(note)}</bdi>`
          );

    const box = group.look.box ?? settings.look.box ?? "filled";

    // One button for both, so the focus stays when it's opened or closed
    return html`<button
      type="button"
      class=${small ? "group-title" : `fold ${box}`}
      style=${styleMap({
        "--note-color":
          safeColor(group.look.color ?? settings.look.color) ??
          "var(--secondary-text-color)",
      })}
      data-group=${index}
      aria-expanded=${!closed}
      @click=${toggle}
    >
      ${
        icon || (notes.length && !small)
          ? drawIcon(icon ?? { path: autoIcon(notes[0]) })
          : nothing
      }
      ${
        small
          ? html`<bdi>${title}</bdi>`
          : html`<span class="names"
              ><b>${title}${closed && notes.length ? ":" : ""}</b> ${
                closed ? shows : nothing
              }</span
            >`
      }
      ${chevron}
    </button>`;
  }

  private _renderNote(
    settings: Settings,
    times: Times,
    group: Group,
    note: Note
  ) {
    const drawing = drawingOf(note, group, settings);

    const may =
      this._sample ||
      mayChange(note, this._board?.restricted === true, this.hass?.user);

    return html`<home-notes-note
      .note=${note}
      .drawing=${drawing}
      .times=${times}
      .now=${this._now}
      .actions=${may ? actionsFor(note, drawing.buttons) : []}
      .pressed=${this._pressed === note.note_id}
      .long=${this._long.has(note.note_id)}
      .disabled=${this._busy === note.note_id || this._board?.lost === true}
      @note-pressed=${(ev: NoteEvent) => this._pressedNote(note, ev.detail)}
    ></home-notes-note>`;
  }

  private _toggleWhole(index: number) {
    const whole = new Set(this._whole);

    if (!whole.delete(index)) {
      whole.add(index);
    }

    this._whole = whole;
  }

  private _toggleLong(id: string) {
    const long = new Set(this._long);

    if (!long.delete(id)) {
      long.add(id);
    }

    this._long = long;
  }

  private _pressedNote(note: Note, what: NoteEvent["detail"]) {
    switch (what) {
      case "press":
        this._pressed =
          this._pressed === note.note_id ? undefined : note.note_id;
        break;
      case "more":
        this._toggleLong(note.note_id);
        break;
      case "edit":
        this._write(note);
        break;
      case "remove":
        void this._remove(note);
        break;
      default:
        void this._change(note, "update_note", { status: what });
    }
  }

  private async _remove(note: Note) {
    if (this._sendsNothing) {
      return;
    }

    const follow = this._followOf(note);
    const helpers = await window.loadCardHelpers?.();

    // Until it has closed, nothing behind the question takes the focus
    const closed = new Promise((resolve) => {
      window.addEventListener("dialog-closed", resolve, { once: true });
    });

    const sure = await helpers?.showConfirmationDialog(this, {
      title: WORDS.remove.title,
      text: WORDS.remove.text(nameOf(note)),
      confirmText: WORDS.remove.confirm,
      dismissText: WORDS.remove.cancel,
      destructive: true,
    });

    if (sure) {
      await this._change(note, "remove_note", {}, follow, closed);
    }
  }

  private get _sendsNothing() {
    return this.preview || this._sample;
  }

  private _followOf(note: Note): Follow {
    const drawn = [...this._notes];
    const place = drawn.findIndex((one) => one.note.note_id === note.note_id);

    return {
      note,
      group: this._groupOf(note.note_id),
      next: drawn.slice(place + 1).map((one) => one.note.note_id),
      preventScroll: !drawn[place]?.renderRoot.querySelector(":focus-visible"),
      until: 0,
    };
  }

  private _groupOf(id: string) {
    return this._placed().findIndex((notes) =>
      notes.some(({ note_id }) => note_id === id)
    );
  }

  /**
   * To the same note where it is now, or to the next note, the button of its
   * group, and the card. Never away from where the person went meanwhile.
   */
  private async _keepFocus() {
    const follow = this._follow;

    if (!follow) {
      return;
    }

    const { note, group, next, preventScroll, until } = follow;

    const now = this._board?.notes.find(
      ({ note_id }) => note_id === note.note_id
    );

    if (now?.status === note.status && Date.now() < until) {
      return;
    }

    this._follow = undefined;

    const focused = this.shadowRoot?.activeElement;
    const drawn = [...this._notes];
    const itself = drawn.find((one) => one.note.note_id === note.note_id);

    if (
      focused ? focused !== itself : document.activeElement !== document.body
    ) {
      return;
    }

    for (const id of [note.note_id, ...next]) {
      const one = drawn.find((other) => other.note.note_id === id);
      await one?.updateComplete;
      one?.focus({ preventScroll });

      if (one && this.shadowRoot?.activeElement === one) {
        return;
      }
    }

    const button = [this._groupOf(note.note_id), group]
      .map((place) =>
        [...this._toggles].find((one) => one.dataset.group === String(place))
      )
      .find((one) => one !== undefined);

    (button ?? this._content)?.focus({ preventScroll });
  }

  private async _change(
    note: Note,
    action: string,
    data: ServiceData,
    follow = this._followOf(note),
    closed?: Promise<unknown>
  ) {
    if (this._sendsNothing || !this.hass || this._busy) {
      return;
    }

    this._busy = note.note_id;

    try {
      await this.hass.callService("home_notes", action, {
        note_id: note.note_id,
        ...data,
      });
      this._pressed = undefined;
    } catch {
      // Home Assistant shows the error itself
      return;
    } finally {
      this._busy = undefined;
    }

    await closed;
    this._follow = { ...follow, until: Date.now() + ANSWERED };
    this.requestUpdate();
  }

  private _write(note?: Note) {
    if (this._sendsNothing) {
      return;
    }

    const categories = new Set(
      (this._board?.notes ?? []).flatMap(({ category }) => category ?? [])
    );

    openForm(this, {
      note,
      categories: [...categories].sort(),
      board: this._board,
    });
  }

  static override styles = [buttonStyle, cardStyle];
}

declare global {
  interface HTMLElementTagNameMap {
    "home-notes-card": HomeNotesCard;
  }
}
