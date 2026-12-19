import { useEffect, useRef, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { amberCellar } from "@/constants/amber-cellar";

export type SegmentRect = {
  x: number;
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
  const initialized = useRef(false);
  const translateX = useSharedValue(activeRect?.x ?? 0);
  const pillWidth = useSharedValue(activeRect?.width ?? 0);
  const pillHeight = useSharedValue(activeRect?.height ?? 36);
  const pillOpacity = useSharedValue(activeRect ? 1 : 0);

  useEffect(() => {
    if (!activeRect || activeRect.width <= 0) return;
    if (!initialized.current) {
      initialized.current = true;
      translateX.set(activeRect.x);
      pillWidth.set(activeRect.width);
      pillHeight.set(activeRect.height);
      pillOpacity.set(1);
      return;
    }
    translateX.set(withSpring(activeRect.x, SPRING_CONFIG));
    pillWidth.set(withSpring(activeRect.width, SPRING_CONFIG));
    pillHeight.set(withSpring(activeRect.height, SPRING_CONFIG));
    pillOpacity.set(1);
  }, [activeRect, pillHeight, pillOpacity, pillWidth, translateX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
    width: pillWidth.get(),
    height: pillHeight.get(),
    opacity: pillOpacity.get(),
  }));

  return (
    <View style={styles.track}>
      <View style={styles.innerRow}>
        <Animated.View
          pointerEvents="none"
          testID="section-tab-sliding-thumb"
          style={[styles.thumb, thumbStyle]}
        />
        {children}
      </View>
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
    alignItems: "center",
    gap: 4,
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
