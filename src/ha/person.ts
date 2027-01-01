/**
 * The picture of a person, or their initials, as the frontend's
 * `ha-user-badge` has them. Only this file uses the frontend's SDK.
 *
 * @module
 */
import type { HassEntityState } from "@home-assistant/frontend-sdk";
import { consumeFilteredEntityStates } from "@home-assistant/frontend-sdk/lit";
import * as v from "valibot";
import { css, html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";

const PICTURED = v.object({
  attributes: v.object({ entity_picture: v.string() }),
});

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase() || "?";

@customElement("home-notes-person")
export class HomeNotesPerson extends LitElement {
  @property({ attribute: false }) public userId = "";

  @property() public name = "";

  @state()
  @consumeFilteredEntityStates({
    filter: (entityId) => entityId.startsWith("person."),
  })
  private _people?: Record<string, HassEntityState> | null;

  protected override render() {
    const person = Object.values(this._people ?? {}).find(
      ({ attributes }) => attributes.user_id === this.userId
    );

    return v.is(PICTURED, person)
      ? html`<img src=${person.attributes.entity_picture} alt="" />`
      : html`<span aria-hidden="true">${initialsOf(this.name)}</span>`;
  }

  static override styles = css`
    :host {
      display: block;
      width: 24px;
      height: 24px;
    }
    img,
    span {
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      overflow: hidden;
      border-radius: var(--ha-picture-border-radius, 50%);
    }
    img {
      object-fit: cover;
    }
    span {
      background: var(--light-primary-color);
      color: var(--text-light-primary-color, var(--primary-text-color));
      font-size: var(--ha-font-size-s, 12px);
      font-weight: var(--ha-font-weight-medium, 500);
      line-height: 1;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "home-notes-person": HomeNotesPerson;
  }
}
