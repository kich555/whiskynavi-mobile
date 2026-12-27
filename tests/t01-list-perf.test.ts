import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearLoadedPhotoUris,
  getLoadedPhotoUriCount,
  isPhotoUriLoaded,
  markPhotoUriLoaded,
  MAX_LOADED_PHOTO_URIS,
} from "@/lib/photo-cache";
import { createSkeletonEnvStore } from "@/lib/skeleton-env";

describe("skeleton environment store", () => {
  it("runs a single AccessibilityInfo query and listener pair across many subscribers", async () => {
    let reduceMotionListener: ((value: boolean) => void) | undefined;
    let appStateListener: ((state: string) => void) | undefined;
    const motionRemove = vi.fn();
    const appRemove = vi.fn();
    const isReduceMotionEnabled = vi.fn(async () => false);
    const addReduceMotionListener = vi.fn(
      (listener: (value: boolean) => void) => {
        reduceMotionListener = listener;
        return { remove: motionRemove };
      },
    );
    const addAppStateListener = vi.fn((listener: (state: string) => void) => {
      appStateListener = listener;
      return { remove: appRemove };
    });

    const store = createSkeletonEnvStore({
      getInitialAppActive: () => true,
      isReduceMotionEnabled,
      addReduceMotionListener,
      addAppStateListener,
    });

    const callbacks = Array.from({ length: 20 }, () => vi.fn());
    const unsubs = callbacks.map((cb) => store.subscribe(cb));

    expect(isReduceMotionEnabled).toHaveBeenCalledTimes(1);
    expect(addReduceMotionListener).toHaveBeenCalledTimes(1);
    expect(addAppStateListener).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    expect(store.getSnapshot()).toEqual({
      reduceMotion: false,
      appActive: true,
    });
    for (const cb of callbacks) expect(cb).toHaveBeenCalledTimes(1);

    appStateListener?.("background");
    expect(store.getSnapshot()).toEqual({
      reduceMotion: false,
      appActive: false,
    });
    reduceMotionListener?.(true);
    expect(store.getSnapshot()).toEqual({
      reduceMotion: true,
      appActive: false,
    });

    // Unsubscribing 19 keeps listeners alive; unsubscribing the last cleans up.
    for (const unsub of unsubs.slice(0, 19)) unsub();
    expect(motionRemove).not.toHaveBeenCalled();
    expect(appRemove).not.toHaveBeenCalled();

    unsubs[19]!();
    expect(motionRemove).toHaveBeenCalledTimes(1);
    expect(appRemove).toHaveBeenCalledTimes(1);
  });
});

describe("photo loaded URI cache", () => {
  beforeEach(() => {
    clearLoadedPhotoUris();
  });

  it("tracks loaded URIs and skips uncached URIs", () => {
    expect(isPhotoUriLoaded(undefined)).toBe(false);
    expect(isPhotoUriLoaded("https://example.test/a.png")).toBe(false);
    markPhotoUriLoaded("https://example.test/a.png");
    expect(isPhotoUriLoaded("https://example.test/a.png")).toBe(true);
    expect(isPhotoUriLoaded("https://example.test/b.png")).toBe(false);
  });

  it("enforces bounded FIFO eviction", () => {
    for (let i = 0; i < MAX_LOADED_PHOTO_URIS + 25; i++) {
      markPhotoUriLoaded(`https://example.test/${i}.png`);
    }
    expect(getLoadedPhotoUriCount()).toBe(MAX_LOADED_PHOTO_URIS);
    expect(isPhotoUriLoaded("https://example.test/0.png")).toBe(false);
    expect(isPhotoUriLoaded("https://example.test/24.png")).toBe(false);
    expect(isPhotoUriLoaded("https://example.test/25.png")).toBe(true);
    expect(
      isPhotoUriLoaded(
        `https://example.test/${MAX_LOADED_PHOTO_URIS + 24}.png`,
      ),
    ).toBe(true);
  });
});
