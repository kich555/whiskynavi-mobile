import { describe, expect, it, vi } from "vitest";
import {
  subscribeAfterTransition,
  type TransitionEndEvent,
} from "@/lib/after-transition";

describe("subscribeAfterTransition", () => {
  it("settles immediately on web without attaching listeners or timers", () => {
    const onSettled = vi.fn();
    const addListener = vi.fn();
    const setTimer = vi.fn();

    const cleanup = subscribeAfterTransition({
      isWeb: true,
      addTransitionEndListener: addListener,
      setTimer: setTimer as unknown as typeof setTimeout,
      onSettled,
    });

    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(addListener).not.toHaveBeenCalled();
    expect(setTimer).not.toHaveBeenCalled();
    cleanup();
  });

  it("settles on native transitionEnd (closing: false) and ignores closing: true", () => {
    let listener: ((event: TransitionEndEvent) => void) | undefined;
    const unsubscribe = vi.fn();
    const clearTimer = vi.fn();
    const onSettled = vi.fn();

    const cleanup = subscribeAfterTransition({
      isWeb: false,
      addTransitionEndListener: (cb) => {
        listener = cb;
        return unsubscribe;
      },
      setTimer: (() => 42) as unknown as typeof setTimeout,
      clearTimer: clearTimer as unknown as typeof clearTimeout,
      onSettled,
    });

    listener?.({ data: { closing: true } });
    expect(onSettled).not.toHaveBeenCalled();

    listener?.({ data: { closing: false } });
    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(clearTimer).toHaveBeenCalledWith(42);

    // Duplicate events never settle twice.
    listener?.({ data: { closing: false } });
    expect(onSettled).toHaveBeenCalledTimes(1);

    cleanup();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("falls back via timeout when transitionEnd never fires", () => {
    vi.useFakeTimers();
    try {
      const onSettled = vi.fn();
      const cleanup = subscribeAfterTransition({
        isWeb: false,
        fallbackMs: 380,
        onSettled,
      });

      vi.advanceTimersByTime(379);
      expect(onSettled).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(onSettled).toHaveBeenCalledTimes(1);
      cleanup();
    } finally {
      vi.useRealTimers();
    }
  });
});
