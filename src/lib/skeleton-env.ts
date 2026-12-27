export type SkeletonEnvSnapshot = {
  reduceMotion: boolean;
  appActive: boolean;
};

export type SkeletonEnvSubscription = {
  remove: () => void;
};

export type SkeletonEnvAdapter = {
  getInitialAppActive: () => boolean;
  isReduceMotionEnabled: () => Promise<boolean>;
  addReduceMotionListener: (
    listener: (enabled: boolean) => void,
  ) => SkeletonEnvSubscription;
  addAppStateListener: (
    listener: (state: string) => void,
  ) => SkeletonEnvSubscription;
};

export function createSkeletonEnvStore(adapter: SkeletonEnvAdapter) {
  let snapshot: SkeletonEnvSnapshot = {
    reduceMotion: true,
    appActive: adapter.getInitialAppActive(),
  };
  const listeners = new Set<() => void>();
  let motionSub: SkeletonEnvSubscription | null = null;
  let appSub: SkeletonEnvSubscription | null = null;
  let generation = 0;

  function emit(next: Partial<SkeletonEnvSnapshot>) {
    const reduceMotion = next.reduceMotion ?? snapshot.reduceMotion;
    const appActive = next.appActive ?? snapshot.appActive;
    if (
      reduceMotion === snapshot.reduceMotion &&
      appActive === snapshot.appActive
    ) {
      return;
    }
    snapshot = { reduceMotion, appActive };
    for (const listener of listeners) listener();
  }

  function start() {
    generation += 1;
    const activeGen = generation;
    emit({ appActive: adapter.getInitialAppActive() });
    void adapter
      .isReduceMotionEnabled()
      .then((value) => {
        if (generation === activeGen && listeners.size > 0) {
          emit({ reduceMotion: value });
        }
      })
      .catch(() => undefined);
    motionSub = adapter.addReduceMotionListener((value) => {
      emit({ reduceMotion: value });
    });
    appSub = adapter.addAppStateListener((state) => {
      emit({ appActive: state === "active" });
    });
  }

  function stop() {
    generation += 1;
    motionSub?.remove();
    motionSub = null;
    appSub?.remove();
    appSub = null;
  }

  return {
    subscribe(listener: () => void) {
      const wasEmpty = listeners.size === 0;
      listeners.add(listener);
      if (wasEmpty) start();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
    getSnapshot(): SkeletonEnvSnapshot {
      return snapshot;
    },
  };
}
