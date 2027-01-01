/**
 * Opens the form in Home Assistant's own dialog, which is a sheet on a phone.
 *
 * @module
 */
import type { Note } from "../board/note";
import { fire } from "../ha/types";
import "./form";

export interface FormParams {
  /** The note to edit, or none to write one. */
  note?: Note;
  /** The categories in use, to pick from. */
  categories: string[];
}

interface CardClass extends CustomElementConstructor {
  getConfigElement?(): Promise<HTMLElement>;
}

/** All are in Home Assistant 2027.1. */
const PARTS = [
  "ha-adaptive-dialog",
  "ha-alert",
  "ha-button",
  "ha-dialog-footer",
  "ha-form",
];

/**
 * Home Assistant loads its form parts with its own card editors, so this asks
 * for one of those first.
 */
const load = async () => {
  if (PARTS.every((name) => customElements.get(name))) {
    return;
  }

  const helpers = await window.loadCardHelpers?.();
  helpers?.createCardElement({ type: "tile", entity: "sun.sun" });
  await customElements.whenDefined("hui-tile-card");

  const tile: CardClass | undefined = customElements.get("hui-tile-card");
  await tile?.getConfigElement?.();
};

export const openForm = (card: HTMLElement, params: FormParams) =>
  fire(card, "show-dialog", {
    dialogTag: "home-notes-form",
    dialogImport: load,
    dialogParams: params,
  });
