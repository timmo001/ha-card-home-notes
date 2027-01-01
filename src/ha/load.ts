/**
 * Home Assistant loads its form parts with its own card editors, so the note's
 * form and the card's editor ask for one of those first.
 *
 * @module
 */
interface CardClass extends CustomElementConstructor {
  getConfigElement?(): Promise<HTMLElement>;
}

/** All are in Home Assistant 2027.1. */
const PARTS = [
  "ha-adaptive-dialog",
  "ha-alert",
  "ha-button",
  "ha-dialog-footer",
  "ha-expansion-panel",
  "ha-form",
  "ha-icon-button",
  "ha-sortable",
  "ha-svg-icon",
];

export const loadParts = async () => {
  if (PARTS.every((name) => customElements.get(name))) {
    return;
  }

  const helpers = await window.loadCardHelpers?.();
  helpers?.createCardElement({ type: "tile", entity: "sun.sun" });
  await customElements.whenDefined("hui-tile-card");

  const tile: CardClass | undefined = customElements.get("hui-tile-card");
  await tile?.getConfigElement?.();
};
