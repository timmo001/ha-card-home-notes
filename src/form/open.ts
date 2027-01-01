/**
 * Opens the form in Home Assistant's own dialog, which is a sheet on a phone.
 *
 * @module
 */
import type { Board } from "../board/board";
import type { Note } from "../board/note";
import { loadParts } from "../ha/load";
import { fire } from "../ha/types";
import "./form";

export interface FormParams {
  /** The note to edit, or none to write one. */
  note?: Note;
  /** The categories in use, to pick from. */
  categories: string[];
  /** Tells when the note that's edited goes. */
  board?: Board;
}

export const openForm = (card: HTMLElement, params: FormParams) =>
  fire(card, "show-dialog", {
    dialogTag: "home-notes-form",
    dialogImport: loadParts,
    dialogParams: params,
  });
