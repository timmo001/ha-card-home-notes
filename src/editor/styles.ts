import { css } from "lit";

/** The headings and spaces of Home Assistant's own card editors. */
export const editorStyles = css`
  :host,
  section,
  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--ha-space-4, 16px);
  }
  :host {
    /* Holds .said, which would otherwise make the dialog longer */
    position: relative;
    gap: var(--ha-space-6, 24px);
  }
  .panel {
    padding-block: var(--ha-space-2, 8px) var(--ha-space-3, 12px);
  }
  h2,
  h3,
  h4,
  p,
  ul {
    margin: 0;
  }
  h2 {
    font-size: var(--ha-font-size-xl, 20px);
    font-weight: var(--ha-font-weight-normal, 400);
    overflow-wrap: anywhere;
  }
  h3 {
    font-size: var(--ha-font-size-l, 16px);
    font-weight: var(--ha-font-weight-medium, 500);
  }
  h4 {
    font-size: inherit;
    font-weight: var(--ha-font-weight-medium, 500);
  }
  h3 + p {
    margin-top: calc(-1 * var(--ha-space-3, 12px));
  }
  p,
  .secondary {
    color: var(--secondary-text-color);
  }
  ul {
    padding-inline-start: var(--ha-space-5, 20px);
  }
  ha-button {
    align-self: flex-start;
  }
  ha-expansion-panel {
    --expansion-panel-content-padding: 0 var(--ha-space-3, 12px);
  }
  ha-expansion-panel > ha-svg-icon {
    margin-inline-end: var(--ha-space-3, 12px);
    color: var(--secondary-text-color);
  }

  .pairs,
  .ticks {
    display: grid;
    align-items: start;
    gap: var(--ha-space-4, 16px) var(--ha-space-3, 12px);
    grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  }
  .ticks {
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  }

  .groups {
    overflow: clip;
    border: 1px solid var(--divider-color);
    border-radius: var(--ha-border-radius-lg, 12px);
  }
  .group {
    display: flex;
    align-items: center;
    min-height: 52px;
    background: var(--card-background-color);
  }
  .group + .group {
    border-top: 1px solid var(--divider-color);
  }
  .handle {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border-radius: var(--ha-border-radius-md, 8px);
    color: var(--secondary-text-color);
    cursor: grab;
    touch-action: none;
  }
  .handle > * {
    pointer-events: none;
  }
  .handle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -4px;
  }
  .about {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--ha-space-3, 12px);
    min-width: 0;
    padding-block: var(--ha-space-2, 8px);
    cursor: pointer;
  }
  .about > :first-child {
    flex: none;
    color: var(--secondary-text-color);
  }
  .no-icon {
    width: 24px;
  }
  .names {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .group .names > :first-child {
    font-weight: var(--ha-font-weight-medium, 500);
  }
  .secondary {
    font-size: var(--ha-font-size-s, 12px);
  }
  ha-icon-button {
    flex: none;
    color: var(--secondary-text-color);
  }

  .top {
    display: flex;
    align-items: center;
    gap: var(--ha-space-1, 4px);
    margin-inline-start: calc(-1 * var(--ha-space-3, 12px));
  }
  .back {
    color: inherit;
  }
  .back:dir(rtl) {
    transform: scaleX(-1);
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ha-space-1, 4px) var(--ha-space-2, 8px);
  }
  .said {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;
