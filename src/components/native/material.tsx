import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";

import { amberCellar } from "@/constants/amber-cellar";

export const material = {
  fill: amberCellar.colors.surfaceContainer,
  edge: amberCellar.colors.subtleBorder,
  highlight: "#e0c29144",
  focus: amberCellar.colors.primary,
  pearl: amberCellar.colors.primaryContainer,
  selected: "#d98a3c29",
  shadow: "0 8px 24px rgba(0, 0, 0, 0.36)",
};

// Only floating sheets sample their background. Scrolling controls use cheap reflections.
export function GlassBackdrop({ dark = false }: { dark?: boolean }) {
  const [opaque, setOpaque] = useState(true);
  useEffect(() => {
    if (Platform.OS === "web") {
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
    const event = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setOpaque,
    );
    return () => {
      active = false;
      event.remove();
    };
  }, []);
  const webBlur: ViewStyle & { backdropFilter?: string } =
    Platform.OS === "web" && !opaque
      ? { backdropFilter: "blur(24px) saturate(115%)" }
      : {};
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: dark
            ? opaque
              ? amberCellar.colors.surfaceLowest
              : "#0e0e0ed9"
            : opaque
              ? amberCellar.colors.surfaceHigh
              : "#2a2a2af0",
        },
        webBlur,
      ]}
    >
      {!opaque &&
      Platform.OS === "ios" &&
      isGlassEffectAPIAvailable() &&
      isLiquidGlassAvailable() ? (
        <GlassView
          glassEffectStyle="regular"
          colorScheme="dark"
          tintColor={dark ? "#0e0e0e70" : "#2a2a2a88"}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <LinearGradient
        colors={
          dark
            ? ["#ffffff06", "#ffffff00", "#ffffff00"]
            : ["#e0c29114", "#ffffff00", "#ffffff04"]
        }
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
