import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { ChevronDown } from "lucide-react-native";
import { colors } from "./ui";

/** A compact series selector; native glass stays confined to this control. */
export function SeriesPickerButton({
  name,
  expanded,
  onPress,
}: {
  name: string;
  expanded: boolean;
  onPress: () => void;
}) {
  const [reduceTransparency, setReduceTransparency] = useState(true);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let active = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (active) setReduceTransparency(value);
    });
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, 시리즈 선택`}
      accessibilityState={{ expanded }}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: glass
            ? "transparent"
            : pressed
              ? "#111719cc"
              : Platform.OS === "ios"
                ? "#111719"
                : "#11171999",
          borderColor: focused ? "#bdd2df" : "#ffffff24",
        },
      ]}
    >
      {glass ? (
        <GlassView
          pointerEvents="none"
          glassEffectStyle="clear"
          colorScheme="dark"
          tintColor="#090d1040"
          isInteractive
          style={[StyleSheet.absoluteFill, s.glass]}
        />
      ) : null}
      <View pointerEvents="none" style={s.content}>
        <View style={s.copy}>
          <Text style={s.name}>{name}</Text>
        </View>
        <ChevronDown
          size={16}
          color={colors.text}
          style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}
        />
      </View>
    </Pressable>
  );
}
const s = StyleSheet.create({
  button: {
    alignSelf: "center",
    maxWidth: "100%",
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    marginTop: 8,
  },
  glass: { borderRadius: 22 },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  copy: { flexShrink: 1 },
  name: {
    color: colors.text,
    fontFamily: "NaviSansBold",
    fontSize: 14,
    lineHeight: 22,
  },
});
