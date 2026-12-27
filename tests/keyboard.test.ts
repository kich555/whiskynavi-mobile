import { describe, expect, it } from "vitest";
import {
  computeKeyboardPadding,
  computeKeyboardVerticalOffset,
  computeScrollTargetForFocusedInput,
  getStickyComposerEdges,
  resolveScrollInnerNativeRef,
  shouldShowStickyComposer,
} from "@/lib/keyboard";

describe("keyboard avoidance calculations", () => {
  it("computes positive vertical offset below Stack headers and clamps negatives", () => {
    expect(computeKeyboardVerticalOffset({ windowY: 96, frameY: 0 })).toBe(96);
    expect(computeKeyboardVerticalOffset({ windowY: 104, frameY: 8 })).toBe(96);
    expect(computeKeyboardVerticalOffset({ windowY: 0, frameY: 0 })).toBe(0);
    expect(computeKeyboardVerticalOffset({ windowY: -12, frameY: 0 })).toBe(0);
    expect(computeKeyboardVerticalOffset({ windowY: Number.NaN })).toBe(0);
  });

  it("pads full keyboard height on iOS Stack and Android edge-to-edge, with zero double padding when frame already shrank", () => {
    // Screen height 844, Stack header 96, keyboard height 300 (screenY = 544)
    const offset = computeKeyboardVerticalOffset({ windowY: 96, frameY: 0 });
    expect(
      computeKeyboardPadding({
        frameY: 0,
        frameHeight: 748,
        keyboardScreenY: 544,
        keyboardVerticalOffset: offset,
      }),
    ).toBe(300);

    // Android API < 35 with adjustResize already shrank frameHeight to 448 -> zero double padding
    expect(
      computeKeyboardPadding({
        frameY: 0,
        frameHeight: 448,
        keyboardScreenY: 544,
        keyboardVerticalOffset: offset,
      }),
    ).toBe(0);

    // Full-screen transparent Modal (Sheet): windowY = 0, frameHeight = 844
    expect(
      computeKeyboardPadding({
        frameY: 0,
        frameHeight: 844,
        keyboardScreenY: 544,
        keyboardVerticalOffset: 0,
      }),
    ).toBe(300);
  });

  it("scrolls obscured focused inputs into view while leaving visible inputs untouched", () => {
    // Already visible within [0..400] with 24px clearance
    expect(
      computeScrollTargetForFocusedInput({
        inputY: 120,
        inputHeight: 48,
        currentScrollY: 0,
        viewportHeight: 400,
      }),
    ).toBeNull();

    // Covered by keyboard (input bottom 460 > visible bottom 376)
    expect(
      computeScrollTargetForFocusedInput({
        inputY: 412,
        inputHeight: 48,
        currentScrollY: 0,
        viewportHeight: 400,
        clearance: 24,
      }),
    ).toBe(84);

    // Tall multiline input: never pushes top above viewport
    expect(
      computeScrollTargetForFocusedInput({
        inputY: 100,
        inputHeight: 500,
        currentScrollY: 0,
        viewportHeight: 350,
        clearance: 24,
        topMargin: 12,
      }),
    ).toBe(88);
  });

  it("coordinates sticky composer visibility and bottom safe-area edges", () => {
    expect(
      shouldShowStickyComposer({
        announcement: false,
        hasPost: true,
        inlineFocused: false,
      }),
    ).toBe(true);
    expect(
      shouldShowStickyComposer({
        announcement: false,
        hasPost: true,
        inlineFocused: true,
      }),
    ).toBe(false);
    expect(
      shouldShowStickyComposer({
        announcement: true,
        hasPost: true,
        inlineFocused: false,
      }),
    ).toBe(false);
    expect(getStickyComposerEdges(false)).toEqual(["bottom"]);
    expect(getStickyComposerEdges(true)).toEqual([]);
  });

  it("resolves only a native host ref from getInnerViewRef and rejects numeric node handles", () => {
    const nativeInner = { measureInWindow: () => {} };
    expect(
      resolveScrollInnerNativeRef({
        getInnerViewNode: () => 42,
        getInnerViewRef: () => nativeInner,
      }),
    ).toBe(nativeInner);

    // Legacy numeric handle or missing getInnerViewRef must never be passed to measureLayout
    expect(
      resolveScrollInnerNativeRef({ getInnerViewNode: () => 42 }),
    ).toBeNull();
    expect(
      resolveScrollInnerNativeRef({ getInnerViewRef: () => 42 }),
    ).toBeNull();
    expect(
      resolveScrollInnerNativeRef({ getInnerViewRef: () => null }),
    ).toBeNull();
    expect(resolveScrollInnerNativeRef(null)).toBeNull();
  });
});
