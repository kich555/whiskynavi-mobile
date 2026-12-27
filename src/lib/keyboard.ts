export function computeKeyboardVerticalOffset({
  windowY,
  frameY = 0,
}: {
  windowY: number;
  frameY?: number;
}): number {
  if (!Number.isFinite(windowY)) return 0;
  const safeFrameY = Number.isFinite(frameY) ? frameY : 0;
  return Math.max(0, Math.round(windowY - safeFrameY));
}

export function computeKeyboardPadding({
  frameY,
  frameHeight,
  keyboardScreenY,
  keyboardVerticalOffset = 0,
}: {
  frameY: number;
  frameHeight: number;
  keyboardScreenY: number;
  keyboardVerticalOffset?: number;
}): number {
  if (
    !Number.isFinite(frameY) ||
    !Number.isFinite(frameHeight) ||
    !Number.isFinite(keyboardScreenY)
  ) {
    return 0;
  }
  const offset = Number.isFinite(keyboardVerticalOffset)
    ? keyboardVerticalOffset
    : 0;
  const keyboardY = keyboardScreenY - offset;
  return Math.max(frameY + frameHeight - keyboardY, 0);
}

export function computeScrollTargetForFocusedInput({
  inputY,
  inputHeight,
  currentScrollY,
  viewportHeight,
  clearance = 24,
  topMargin = 12,
}: {
  inputY: number;
  inputHeight: number;
  currentScrollY: number;
  viewportHeight: number;
  clearance?: number;
  topMargin?: number;
}): number | null {
  if (
    !Number.isFinite(inputY) ||
    !Number.isFinite(inputHeight) ||
    !Number.isFinite(currentScrollY) ||
    !Number.isFinite(viewportHeight) ||
    viewportHeight <= 0
  ) {
    return null;
  }

  const visibleTop = currentScrollY + topMargin;
  const visibleBottom = currentScrollY + viewportHeight - clearance;
  const inputBottom = inputY + Math.max(0, inputHeight);

  if (inputY >= visibleTop && inputBottom <= visibleBottom) {
    return null;
  }

  if (inputBottom > visibleBottom) {
    const neededY = inputBottom + clearance - viewportHeight;
    // Never push the top of a tall multiline input above the visible viewport.
    return Math.max(0, Math.min(neededY, Math.max(0, inputY - topMargin)));
  }

  return Math.max(0, inputY - topMargin);
}

export function shouldShowStickyComposer({
  announcement,
  hasPost,
  inlineFocused,
}: {
  announcement: boolean;
  hasPost: boolean;
  inlineFocused: boolean;
}): boolean {
  return !announcement && hasPost && !inlineFocused;
}

export function getStickyComposerEdges(keyboardVisible: boolean): "bottom"[] {
  return keyboardVisible ? [] : ["bottom"];
}

/**
 * In React Native 0.88+ (Fabric), `measureLayout` requires a native host
 * component ref (`ReactNativeElement`), not the deprecated numeric tag returned
 * by `getInnerViewNode()` or a composite `ScrollView` wrapper.
 */
export function resolveScrollInnerNativeRef(
  scrollView: unknown,
): object | null {
  if (!scrollView || typeof scrollView !== "object") return null;
  const candidate = (
    scrollView as { getInnerViewRef?: () => unknown }
  ).getInnerViewRef?.();
  if (
    candidate &&
    typeof candidate === "object" &&
    typeof (candidate as { measureInWindow?: unknown }).measureInWindow ===
      "function"
  ) {
    return candidate;
  }
  return null;
}
