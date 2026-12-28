import { describe, expect, it } from "vite-plus/test";
import {
  gapBetween,
  MAX_LABEL_GAP_PX,
  placeLabel,
  rectsOverlap,
  type ScreenRect,
} from "./label-placement";

const box = (x: number, y: number, width: number, height: number): ScreenRect => ({
  left: x,
  top: y,
  right: x + width,
  bottom: y + height,
});

const placedBox = (placed: { x: number; y: number }, width: number, height: number): ScreenRect =>
  box(placed.x, placed.y, width, height);

describe("placeLabel", () => {
  it("keeps the gap between a label and its object at most 20px", () => {
    const lantern = box(700, 560, 40, 60);
    const labelWidth = 96;
    const labelHeight = 36;
    const placed = placeLabel({
      own: lantern,
      obstacles: [],
      labelWidth,
      labelHeight,
      viewport: { width: 1280, height: 800 },
    });
    const label = placedBox(placed, labelWidth, labelHeight);
    expect(gapBetween(label, lantern)).toBeLessThanOrEqual(MAX_LABEL_GAP_PX);
    expect(label.bottom).toBeLessThanOrEqual(lantern.top);
    expect(rectsOverlap(label, lantern)).toBe(false);
  });

  it("puts the label above its object when that side is free", () => {
    const mailbox = box(520, 480, 36, 48);
    const labelWidth = 88;
    const labelHeight = 32;
    const placed = placeLabel({
      own: mailbox,
      obstacles: [],
      labelWidth,
      labelHeight,
      viewport: { width: 1280, height: 800 },
    });
    const label = placedBox(placed, labelWidth, labelHeight);
    expect(label.bottom).toBe(mailbox.top - 8);
    expect(gapBetween(label, mailbox)).toBeLessThanOrEqual(MAX_LABEL_GAP_PX);
  });

  it("uses the closest free side when another clickable object blocks the top", () => {
    const laptop = box(640, 500, 50, 36);
    const person = box(620, 430, 90, 70);
    const labelWidth = 72;
    const labelHeight = 32;
    const placed = placeLabel({
      own: laptop,
      obstacles: [person],
      labelWidth,
      labelHeight,
      viewport: { width: 1280, height: 800 },
    });
    const label = placedBox(placed, labelWidth, labelHeight);
    expect(rectsOverlap(label, person)).toBe(false);
    expect(rectsOverlap(label, laptop)).toBe(false);
    expect(gapBetween(label, laptop)).toBeLessThanOrEqual(MAX_LABEL_GAP_PX);
    expect(label.top).toBeGreaterThanOrEqual(laptop.bottom);
  });

  it("slides along a free side when every centered side hits another clickable", () => {
    const laptop = box(659, 499, 72, 66);
    const person = box(680, 475, 50, 81);
    const backpack = box(752, 514, 37, 51);
    const lantern = box(683, 588, 26, 43);
    const phone = box(504, 545, 32, 45);
    const mailbox = box(542, 467, 36, 50);
    const labelWidth = 87;
    const labelHeight = 40;
    const placed = placeLabel({
      own: laptop,
      obstacles: [person, backpack, lantern, phone, mailbox],
      labelWidth,
      labelHeight,
      viewport: { width: 1280, height: 800 },
    });
    const label = placedBox(placed, labelWidth, labelHeight);
    expect(gapBetween(label, laptop)).toBeLessThanOrEqual(MAX_LABEL_GAP_PX);
    expect(rectsOverlap(label, laptop)).toBe(false);
    expect(label.bottom).toBeLessThanOrEqual(laptop.top);
    for (const obstacle of [person, backpack, lantern, phone, mailbox]) {
      expect(rectsOverlap(label, obstacle)).toBe(false);
    }
  });

  it("lets a label cover scenery that is not clickable", () => {
    const lantern = box(180, 520, 40, 60);
    const placed = placeLabel({
      own: lantern,
      obstacles: [],
      labelWidth: 96,
      labelHeight: 36,
      viewport: { width: 390, height: 844 },
    });
    const label = placedBox(placed, 96, 36);
    expect(gapBetween(label, lantern)).toBeLessThanOrEqual(MAX_LABEL_GAP_PX);
    expect(label.left).toBeGreaterThanOrEqual(0);
    expect(label.right).toBeLessThanOrEqual(390);
  });
});
