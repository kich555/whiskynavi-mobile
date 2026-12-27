import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { memo, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";

export const FLOATING_HEADER_BAR_HEIGHT = 56;

export function navigateBackOrFallback(fallbackHref: Href) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref);
  }
}

export const StackBackButton = memo(function StackBackButton({
  fallbackHref,
  label = "뒤로 가기",
}: {
  fallbackHref: Href;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => navigateBackOrFallback(fallbackHref)}
      style={({ pressed }) => [
        headerStyles.stackBackButton,
        pressed && headerStyles.pressed,
      ]}
    >
      <View {...decorativeIconAccessibility(Platform.OS)}>
        <ChevronLeft size={24} color={amberCellar.colors.onSurface} />
      </View>
    </Pressable>
  );
});

export const GlassHeaderButton = memo(function GlassHeaderButton({
  accessibilityLabel,
  onPress,
  icon,
  badgeCount,
  testID,
}: {
  accessibilityLabel: string;
  onPress: () => void;
  icon: ReactNode;
  badgeCount?: number;
  testID?: string;
}) {
  const useLiquidGlass =
    Platform.OS === "ios" &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable();
  const webGlassStyle: ViewStyle & { backdropFilter?: string } =
    Platform.OS === "web"
      ? { backdropFilter: "blur(14px) saturate(120%)" }
      : {};

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        headerStyles.glassButtonOuter,
        pressed && headerStyles.glassButtonPressed,
      ]}
    >
      <View
        style={[
          headerStyles.glassCircle,
          !useLiquidGlass && headerStyles.glassCircleFallback,
          webGlassStyle,
        ]}
      >
        {useLiquidGlass ? (
          <GlassView
            glassEffectStyle="regular"
            colorScheme="dark"
            tintColor="#1c1b1b88"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View
          style={headerStyles.glassIconWrap}
          {...decorativeIconAccessibility(Platform.OS)}
        >
          {icon}
        </View>
      </View>
      {badgeCount != null && badgeCount > 0 ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={headerStyles.badge}
        >
          <Text style={headerStyles.badgeText}>
            {badgeCount > 99 ? "99+" : String(badgeCount)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
});

export function FloatingGlassHeader({
  title,
  fallbackHref,
  backLabel = "뒤로 가기",
  scrollY,
  solid = false,
  rightActions,
  fadeStart = 120,
  fadeEnd = 210,
}: {
  title: string;
  fallbackHref: Href;
  backLabel?: string;
  scrollY?: SharedValue<number>;
  solid?: boolean;
  rightActions?: ReactNode;
  fadeStart?: number;
  fadeEnd?: number;
}) {
  const insets = useSafeAreaInsets();
  const fallbackScrollY = useSharedValue(0);
  const activeScrollY = scrollY ?? fallbackScrollY;

  const solidBarStyle = useAnimatedStyle(() => {
    const progress = solid
      ? 1
      : interpolate(
          activeScrollY.value,
          [fadeStart, fadeEnd],
          [0, 1],
          Extrapolation.CLAMP,
        );
    return { opacity: progress };
  });

  const scrimStyle = useAnimatedStyle(() => {
    const opacity = solid
      ? 0
      : interpolate(
          activeScrollY.value,
          [fadeStart, fadeEnd],
          [1, 0],
          Extrapolation.CLAMP,
        );
    return { opacity };
  });

  const titleStyle = useAnimatedStyle(() => {
    const progress = solid
      ? 1
      : interpolate(
          activeScrollY.value,
          [fadeStart + 20, fadeEnd],
          [0, 1],
          Extrapolation.CLAMP,
        );
    return {
      opacity: progress,
      transform: [
        {
          translateY: interpolate(
            progress,
            [0, 1],
            [4, 0],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  return (
    <View
      pointerEvents="box-none"
      style={[
        headerStyles.overlayRoot,
        { height: insets.top + FLOATING_HEADER_BAR_HEIGHT },
      ]}
    >
      {/* Subtle top scrim keeps glass buttons legible over bright photography */}
      <Animated.View
        pointerEvents="none"
        style={[
          headerStyles.scrimWrap,
          { height: insets.top + FLOATING_HEADER_BAR_HEIGHT + 36 },
          scrimStyle,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={["#131313a8", "#13131340", "#13131300"]}
          locations={[0, 0.58, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Solid Monochrome Noir header fades in as the hero scrolls out */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, headerStyles.solidBar, solidBarStyle]}
      />

      <View
        pointerEvents="box-none"
        style={[headerStyles.barInner, { paddingTop: insets.top }]}
      >
        <View pointerEvents="box-none" style={headerStyles.barRow}>
          <GlassHeaderButton
            accessibilityLabel={backLabel}
            onPress={() => navigateBackOrFallback(fallbackHref)}
            icon={
              <ChevronLeft size={22} color={amberCellar.colors.onSurface} />
            }
          />

          <Animated.View
            pointerEvents="none"
            style={[headerStyles.titleWrap, titleStyle]}
          >
            <Text numberOfLines={1} style={headerStyles.titleText}>
              {title}
            </Text>
          </Animated.View>

          <View pointerEvents="box-none" style={headerStyles.rightActions}>
            {rightActions}
          </View>
        </View>
      </View>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  stackBackButton: {
    width: 44,
    height: 44,
    marginLeft: Platform.OS === "ios" ? -8 : 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  pressed: {
    opacity: 0.72,
  },
  overlayRoot: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  scrimWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  solidBar: {
    backgroundColor: amberCellar.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.hairline,
  },
  barInner: {
    flex: 1,
    justifyContent: "center",
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 14,
  },
  barRow: {
    height: FLOATING_HEADER_BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  glassButtonOuter: {
    width: 40,
    height: 40,
    position: "relative",
  },
  glassButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.94 }],
  },
  glassCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e0c29144",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  glassCircleFallback: {
    backgroundColor: "rgba(24, 23, 22, 0.76)",
  },
  glassIconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: amberCellar.colors.primaryContainer,
    borderWidth: 1.5,
    borderColor: amberCellar.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 12,
    color: amberCellar.colors.onPrimaryContainer,
    ...tabularNums,
  },
});
