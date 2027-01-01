import { beforeEach, expect, it, vi } from "vitest";
import { Board, type BoardState } from "./board";
import type { BoardEvent, Note } from "./note";
import { aNote } from "./note.fixture";

type Hear = (event: BoardEvent) => void;

const subscribed: Hear[] = [];
const events = new Map<string, () => void>();

const connection = {
  connected: true,
  addEventListener: (name: string, listener: () => void) =>
    events.set(name, listener),
  removeEventListener: (name: string) => events.delete(name),
  subscribeMessage: vi.fn(),
  sendMessagePromise: vi.fn(),
};

const unsubscribe = vi.fn(() => Promise.resolve());

const aBoard = () => {
  const board = new Board(connection);
  board.listen(() => undefined);

  return board;
};

const sends = (notes: Note[]): BoardEvent => ({
  event: "board",
  ready: true,
  restricted: false,
  notes,
});

const stops = (configured: boolean | undefined): BoardEvent => ({
  event: "board",
  ready: false,
  configured,
  restricted: false,
  notes: [],
});

const settled = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  vi.useRealTimers();
  subscribed.length = 0;
  events.clear();
  unsubscribe.mockClear();
  connection.sendMessagePromise.mockReset();
  connection.subscribeMessage.mockReset().mockImplementation((hear: Hear) => {
    subscribed.push(hear);

    return Promise.resolve(unsubscribe);
  });
});

it("keeps the notes as they're added, changed and removed", () => {
  const board = aBoard();
  subscribed[0](sends([aNote({ note_id: "a" }), aNote({ note_id: "b" })]));
  subscribed[0]({
    event: "changed",
    notes: [aNote({ note_id: "b", title: "New" }), aNote({ note_id: "c" })],
  });
  subscribed[0]({ event: "removed", note_ids: ["a"] });

  expect(board.notes.map(({ note_id, title }) => [note_id, title])).toEqual([
    ["b", "New"],
    ["c", "Title"],
  ]);
});

it.each<[boolean | undefined, BoardState]>([
  [false, "not_set_up"],
  [true, "stopped"],
  [undefined, "stopped"],
])("with configured %s it's %s", (configured, state) => {
  vi.useFakeTimers();
  const board = aBoard();
  subscribed[0](stops(configured));
  vi.runAllTimers();

  expect(board.state).toBe(state);
});

it("says nothing of a stop that's over at once", () => {
  vi.useFakeTimers();
  const states: BoardState[] = [];
  const board = new Board(connection);
  board.listen(() => states.push(board.state));

  subscribed[0](sends([aNote()]));
  subscribed[0](stops(true));
  subscribed[0](stops(false));
  subscribed[0](stops(true));
  subscribed[0](sends([]));
  vi.runAllTimers();

  expect(states).toEqual(["ready", "not_set_up", "ready"]);
});

it("subscribes again after a lost connection, and ignores the old one", async () => {
  const board = aBoard();
  await settled();
  subscribed[0](sends([aNote()]));

  events.get("disconnected")?.();
  expect(board.lost).toBe(true);
  expect(board.notes).toHaveLength(1);

  events.get("ready")?.();
  subscribed[1](sends([]));
  subscribed[0](sends([aNote()]));

  expect(board.lost).toBe(false);
  expect(board.notes).toHaveLength(0);
});

it("finds the integration once it has come", async () => {
  connection.subscribeMessage.mockRejectedValueOnce({
    code: "unknown_command",
  });
  connection.sendMessagePromise.mockRejectedValueOnce({ code: "not_found" });

  const board = aBoard();
  await settled();
  expect(board.state).toBe("missing");

  board.retry();
  subscribed[0](sends([]));
  expect(board.state).toBe("ready");
});

it("announces a serious note once, and again when it opens again", () => {
  const board = aBoard();
  const old = aNote({ note_id: "old", level: "error" });
  const fresh = aNote({ note_id: "fresh", level: "warning" });
  subscribed[0](sends([old]));
  subscribed[0]({ event: "changed", notes: [fresh] });

  expect(board.claim(old)).toBe(false);
  expect(board.claim(aNote({ note_id: "calm" }))).toBe(false);
  expect(board.claim(fresh)).toBe(true);
  expect(board.claim(fresh)).toBe(false);
  expect(board.claim({ ...fresh, level: "error" })).toBe(true);

  subscribed[0]({
    event: "changed",
    notes: [{ ...fresh, status: "known" }, fresh],
  });
  expect(board.claim(fresh)).toBe(true);
});
