import { describe, expect, it } from "vite-plus/test";
import { actionBarContentFor } from "./action-bar-content";
import { findLinkById } from "./diorama-links";

const linkWithId = (id: string) => {
  const link = findLinkById(id);
  if (!link) {
    throw new Error(`No link "${id}"`);
  }
  return link;
};

describe("actionBarContentFor", () => {
  it("names a page and shows its first preview line", () => {
    expect(actionBarContentFor(linkWithId("works"))).toEqual({
      name: "Works",
      line: "PesaRecon",
      buttonLabel: "Open →",
    });
  });

  it("says which site an outside link leaves for", () => {
    expect(actionBarContentFor(linkWithId("github")).buttonLabel).toBe("Open github.com ↗");
    expect(actionBarContentFor(linkWithId("linkedin")).buttonLabel).toBe("Open www.linkedin.com ↗");
  });
});
