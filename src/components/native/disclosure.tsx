import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  View,
  StyleSheet,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const timing = (expanded: boolean) => ({
  duration: expanded ? 220 : 180,
  easing: Easing.out(Easing.cubic),
  reduceMotion: ReduceMotion.System,
});

/** Measures natural content so surrounding rows move with the reveal. */
export function AnimatedDisclosure({
  expanded,
  children,
  contentStyle,
}: {
  expanded: boolean;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const [mounted, setMounted] = useState(expanded);
  const latest = useRef(expanded);
  const initial = useRef(expanded);
  const measuredOnce = useRef(false);
  const naturalHeight = useSharedValue(0);
  const height = useSharedValue(0);
  const opacity = useSharedValue(expanded ? 1 : 0);
  const finishClose = useCallback(() => {
    if (!latest.current) setMounted(false);
  }, []);

  useLayoutEffect(() => {
    latest.current = expanded;
    if (expanded) {
      height.set(withTiming(naturalHeight.get(), timing(true)));
      opacity.set(withTiming(1, timing(true)));
    } else {
      opacity.set(withTiming(0, timing(false)));
      height.set(
        withTiming(0, timing(false), (finished) => {
          if (finished) scheduleOnRN(finishClose);
        }),
      );
    }
  }, [expanded, finishClose, height, naturalHeight, opacity]);

  const measureContent = useCallback(
    (event: LayoutChangeEvent) => {
      if (latest.current) setMounted(true);
      const next = event.nativeEvent.layout.height;
      const first = !measuredOnce.current;
      measuredOnce.current = true;
      if (Math.abs(next - naturalHeight.get()) < 0.5) return;
      naturalHeight.set(next);
      if (latest.current) {
        // Initially open sections have their normal layout without an entrance.
        height.set(
          first && initial.current ? next : withTiming(next, timing(true)),
        );
        opacity.set(first && initial.current ? 1 : withTiming(1, timing(true)));
      }
    },
    [height, naturalHeight, opacity],
  );
  const animatedStyle = useAnimatedStyle(() => ({
    height: height.get(),
    opacity: opacity.get(),
  }));

  if (!expanded && !mounted) return null;
  return (
    <Animated.View
      testID="disclosure-body"
      style={[disclosure.clip, animatedStyle]}
      pointerEvents={expanded ? "auto" : "none"}
      accessibilityElementsHidden={!expanded}
      importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
      aria-hidden={!expanded}
    >
      <View
        onLayout={measureContent}
        style={[disclosure.content, contentStyle]}
      >
        {children}
      </View>
    </Animated.View>
  );
}

export function DisclosureIndicator({
  expanded,
  children,
}: {
  expanded: boolean;
  children: ReactNode;
}) {
  const rotation = useSharedValue(expanded ? 180 : 0);
  useLayoutEffect(() => {
    rotation.set(withTiming(expanded ? 180 : 0, timing(expanded)));
  }, [expanded, rotation]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));
  return (
    <Animated.View accessible={false} style={style}>
      {children}
    </Animated.View>
  );
}

const disclosure = StyleSheet.create({
  clip: { overflow: "hidden" },
  content: { position: "absolute", top: 0, left: 0, right: 0 },
});
