/**
 * The parts of the frontend's `hass` object and dashboard APIs this card uses.
 * The frontend publishes no types for custom cards, so these keep to what is
 * read.
 *
 * @module
 */
import type { Connection } from "home-assistant-js-websocket";

export interface Locale {
  language: string;
  time_format?: "language" | "system" | "12" | "24";
  time_zone?: "local" | "server";
}

export interface User {
  id: string;
  is_admin: boolean;
}

export type ServiceData = Record<string, string | number | null>;

export interface HomeAssistant {
  connection: Connection;
  config: { state: string; components: string[]; time_zone: string };
  locale: Locale;
  user?: User;
  callService(
    domain: string,
    service: string,
    serviceData: ServiceData,
    target?: undefined,
    notifyOnError?: boolean
  ): Promise<object>;
}

/**
 * Whether the card uses anything that's different. Home Assistant hands out a
 * new `hass` for every change anywhere in the home.
 */
export const usesOther = (
  now: HomeAssistant | undefined,
  before: HomeAssistant | undefined
) => {
  const used = (hass: HomeAssistant | undefined) => [
    hass?.connection,
    hass?.config.state,
    // The integration may have come
    hass?.config.components.length,
    hass?.config.time_zone,
    hass?.locale.language,
    hass?.locale.time_format,
    hass?.locale.time_zone,
    hass?.user?.id,
    hass?.user?.is_admin,
  ];

  const old = used(before);

  return used(now).some((value, place) => value !== old[place]);
};

export interface LovelaceCardConfig {
  type: string;
  grid_options?: LovelaceGridOptions;
}

export interface LovelaceGridOptions {
  columns?: number | "full";
  rows?: number | "auto";
  min_columns?: number;
}

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview: boolean;
  documentationURL: string;
}

interface CardHelpers {
  createCardElement(config: { type: string; entity: string }): HTMLElement;
  showConfirmationDialog(
    element: HTMLElement,
    params: {
      title: string;
      text: string;
      confirmText: string;
      dismissText: string;
      destructive: boolean;
    }
  ): Promise<boolean>;
}

declare global {
  // Set by the build
  var __VERSION__: string;

  interface Window {
    customCards?: CustomCardEntry[];
    loadCardHelpers?(): Promise<CardHelpers>;
  }
}

export interface SkeletonLoading {
  loading: boolean;
  release?: () => void;
}

interface FrontendEvents {
  "card-visibility-changed": { value: boolean };
  "config-changed": { config: LovelaceCardConfig };
  "dialog-closed": { dialog: string };
  /** Home Assistant's skeleton around the card adds `release`, to let it go. */
  "skeleton-loading": SkeletonLoading;
  "show-dialog": {
    dialogTag: string;
    dialogImport: () => Promise<void>;
    dialogParams: object;
  };
}

export const fire = <Type extends keyof FrontendEvents>(
  target: HTMLElement,
  type: Type,
  detail: FrontendEvents[Type]
) =>
  target.dispatchEvent(
    new CustomEvent(type, { bubbles: true, composed: true, detail })
  );

/** Every element around this one, also outside its shadow root. */
const around = (element: Element): Element[] => {
  const root = element.getRootNode();

  const parent =
    element.assignedSlot ??
    element.parentElement ??
    (root instanceof ShadowRoot ? root.host : undefined);

  return parent ? [parent, ...around(parent)] : [];
};

const SAMPLE_PLACES = [
  "hui-card-picker",
  "hui-dialog-create-card",
  "hui-dialog-edit-card",
];

/**
 * Whether the card is a sample, in the card picker or the card editor. A
 * dashboard that's being edited says `preview` too, but shows the real notes.
 */
export const isSample = (card: HTMLElement) =>
  around(card).some(({ localName }) => SAMPLE_PLACES.includes(localName));
