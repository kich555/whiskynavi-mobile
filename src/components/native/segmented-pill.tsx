import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { amberCellar } from "@/constants/amber-cellar";

export type SegmentRect = {
  x: number;
  y?: number;
  width: number;
  height: number;
};

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 260,
  mass: 0.82,
  reduceMotion: ReduceMotion.System,
};

/**
 * Tracks segment item rects so any single-select tab/chip strip can drive
 * a Reanimated spring-sliding active indicator.
 */
export function useSlidingSegments(activeKey: string) {
  const [layouts, setLayouts] = useState<Record<string, SegmentRect>>({});

  const registerLayout = useCallback((key: string, rect: SegmentRect) => {
    if (rect.width <= 0 || rect.height <= 0) return;
    setLayouts((prev) => {
      const existing = prev[key];
      if (
        existing &&
        Math.abs(existing.x - rect.x) < 0.5 &&
        Math.abs((existing.y ?? 0) - (rect.y ?? 0)) < 0.5 &&
        Math.abs(existing.width - rect.width) < 0.5 &&
        Math.abs(existing.height - rect.height) < 0.5
      ) {
        return prev;
      }
      return { ...prev, [key]: rect };
    });
  }, []);

  const onSegmentLayout = useCallback(
    (key: string) => (event: LayoutChangeEvent) => {
      const { x, y, width, height } = event.nativeEvent.layout;
      registerLayout(key, { x, y, width, height });
    },
    [registerLayout],
  );

  const activeRect = layouts[activeKey];
  return {
    activeRect,
    hasThumb: Boolean(activeRect && activeRect.width > 0),
    registerLayout,
    onSegmentLayout,
  };
}

function SlidingThumb({
  activeRect,
  radius = amberCellar.radii.pill,
  style,
  testID = "section-tab-sliding-thumb",
}: {
  activeRect?: SegmentRect;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const initialized = useRef(false);
  const translateX = useSharedValue(activeRect?.x ?? 0);
  const translateY = useSharedValue(activeRect?.y ?? 0);
  const pillWidth = useSharedValue(activeRect?.width ?? 0);
  const pillHeight = useSharedValue(activeRect?.height ?? 36);
  const pillOpacity = useSharedValue(activeRect ? 1 : 0);

  useEffect(() => {
    if (!activeRect || activeRect.width <= 0) return;
    const targetY = activeRect.y ?? 0;
    if (!initialized.current) {
      initialized.current = true;
      translateX.set(activeRect.x);
      translateY.set(targetY);
      pillWidth.set(activeRect.width);
      pillHeight.set(activeRect.height);
      pillOpacity.set(1);
      return;
    }
    translateX.set(withSpring(activeRect.x, SPRING_CONFIG));
    translateY.set(withSpring(targetY, SPRING_CONFIG));
    pillWidth.set(withSpring(activeRect.width, SPRING_CONFIG));
    pillHeight.set(withSpring(activeRect.height, SPRING_CONFIG));
    pillOpacity.set(1);
  }, [activeRect, pillHeight, pillOpacity, pillWidth, translateX, translateY]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
    ],
    width: pillWidth.get(),
    height: pillHeight.get(),
    opacity: pillOpacity.get(),
  }));

  return (
    <Animated.View
      pointerEvents="none"
      testID={testID}
      style={[styles.thumb, { borderRadius: radius }, style, thumbStyle]}
    />
  );
}

/**
 * Cross-platform (iOS / Android / Web) sliding segmented pill track
 * powered by Reanimated spring physics.
 */
export function SegmentedPillTrack({
  activeRect,
  children,
}: {
  activeRect?: SegmentRect;
  children: ReactNode;
}) {
  return (
    <View style={styles.track}>
      <View style={styles.innerRow}>
        <SlidingThumb activeRect={activeRect} />
        {children}
      </View>
    </View>
  );
}

/**
 * Reusable sliding indicator surface for both recessed segmented controls
 * and floating single-select chip/tab bars.
 */
export function SlidingPillContainer({
  activeRect,
  children,
  style,
  thumbStyle,
  thumbRadius = amberCellar.radii.pill,
  testID = "sliding-pill-thumb",
  accessibilityRole,
  accessibilityLabel,
}: {
  activeRect?: SegmentRect;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  thumbStyle?: StyleProp<ViewStyle>;
  thumbRadius?: number;
  testID?: string;
  accessibilityRole?: "tablist";
  accessibilityLabel?: string;
}) {
  return (
    <View
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      style={[styles.floatingRow, style]}
    >
      <SlidingThumb
        activeRect={activeRect}
        radius={thumbRadius}
        style={thumbStyle}
        testID={testID}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    padding: 3,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443855",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  innerRow: {
    position: "relative",
    flexDirection: "row",
    alignItems: "stretch",
    gap: 4,
  },
  floatingRow: {
    position: "relative",
    flexDirection: "row",
    alignItems: "stretch",
  },
  thumb: {
    position: "absolute",
    top: 0,
    left: 0,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
  },
});
