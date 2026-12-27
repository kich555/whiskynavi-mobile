import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import {
  DEFAULT_TRANSITION_FALLBACK_MS,
  subscribeAfterTransition,
  type TransitionEndEvent,
} from "@/lib/after-transition";

export {
  DEFAULT_TRANSITION_FALLBACK_MS,
  subscribeAfterTransition,
  type TransitionEndEvent,
} from "@/lib/after-transition";

export function useAfterTransition(
  fallbackMs = DEFAULT_TRANSITION_FALLBACK_MS,
): boolean {
  const navigation = useNavigation();
  const [settled, setSettled] = useState(Platform.OS === "web");

  useEffect(() => {
    if (Platform.OS === "web") return;
    return subscribeAfterTransition({
      isWeb: false,
      fallbackMs,
      addTransitionEndListener: (listener) =>
        (
          navigation as unknown as {
            addListener?: (
              type: string,
              cb: (event: TransitionEndEvent) => void,
            ) => () => void;
          }
        ).addListener?.("transitionEnd", listener),
      onSettled: () => setSettled(true),
    });
  }, [fallbackMs, navigation]);

  return settled;
}
