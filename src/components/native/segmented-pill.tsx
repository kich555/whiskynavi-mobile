import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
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
  width: number;
  height: number;
};

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 260,
  mass: 0.82,
  reduceMotion: ReduceMotion.System,
};

function useGlassEnabled() {
  const [opaque, setOpaque] = useState(false);
  useEffect(() => {
    if (Platform.OS === "web") {
      if (typeof window === "undefined" || !window.matchMedia) return;
      const media = window.matchMedia("(prefers-reduced-transparency: reduce)");
      const update = () => setOpaque(media.matches);
      update();
      media.addEventListener("change", update);
      return () => media.removeEventListener("change", update);
    }
    if (Platform.OS !== "ios") return;
    let active = true;
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (active) setOpaque(value);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setOpaque,
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return !opaque;
}

/**
 * Cross-platform sliding segmented pill track with native iOS Liquid Glass
 * glassmorphism (expo-glass-effect) and 120fps Reanimated sliding thumb.
 */
export function SegmentedPillTrack({
  activeRect,
  children,
}: {
  activeRect?: SegmentRect;
  children: ReactNode;
}) {
  const glassEnabled = useGlassEnabled();
  const isIosLiquidGlass =
    glassEnabled &&
    Platform.OS === "ios" &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable();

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

  const webGlass: ViewStyle & { backdropFilter?: string } =
    Platform.OS === "web" && glassEnabled
      ? { backdropFilter: "blur(20px) saturate(135%)" }
      : {};

  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: isIosLiquidGlass
            ? "#1c1b1b66"
            : Platform.OS === "web" && glassEnabled
              ? "#201f1fcc"
              : amberCellar.colors.surfaceContainer,
          borderColor: isIosLiquidGlass ? "#e0c2913d" : "#53443855",
        },
        webGlass,
      ]}
    >
      {/* iOS Liquid Glass frosted backdrop */}
      {isIosLiquidGlass ? (
        <GlassView
          pointerEvents="none"
          glassEffectStyle="regular"
          colorScheme="dark"
          tintColor="#201f1f88"
          style={[StyleSheet.absoluteFill, styles.glassRadius]}
        />
      ) : null}

      {/* Specular glass rim sheen */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isIosLiquidGlass
            ? ["#ffffff24", "#ffffff08", "#ffffff00"]
            : ["#ffffff0e", "#ffffff03", "#ffffff00"]
        }
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Inner coordinate space matching each tab's onLayout x/width */}
      <View style={styles.innerRow}>
        <Animated.View
          pointerEvents="none"
          testID="section-tab-sliding-thumb"
          style={[styles.thumb, thumbStyle]}
        >
          {isIosLiquidGlass ? (
            <GlassView
              pointerEvents="none"
              glassEffectStyle="clear"
              colorScheme="dark"
              tintColor="#d98a3ce8"
              isInteractive
              style={[StyleSheet.absoluteFill, styles.glassRadius]}
            />
          ) : (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: amberCellar.colors.primaryContainer },
              ]}
            />
          )}
          <LinearGradient
            pointerEvents="none"
            colors={
              isIosLiquidGlass
                ? ["#ffffff45", "#ffffff10", "#00000014"]
                : ["#ffffff26", "#ffffff05", "#00000010"]
            }
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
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
    overflow: "hidden",
    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.34)",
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
    borderWidth: 1,
    borderColor: "#ffb87766",
    overflow: "hidden",
    boxShadow: "0 2px 10px rgba(217, 138, 60, 0.32)",
  },
  glassRadius: {
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
  },
});
