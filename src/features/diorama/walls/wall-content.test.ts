import { describe, expect, it } from "vite-plus/test";
import { findLinkById } from "../diorama-links";
import { wallContentFor } from "./wall-content";

describe("wallContentFor", () => {
  it("welcomes the visitor when nothing is highlighted", () => {
    const content = wallContentFor({ highlightedId: null, panelPageId: null, isTouch: false });
    expect(content.key).toBe("welcome");
    expect(content.heading).toBe("Welcome to my corner of the web");
    expect(content.lines).toEqual(["I'm Johnson, a software engineer in Nairobi."]);
    expect(content.rightText).toBe("Point at anything to see where it goes. Click to step inside.");
    expect(content.thumbnailUrl).toBeNull();
  });

  it("keeps the same welcome on touch screens", () => {
    const content = wallContentFor({ highlightedId: null, panelPageId: null, isTouch: true });
    expect(content.key).toBe("welcome-touch");
    expect(content.rightText).toBe("Point at anything to see where it goes. Click to step inside.");
  });

  it("previews the highlighted object's page", () => {
    const works = findLinkById("works");
    const content = wallContentFor({ highlightedId: "works", panelPageId: null, isTouch: false });
    expect(content).toEqual({
      key: "works",
      heading: "Works",
      lines: works?.preview.lines,
      rightText: null,
      thumbnailUrl: "/images/thumbnails/works.png",
    });
  });

  it("falls back to the welcome for an unknown id", () => {
    expect(
      wallContentFor({ highlightedId: "nowhere", panelPageId: null, isTouch: false }).key,
    ).toBe("welcome");
  });

  it("keeps previewing the page open in the panel", () => {
    expect(wallContentFor({ highlightedId: null, panelPageId: "uses", isTouch: false }).key).toBe(
      "uses",
    );
  });

  it("previews a highlighted object over the open page", () => {
    expect(
      wallContentFor({ highlightedId: "contact", panelPageId: "uses", isTouch: false }).key,
    ).toBe("contact");
  });
});
