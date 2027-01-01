import { describe, expect, it } from "vitest";
import { safeColor, safeIcon, safeLink } from "./safe";

describe("links", () => {
  it.each(["/lovelace/home", "/", "/config?a=1#b"])("opens %j here", (link) => {
    expect(safeLink(link)).toEqual({ href: link, away: false });
  });

  it.each(["https://example.com/a", "HTTP://example.com"])(
    "opens %j in a new tab",
    (link) => {
      expect(safeLink(link)).toEqual({ href: link, away: true });
    }
  );

  it.each([
    "//example.com",
    "/\\example.com",
    "/\t/example.com",
    "/\n/example.com",
    " /lovelace",
    "lovelace",
    "javascript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,x",
    "https:example.com",
    "https:///example.com",
    "https://",
    "",
    null,
  ])("refuses %j", (link) => {
    expect(safeLink(link)).toBeUndefined();
  });
});

describe("colors", () => {
  it("takes the theme's names and six digits", () => {
    expect(safeColor("deep-orange")).toBe("var(--deep-orange-color)");
    expect(safeColor("#FF8800")).toBe("#FF8800");
  });

  it.each([
    "#f80",
    "#ff880080",
    "#ff8800;background:url(//example.com)",
    "tomato",
    "var(--red-color)",
    "red;",
    "toString",
  ])("refuses %j", (color) => {
    expect(safeColor(color)).toBeUndefined();
  });
});

it("only takes icons with a prefix", () => {
  expect(safeIcon("mdi:bell")).toBe("mdi:bell");
  expect(safeIcon("bell")).toBeUndefined();
  expect(safeIcon("mdi:bell onload=x")).toBeUndefined();
});
