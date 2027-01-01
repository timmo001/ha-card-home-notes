/**
 * The notes of the home, kept up to date over the integration's subscription.
 * Every card on the page shares one board.
 *
 * @module
 */
import type { Connection } from "home-assistant-js-websocket";
import * as v from "valibot";
import { known, LEVELS, type BoardEvent, type Note } from "./note";

export type BoardState =
  /** Nothing has been heard yet. */
  | "loading"
  /** The integration isn't there. */
  | "missing"
  /** It's there, but nobody set it up. */
  | "not_set_up"
  /** It's set up, and isn't running now. */
  | "stopped"
  | "ready";

const isSerious = ({ status, level }: Note) =>
  status === "open" && (level === "error" || level === "warning");

type WholeBoard = Extract<BoardEvent, { event: "board" }>;

const stateOf = ({ ready, configured }: WholeBoard): BoardState => {
  if (ready) {
    return "ready";
  }

  return configured === false ? "not_set_up" : "stopped";
};

/** It also stops for a moment when it's reloaded, added or removed. */
const STOPPED = 1_000;

/** Home Assistant answers this for a command nobody registered. */
const UNKNOWN_COMMAND = v.object({ code: v.literal("unknown_command") });

/** What the board uses of the connection. */
interface BoardConnection {
  readonly connected: boolean;
  addEventListener(name: "ready" | "disconnected", listener: () => void): void;
  removeEventListener(
    name: "ready" | "disconnected",
    listener: () => void
  ): void;
  subscribeMessage(
    hear: (event: BoardEvent) => void,
    message: { type: string },
    options: { resubscribe: boolean }
  ): Promise<() => Promise<void>>;
  sendMessagePromise(message: {
    type: string;
    integration: string;
  }): Promise<object>;
}

export class Board {
  public state: BoardState = "loading";

  /** The connection is gone, so the notes may be out of date. */
  public lost = false;

  public restricted = false;

  private _notes = new Map<string, Note>();

  private _listeners = new Set<() => void>();

  /** How serious a note was when it was announced, by its place in `LEVELS`. */
  private _announced = new Map<string, number>();

  private _heard = false;

  /** Counts the subscriptions, so a late answer to an old one is ignored. */
  private _run = 0;

  private _unsubscribe?: () => Promise<void>;

  private _stopping?: ReturnType<typeof setTimeout>;

  public constructor(private _connection: BoardConnection) {}

  public get notes(): readonly Note[] {
    return [...this._notes.values()];
  }

  public listen(listener: () => void): () => void {
    this._listeners.add(listener);

    if (this._listeners.size === 1) {
      this._connection.addEventListener("ready", this._connected);
      this._connection.addEventListener("disconnected", this._disconnected);
      this.lost = !this._connection.connected;
      void this._subscribe();
    }

    return () => {
      if (this._listeners.delete(listener) && this._listeners.size === 0) {
        this._connection.removeEventListener("ready", this._connected);
        this._connection.removeEventListener(
          "disconnected",
          this._disconnected
        );
        this._stop();
      }
    };
  }

  /** Asks again, once the integration may have come. */
  public retry() {
    if (this._listeners.size && !this._unsubscribe && !this.lost) {
      void this._subscribe();
    }
  }

  /**
   * Whether this note still has to be announced. Only the first to ask is told
   * so, and again when the note opens again or gets more serious.
   */
  public claim(note: Note) {
    const rank = LEVELS.indexOf(note.level);
    const before = this._announced.get(note.note_id) ?? Infinity;

    if (!isSerious(note) || before <= rank) {
      return false;
    }

    this._announced.set(note.note_id, rank);

    return true;
  }

  private _connected = () => {
    this.lost = false;
    this._stop();
    void this._subscribe();
  };

  private _disconnected = () => {
    clearTimeout(this._stopping);
    this.lost = true;
    this._tell();
  };

  /**
   * Subscribes again by itself after a lost connection: the library would give
   * up when Home Assistant is back before the integration is.
   */
  private async _subscribe() {
    const run = ++this._run;

    try {
      const unsubscribe = await this._connection.subscribeMessage(
        (event) => {
          if (run === this._run) {
            this._hear(event);
          }
        },
        { type: "home_notes/subscribe" },
        { resubscribe: false }
      );

      if (run === this._run) {
        this._unsubscribe = unsubscribe;
      } else {
        await unsubscribe();
      }
    } catch (error) {
      if (run === this._run && v.is(UNKNOWN_COMMAND, error)) {
        await this._findOut(run);
      }
    }
  }

  private async _findOut(run: number) {
    const installed = await this._connection
      .sendMessagePromise({ type: "manifest/get", integration: "home_notes" })
      .then(
        () => true,
        () => false
      );

    if (run === this._run) {
      this.state = installed ? "not_set_up" : "missing";
      this._notes.clear();
      this._tell();
    }
  }

  private _stop() {
    clearTimeout(this._stopping);
    this._run += 1;
    // The connection may be gone, and the subscription with it
    this._unsubscribe?.().catch(() => undefined);
    this._unsubscribe = undefined;
  }

  private _hear(event: BoardEvent) {
    switch (event.event) {
      case "board":
        clearTimeout(this._stopping);

        if (stateOf(event) === "stopped") {
          this._stopping = setTimeout(() => {
            this._show(event);
            this._tell();
          }, STOPPED);

          return;
        }

        this._show(event);
        break;
      case "changed":
        this._keep(event.notes);
        break;
      case "removed":
        for (const id of event.note_ids) {
          this._notes.delete(id);
          this._announced.delete(id);
        }

        break;
      default:
        return;
    }

    this._tell();
  }

  private _show(event: WholeBoard) {
    this.state = stateOf(event);
    this.restricted = event.restricted;
    this._notes.clear();
    this._keep(event.notes);

    // What was there already isn't news
    if (!this._heard && event.ready) {
      this._heard = true;
      event.notes.forEach((note) => this.claim(note));
    }
  }

  private _keep(notes: readonly Note[]) {
    for (const sent of notes) {
      const note = known(sent);
      this._notes.set(note.note_id, note);

      if (!isSerious(note)) {
        this._announced.delete(note.note_id);
      }
    }
  }

  private _tell() {
    this._listeners.forEach((listener) => listener());
  }
}

const boards = new WeakMap<Connection, Board>();

export const boardOf = (connection: Connection) => {
  const board = boards.get(connection) ?? new Board(connection);
  boards.set(connection, board);

  return board;
};
