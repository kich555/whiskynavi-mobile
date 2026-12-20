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
import { amberCellar } from "@/constants/amber-cellar";
import { DisclosureIndicator } from "./disclosure";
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
              ? amberCellar.colors.surfaceHigh
              : Platform.OS === "ios"
                ? amberCellar.colors.surfaceContainer
                : "#201f1fe6",
          borderColor: focused ? amberCellar.colors.primary : "#53443899",
        },
      ]}
    >
      {glass ? (
        <GlassView
          pointerEvents="none"
          glassEffectStyle="clear"
          colorScheme="dark"
          tintColor="#1c1b1b55"
          isInteractive
          style={[StyleSheet.absoluteFill, s.glass]}
        />
      ) : null}
      <View pointerEvents="none" style={s.content}>
        <View style={s.copy}>
          <Text numberOfLines={1} style={s.name}>
            {name}
          </Text>
        </View>
        <DisclosureIndicator expanded={expanded}>
          <ChevronDown size={16} color={amberCellar.colors.primaryContainer} />
        </DisclosureIndicator>
      </View>
    </Pressable>
  );
}
const s = StyleSheet.create({
  button: {
    alignSelf: "center",
    maxWidth: "100%",
    minHeight: 40,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    borderWidth: 1,
    overflow: "hidden",
    marginTop: 14,
  },
  glass: { borderRadius: amberCellar.radii.pill },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  copy: { flexShrink: 1 },
  name: {
    color: colors.text,
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 18,
  },
});
