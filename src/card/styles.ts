/**
 * How the card and its notes look. Only the theme's variables, so it's light
 * and dark with the rest of Home Assistant.
 *
 * @module
 */
import { css } from "lit";

/** The buttons, which are all native ones. */
export const buttonStyle = css`
  button {
    margin: 0;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 1px;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .text-button {
    border-radius: 2px;
  }
  .action {
    position: relative;
    z-index: 1;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--ha-space-1, 4px);
    min-height: 28px;
    padding-block: 0;
    padding-inline: 6px 10px;
    border: 1px solid var(--divider-color);
    border-radius: var(--ha-border-radius-pill, 9999px);
    background: var(--ha-card-background, var(--card-background-color));
    color: var(--primary-text-color);
    font-size: var(--ha-font-size-s, 12px);
    font-weight: var(--ha-font-weight-medium, 500);
    text-decoration: none;
    --mdc-icon-size: 16px;
  }
  @media (hover: hover) {
    .action:hover:not(:disabled) {
      background: color-mix(
        in srgb,
        var(--primary-text-color) 8%,
        var(--ha-card-background, var(--card-background-color))
      );
    }
  }
  @media (pointer: coarse) {
    .action {
      min-height: 36px;
      padding-inline: 10px 14px;
    }
  }
`;

export const cardStyle = css`
  :host {
    display: block;
    height: 100%;
  }
  :host([hidden]) {
    display: none;
  }
  ha-card {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  ha-card.translucent {
    background: color-mix(
      in srgb,
      var(--ha-card-background, var(--card-background-color, white))
        var(--card-opacity),
      transparent
    );
    border-color: color-mix(
      in srgb,
      var(--ha-card-border-color, var(--divider-color, #e0e0e0))
        var(--card-opacity),
      transparent
    );
    box-shadow: none;
  }
  .card-header {
    padding-bottom: 0;
  }
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: var(--inside-card);
    overflow-y: auto;
  }
  .content:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
    border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
  }
  .hide-background .card-header {
    padding: 0 0 var(--ha-space-1, 4px);
    line-height: var(--ha-line-height-normal);
  }
  .hide-background .content {
    padding: 0;
    /* Room for the outline around a note, which has no padding to be in */
    overflow: visible;
  }

  .gap {
    display: flex;
    flex: none;
    align-items: center;
    height: var(--between-notes);
  }
  .gap.groups {
    height: var(--between-groups);
  }
  .gap.line {
    min-height: var(--line-thickness);
  }
  .gap.line::before {
    content: "";
    flex: 1;
    border-top: var(--line-thickness) var(--line-style) var(--line-color);
  }
  .gap.inset::before {
    margin-inline: var(--ha-space-4, 16px);
  }
  .gap.short::before {
    flex: none;
    width: 25%;
    margin-inline: auto;
  }

  .group-title {
    display: flex;
    align-items: center;
    gap: var(--ha-space-1, 4px);
    width: 100%;
    padding: 0 0 6px 2px;
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-s, 12px);
    font-weight: var(--ha-font-weight-medium, 500);
    --mdc-icon-size: 16px;
  }
  .fold {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--ha-space-2, 8px);
    box-sizing: border-box;
    width: 100%;
    padding: var(--inside-note);
    border-radius: var(--ha-border-radius-sm, 4px);
    font-size: var(--ha-font-size-m, 14px);
    line-height: 20px;
  }
  .fold::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--note-color);
    opacity: 0.12;
    pointer-events: none;
  }
  .fold.outlined::after {
    border: 1px solid var(--note-color);
    background: none;
    opacity: 0.6;
  }
  .fold.plain::after {
    display: none;
  }
  .fold ha-icon,
  .fold ha-svg-icon {
    flex: none;
    color: var(--note-color);
  }
  .fold .names {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .fold b {
    font-weight: var(--ha-font-weight-bold, 700);
  }
  .chevron {
    transition: rotate var(--ha-animation-duration-fast, 150ms);
  }
  .chevron:dir(rtl) {
    scale: -1 1;
  }
  [aria-expanded="true"] > .chevron {
    rotate: 90deg;
  }
  [aria-expanded="true"] > .chevron:dir(rtl) {
    rotate: -90deg;
  }

  .show-others {
    align-self: start;
    padding: 6px 8px 0;
    color: var(--primary-color);
    font-size: var(--ha-font-size-m, 14px);
    font-weight: var(--ha-font-weight-medium, 500);
    line-height: 20px;
  }
  @media (pointer: coarse) {
    .show-others {
      position: relative;
      z-index: 1;
    }
    .show-others::before {
      content: "";
      position: absolute;
      inset-inline: 0;
      top: 0;
      bottom: calc(-1 * min(14px, var(--between-groups)));
    }
  }
  .group {
    display: flex;
    flex-direction: column;
  }
  .empty,
  .state {
    display: flex;
    align-items: center;
    gap: var(--ha-space-2, 8px);
    padding: var(--ha-space-1, 4px) 0;
    color: var(--secondary-text-color);
    font-size: var(--ha-font-size-m, 14px);
    line-height: 20px;
    --mdc-icon-size: 20px;
  }
  .state {
    flex-wrap: wrap;
  }
  .state span {
    flex: 1 1 200px;
  }
  .state a {
    color: var(--primary-color);
    font-weight: var(--ha-font-weight-medium, 500);
  }
  .loading {
    /* Most boards answer at once: then there's nothing to see */
    animation: appear 0s 500ms both;
  }
  @keyframes appear {
    from {
      visibility: hidden;
    }
  }
  .lost {
    padding-bottom: var(--ha-space-2, 8px);
  }
  .old {
    opacity: 0.6;
  }

  .write {
    display: flex;
    justify-content: flex-end;
    margin-top: 10px;
  }
  .write button {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 10px;
    border-radius: var(--ha-border-radius-pill, 9999px);
    color: var(--primary-color);
    font-size: var(--ha-font-size-m, 14px);
    font-weight: var(--ha-font-weight-medium, 500);
    --mdc-icon-size: 18px;
  }
  @media (hover: hover) {
    .write button:hover {
      background: color-mix(in srgb, var(--primary-color) 8%, transparent);
    }
  }
  .announce {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .chevron {
      transition: none;
    }
  }
`;
