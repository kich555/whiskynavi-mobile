import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
} from "react-native";
import { Link, type Href } from "expo-router";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { Pencil } from "lucide-react-native";
import { colors } from "@/components/native/ui";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";

export function ComposeButton({ href }: { href: Href }) {
  const [reduceTransparency, setReduceTransparency] = useState(true);
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let active = true;
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (active) setReduceTransparency(value);
      })
      .catch(() => {});
    const listener = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setReduceTransparency,
    );
    return () => {
      active = false;
      listener.remove();
    };
  }, []);
  const glass =
    Platform.OS === "ios" &&
    !reduceTransparency &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="글쓰기"
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...s.button,
          backgroundColor: glass ? "transparent" : "#d3e8f5",
          // Glass needs full alpha, including its parents, to sample the feed.
          opacity: !glass && pressed ? 0.72 : 1,
          transform: [{ scale: glass && pressed ? 0.94 : 1 }],
          ...(focused
            ? {
                outlineColor: "#bdd2df",
                outlineWidth: 2,
                outlineStyle: "solid" as const,
              }
            : {}),
        }}
      >
        {glass ? (
          <GlassView
            {...decorativeIconAccessibility(Platform.OS)}
            pointerEvents="none"
            glassEffectStyle="regular"
            colorScheme="dark"
            tintColor="#4f718c66"
            isInteractive
            style={[StyleSheet.absoluteFill, s.glass]}
          />
        ) : null}
        <Pencil
          {...decorativeIconAccessibility(Platform.OS)}
          size={23}
          color={glass ? colors.text : colors.background}
          pointerEvents="none"
        />
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  button: {
    position: "absolute",
    bottom: 24,
    right: 16,
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  glass: { borderRadius: 16 },
});
