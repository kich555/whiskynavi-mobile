import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text } from "react-native";
import { Link, type Href } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Pencil } from "lucide-react-native";
import { amberCellar } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";

export function ComposeButton({
  href,
  testID,
}: {
  href: Href;
  testID?: string;
}) {
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <Link href={href} asChild>
      <Pressable
        testID={testID}
        accessibilityRole="link"
        accessibilityLabel="글쓰기"
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...s.button,
          opacity: pressed ? 0.86 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
          ...(focused
            ? {
                outlineColor: amberCellar.colors.primary,
                outlineWidth: 2,
                outlineStyle: "solid" as const,
              }
            : {}),
        }}
      >
        <LinearGradient
          pointerEvents="none"
          colors={["#ffffff2e", "#ffffff00"]}
          style={StyleSheet.absoluteFill}
        />
        <Pencil
          {...decorativeIconAccessibility(Platform.OS)}
          size={16}
          strokeWidth={2.2}
          color={amberCellar.colors.onPrimaryContainer}
          pointerEvents="none"
        />
        <Text
          {...decorativeIconAccessibility(Platform.OS)}
          style={s.label}
          pointerEvents="none"
        >
          글쓰기
        </Text>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  button: {
    position: "absolute",
    bottom: 20,
    right: 16,
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
    borderWidth: 1,
    borderColor: "#ffb87740",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    overflow: "hidden",
    boxShadow: "0 10px 24px rgba(0, 0, 0, 0.48)",
  },
  label: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onPrimaryContainer,
  },
});
