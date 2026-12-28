import { describe, expect, it } from "vite-plus/test";
import { DIORAMA_LINKS, findLinkForNodeName } from "./diorama-links";

describe("DIORAMA_LINKS", () => {
  it("lists the destinations in the order of the Index page table", () => {
    expect(DIORAMA_LINKS.map((link) => link.label)).toEqual([
      "About me",
      "Works",
      "Uses",
      "GitHub",
      "LinkedIn",
      "Contact",
    ]);
  });

  it("opens only the external links in a new tab", () => {
    const external = DIORAMA_LINKS.filter((link) => link.opensInNewTab).map((link) => link.href);
    expect(external).toEqual([
      "https://github.com/mwakazi-dev",
      "https://www.linkedin.com/in/johnson-mwakazi/",
    ]);
  });
});

describe("findLinkForNodeName", () => {
  it.each([
    ["desk_me", "/about"],
    ["laptop_notebook", "/works"],
    ["backpack", "/uses"],
    ["lantern", "https://github.com/mwakazi-dev"],
    ["lantern_glass", "https://github.com/mwakazi-dev"],
    ["phone_stand", "https://www.linkedin.com/in/johnson-mwakazi/"],
    ["mailbox", "/contact"],
  ])("maps %s to %s", (nodeName, href) => {
    expect(findLinkForNodeName(nodeName)?.href).toBe(href);
  });

  it.each(["chair", "desk", "jiko", "kettle", "tree_0", "bush_3", "terrain", "smoke_4"])(
    "leaves %s unclickable",
    (nodeName) => {
      expect(findLinkForNodeName(nodeName)).toBeUndefined();
    },
  );
});

describe("link previews", () => {
  it.each(DIORAMA_LINKS.map((link) => [link.label, link] as const))(
    "%s has one to four preview lines and a thumbnail",
    (_label, link) => {
      expect(link.preview.lines.length).toBeGreaterThanOrEqual(1);
      expect(link.preview.lines.length).toBeLessThanOrEqual(4);
      expect(link.preview.thumbnailUrl).toBe(`/images/thumbnails/${link.id}.png`);
    },
  );
});
