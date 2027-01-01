import { expect, it, vi } from "vitest";
import { Connection } from "home-assistant-js-websocket";
import { usesOther, type HomeAssistant } from "./types";

const hass: HomeAssistant = {
  connection: Object.create(Connection.prototype),
  config: { state: "RUNNING", components: ["home_notes"], time_zone: "UTC" },
  locale: { language: "en", time_format: "24", time_zone: "server" },
  user: { id: "a", is_admin: true },
  callService: vi.fn(),
};

it("leaves the card as it is when something else in the home changed", () => {
  const other = { ...hass, config: { ...hass.config }, states: {} };

  expect(usesOther(other, hass)).toBe(false);
});

it.each<Partial<HomeAssistant>>([
  { connection: Object.create(Connection.prototype) },
  { config: { ...hass.config, state: "STARTING" } },
  { config: { ...hass.config, components: [] } },
  { config: { ...hass.config, time_zone: "Europe/Amsterdam" } },
  { locale: { ...hass.locale, language: "nl" } },
  { locale: { ...hass.locale, time_format: "12" } },
  { locale: { ...hass.locale, time_zone: "local" } },
  { user: { id: "b", is_admin: true } },
  { user: { id: "a", is_admin: false } },
])("draws the card again for %o", (changed) => {
  expect(usesOther({ ...hass, ...changed }, hass)).toBe(true);
});
