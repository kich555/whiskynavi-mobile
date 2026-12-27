import { describe, expect, it } from "vitest";
import {
  isLargeFontScale,
  shouldStackActionRow,
  shouldStackCompactRow,
} from "../src/lib/responsive";

describe("responsive layout standards", () => {
  it("flags fontScale > 1.3 as large accessibility font scale", () => {
    expect(isLargeFontScale(1.0)).toBe(false);
    expect(isLargeFontScale(1.15)).toBe(false);
    expect(isLargeFontScale(1.3)).toBe(false);
    expect(isLargeFontScale(1.35)).toBe(true);
    expect(isLargeFontScale(1.5)).toBe(true);
  });

  it("keeps BottleScreen 2-column actions side-by-side at Galaxy 360dp 1.0x/1.15x and stacks when too tight", () => {
    // "아카이브 목록으로" (~8.3 Hangul equivalent)
    expect(
      shouldStackActionRow({ width: 360, fontScale: 1.0, maxLabelChars: 8.3 }),
    ).toBe(false);
    expect(
      shouldStackActionRow({ width: 360, fontScale: 1.15, maxLabelChars: 8.3 }),
    ).toBe(false);
    // At 360dp / 1.3x or narrow 320dp / 1.15x, stack to avoid Android truncation or 2-line break
    expect(
      shouldStackActionRow({ width: 360, fontScale: 1.3, maxLabelChars: 8.3 }),
    ).toBe(true);
    expect(
      shouldStackActionRow({ width: 320, fontScale: 1.15, maxLabelChars: 8.3 }),
    ).toBe(true);
  });

  it("keeps compact 5-6 char filter/editor buttons side-by-side at 360dp 1.0x-1.3x and stacks above 1.3x", () => {
    // "필터 초기화" (~5.3 chars) in Sheet footer (containerPadding: 40)
    expect(
      shouldStackActionRow({
        width: 360,
        fontScale: 1.0,
        maxLabelChars: 5.5,
        containerPadding: 40,
        gap: 12,
      }),
    ).toBe(false);
    expect(
      shouldStackActionRow({
        width: 360,
        fontScale: 1.3,
        maxLabelChars: 5.5,
        containerPadding: 40,
        gap: 12,
      }),
    ).toBe(false);
    expect(
      shouldStackActionRow({
        width: 360,
        fontScale: 1.4,
        maxLabelChars: 5.5,
        containerPadding: 40,
        gap: 12,
      }),
    ).toBe(true);
  });

  it("accounts for leading icon width in 2-column button rows", () => {
    // ProductScreen purchase buttons with 18dp icon + 8dp gap at 375dp / 1.3x
    expect(
      shouldStackActionRow({
        width: 375,
        fontScale: 1.0,
        maxLabelChars: 6.3,
        containerPadding: 70,
        gap: 8,
        hasIcon: true,
        compact: true,
      }),
    ).toBe(false);
    expect(
      shouldStackActionRow({
        width: 375,
        fontScale: 1.3,
        maxLabelChars: 6.3,
        containerPadding: 70,
        gap: 8,
        hasIcon: true,
        compact: true,
      }),
    ).toBe(true);
  });

  it("stacks compact rows on narrow viewports with scaled fonts or large fontScale", () => {
    expect(shouldStackCompactRow(360, 1.0)).toBe(false);
    expect(shouldStackCompactRow(360, 1.15)).toBe(false);
    expect(shouldStackCompactRow(320, 1.15)).toBe(true);
    expect(shouldStackCompactRow(360, 1.4)).toBe(true);
  });
});
