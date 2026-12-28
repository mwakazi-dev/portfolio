import { describe, expect, it } from "vite-plus/test";
import { ILLUSTRATIONS, neighboursOf } from "./illustrations";

describe("ILLUSTRATIONS", () => {
  it("ships none of the original site's drawings", () => {
    expect(ILLUSTRATIONS).toHaveLength(0);
  });
});

describe("neighboursOf", () => {
  it("has no neighbours when the list is empty", () => {
    expect(neighboursOf("missing")).toEqual({ previous: null, next: null });
  });
});
