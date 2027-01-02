/**
 * Checks links, colors and icons before they get near the page. The
 * integration checks them too, but this is where they'd do harm.
 *
 * @module
 */

/** The frontend's own names, in its `compute-color.ts`. */
export const THEME_COLORS: readonly string[] = [
  "primary",
  "accent",
  "red",
  "pink",
  "purple",
  "deep-purple",
  "indigo",
  "blue",
  "light-blue",
  "cyan",
  "teal",
  "green",
  "light-green",
  "lime",
  "yellow",
  "amber",
  "orange",
  "deep-orange",
  "brown",
  "light-grey",
  "grey",
  "dark-grey",
  "blue-grey",
  "black",
  "white",
  "primary-text",
  "secondary-text",
  "disabled",
];

/** A color as CSS, or nothing when it's not one the card allows. */
export const safeColor = (color: string | null | undefined) => {
  if (!color) {
    return undefined;
  }

  if (THEME_COLORS.includes(color)) {
    return `var(--${color}-color)`;
  }

  return /^#[0-9a-f]{6}$/i.test(color) ? color : undefined;
};

export const safeIcon = (icon: string | null | undefined) =>
  icon && /^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(icon) ? icon : undefined;

export interface SafeLink {
  href: string;
  /** Opens in a new tab. */
  away: boolean;
}

/** `URL.canParse` is missing on old tablets Home Assistant still runs on. */
const isAddress = (link: string) => {
  try {
    return Boolean(new URL(link));
  } catch {
    return false;
  }
};

/**
 * A path in Home Assistant or a web address. A browser drops tabs and line
 * breaks and reads `\` as `/`, so either could turn a path into an address.
 */
export const safeLink = (
  link: string | null | undefined
): SafeLink | undefined => {
  // oxlint-disable-next-line no-control-regex
  if (!link || /[\u0000-\u0020\u007f]/.test(link)) {
    return undefined;
  }

  if (/^\/(?![/\\])/.test(link)) {
    return { href: link, away: false };
  }

  return /^https?:\/\/[^/\\]/i.test(link) && isAddress(link)
    ? { href: link, away: true }
    : undefined;
};
