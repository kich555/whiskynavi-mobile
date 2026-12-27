export const DEFAULT_TRANSITION_FALLBACK_MS = 380;

export type TransitionEndEvent = {
  data?: {
    closing?: boolean;
  };
};

export type TransitionSubscriptionAdapter = {
  isWeb: boolean;
  addTransitionEndListener?: (
    listener: (event: TransitionEndEvent) => void,
  ) => (() => void) | void;
  setTimer?: (
    callback: () => void,
    ms: number,
  ) => ReturnType<typeof setTimeout>;
  clearTimer?: (handle: ReturnType<typeof setTimeout>) => void;
  fallbackMs?: number;
  onSettled: () => void;
};

export function subscribeAfterTransition({
  isWeb,
  addTransitionEndListener,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  fallbackMs = DEFAULT_TRANSITION_FALLBACK_MS,
  onSettled,
}: TransitionSubscriptionAdapter): () => void {
  if (isWeb) {
    onSettled();
    return () => {};
  }

  let done = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unsubscribe: (() => void) | void;

  const finish = () => {
    if (done) return;
    done = true;
    if (timer !== undefined) {
      clearTimer(timer);
      timer = undefined;
    }
    onSettled();
  };

  timer = setTimer(finish, fallbackMs);

  try {
    unsubscribe = addTransitionEndListener?.((event) => {
      if (event?.data?.closing) return;
      finish();
    });
  } catch {
    // Navigators without native-stack transitionEnd rely on the fallback timer.
  }

  return () => {
    done = true;
    if (timer !== undefined) {
      clearTimer(timer);
      timer = undefined;
    }
    unsubscribe?.();
  };
}
