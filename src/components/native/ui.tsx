import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { Check, ImageIcon, LogIn, X } from "lucide-react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { material } from "./material";
import {
  Link,
  router,
  type Href,
  usePathname,
  useUnstableGlobalHref,
} from "expo-router";
import {
  type ComponentRef,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  useWindowDimensions,
  Alert,
  FlatList,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type KeyDownEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { SlidingPillContainer, useSlidingSegments } from "./segmented-pill";
import { Skeleton, type SkeletonProps } from "./skeleton";
import { useSession } from "@/lib/providers";

export const colors = {
  background: amberCellar.colors.surface,
  surface: amberCellar.colors.surfaceLow,
  surfaceLow: amberCellar.colors.surfaceLow,
  surfaceContainer: amberCellar.colors.surfaceContainer,
  surfaceHigh: amberCellar.colors.surfaceHigh,
  surfaceHighest: amberCellar.colors.surfaceHighest,
  surfaceLowest: amberCellar.colors.surfaceLowest,
  text: amberCellar.colors.onSurface,
  textVariant: amberCellar.colors.onSurfaceVariant,
  muted: amberCellar.colors.outline,
  accent: amberCellar.colors.primary,
  primary: amberCellar.colors.primary,
  primaryContainer: amberCellar.colors.primaryContainer,
  onPrimary: amberCellar.colors.onPrimaryContainer,
  secondary: amberCellar.colors.secondary,
  onSecondary: amberCellar.colors.onSecondary,
  tertiary: amberCellar.colors.tertiary,
  line: amberCellar.colors.hairline,
  outlineVariant: amberCellar.colors.outlineVariant,
  danger: amberCellar.colors.error,
  commerce: amberCellar.colors.primaryContainer,
  available: amberCellar.colors.tertiary,
};
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  title: {
    fontFamily: "NaviSansBold",
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 36,
  },
  heading: {
    fontFamily: "NaviSansBold",
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 28,
  },
  text: {
    fontFamily: "NaviSans",
    color: colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  muted: {
    fontFamily: "NaviSans",
    color: colors.muted,
    fontSize: 14,
    lineHeight: 22,
  },
  error: {
    fontFamily: "NaviSans",
    color: colors.danger,
    fontSize: 15,
    lineHeight: 23,
  },
  section: {
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 14,
    borderCurve: "continuous",
    padding: 14,
    fontFamily: "NaviSansMedium",
    color: colors.text,
    fontSize: 16,
    backgroundColor: "transparent",
  },
  button: {
    minHeight: 52,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    paddingVertical: 12,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: amberCellar.colors.primaryContainer,
    borderWidth: 1,
    borderColor: "#ffb87740",
    overflow: "hidden",
    boxShadow: material.shadow,
  },
  buttonText: {
    flexShrink: 1,
    textAlign: "center",
    fontFamily: "NaviSansBold",
    color: amberCellar.colors.onPrimaryContainer,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
  },
  link: {
    fontFamily: "NaviSansMedium",
    color: colors.text,
    fontSize: 14,
    lineHeight: 24,
    paddingVertical: 12,
    fontWeight: "500",
  },
  image: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: colors.background,
    borderRadius: 0,
    borderCurve: "continuous",
  },
});
export function Label({
  children,
  muted = false,
}: {
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <Text selectable style={muted ? styles.muted : styles.text}>
      {children}
    </Text>
  );
}
export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}
export function Action({
  title,
  onPress,
  disabled,
  accessibilityLabel,
  secondary = false,
  leading,
  size = "regular",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  secondary?: boolean;
  leading?: ReactNode;
  size?: "regular" | "compact";
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      testID={title === "로그인" ? "action-sign-in" : undefined}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === "compact"
          ? {
              minHeight: 48,
              paddingHorizontal: 10,
              paddingVertical: 10,
              borderRadius: 12,
            }
          : null,
        secondary
          ? {
              backgroundColor: pressed
                ? amberCellar.colors.surfaceHigh
                : amberCellar.colors.surfaceContainer,
              borderColor: amberCellar.colors.subtleBorder,
            }
          : null,
        { opacity: disabled ? 0.42 : pressed ? 0.84 : 1 },
        focused
          ? { borderColor: material.focus, boxShadow: "0 0 0 2px #ffb87755" }
          : null,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={
          secondary ? ["#ffffff08", "#ffffff00"] : ["#ffffff28", "#ffffff00"]
        }
        style={StyleSheet.absoluteFill}
      />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {leading ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            {leading}
          </View>
        ) : null}
        <Text
          style={[
            styles.buttonText,
            size === "compact"
              ? {
                  fontSize: 14,
                  lineHeight: 22,
                  flexShrink: 1,
                  textAlign: "center",
                }
              : null,
            secondary ? { color: colors.text } : null,
          ]}
        >
          {title}
        </Text>
      </View>
    </Pressable>
  );
}
export function NavLink({
  href,
  children,
  onPress,
  dismissTo,
}: {
  href: string;
  children: ReactNode;
  onPress?: () => void;
  dismissTo?: boolean;
}) {
  return (
    <Link
      href={href as Href}
      style={styles.link}
      onPress={onPress}
      dismissTo={dismissTo}
    >
      {children}
    </Link>
  );
}
// Flatten styles before the Expo Router slot merges them on web and native.
export function SurfaceLink({
  href,
  dismissTo,
  children,
  style,
  testID,
  accessibilityLabel,
}: {
  href: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
  dismissTo?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <Link href={href as Href} dismissTo={dismissTo} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          minHeight: 48,
          ...StyleSheet.flatten(style),
          opacity: pressed ? 0.72 : 1,
          ...(focused
            ? {
                outlineColor: material.focus,
                outlineWidth: 2,
                outlineStyle: "solid" as const,
              }
            : {}),
        }}
      >
        {children}
      </Pressable>
    </Link>
  );
}
export function Field({
  label,
  error,
  inputRef,
  trailing,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  inputRef?: import("react").Ref<ComponentRef<typeof TextInput>>;
  trailing?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text
        style={{ ...styles.muted, fontSize: 13, fontFamily: "NaviSansMedium" }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          minHeight: 54,
          borderWidth: 1,
          borderRadius: 16,
          borderCurve: "continuous",
          paddingRight: trailing ? 6 : 0,
          backgroundColor: focused
            ? amberCellar.colors.surfaceContainer
            : amberCellar.colors.surfaceLow,
          borderColor: error
            ? colors.danger
            : focused
              ? amberCellar.colors.primaryContainer
              : amberCellar.colors.subtleBorder,
          boxShadow: focused ? "0 0 0 2px #d98a3c33" : "none",
        }}
      >
        <TextInput
          ref={inputRef}
          aria-invalid={Boolean(error)}
          accessibilityHint={error}
          aria-describedby={error ? `${props.nativeID}-error` : undefined}
          testID={
            label === "이메일 주소"
              ? "field-email"
              : label === "비밀번호"
                ? "field-password"
                : label === "제목"
                  ? "field-title"
                  : label === "내용"
                    ? "field-content"
                    : label === "주문자 이름"
                      ? "field-customer-name"
                      : label === "연락처"
                        ? "field-customer-phone"
                        : label === "이메일"
                          ? "field-customer-email"
                          : label === "배송 주소 (우편번호·상세주소 포함)"
                            ? "field-delivery-address"
                            : undefined
          }
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          {...props}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[
            styles.input,
            Platform.OS === "web" ? { outlineWidth: 0 } : null,
            { flex: 1 },
            props.multiline
              ? { minHeight: 140, textAlignVertical: "top" }
              : null,
            props.style,
            error ? { borderColor: colors.danger } : null,
          ]}
        />
        {trailing}
      </View>
      {error ? (
        <Text
          nativeID={`${props.nativeID}-error`}
          accessibilityLiveRegion="polite"
          style={styles.error}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
export function ChoiceRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const [focused, setFocused] = useState(false);
  // RN Web 0.21 handles Enter for checkbox roles, but reserves Space for buttons.
  const keyboardProps =
    Platform.OS === "web"
      ? {
          onKeyDown: (
            event: KeyDownEvent | import("react").KeyboardEvent<HTMLElement>,
          ) => {
            const keyEvent = "key" in event ? event : event.nativeEvent;
            if (
              keyEvent.key === " " &&
              !keyEvent.altKey &&
              !keyEvent.ctrlKey &&
              !keyEvent.metaKey
            ) {
              event.preventDefault();
              if (!keyEvent.repeat) onChange(!checked);
            }
          },
        }
      : {};
  return (
    <Pressable
      {...keyboardProps}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      aria-checked={checked}
      accessibilityState={{ checked }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 16,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: focused
          ? material.focus
          : checked
            ? "#d98a3c80"
            : amberCellar.colors.subtleBorder,
        backgroundColor: checked
          ? material.selected
          : pressed
            ? amberCellar.colors.surfaceHigh
            : amberCellar.colors.surfaceLow,
        opacity: pressed ? 0.8 : 1,
        overflow: "hidden",
      })}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[checked ? "#ffb87712" : "#ffffff04", "#ffffff00"]}
        style={StyleSheet.absoluteFill}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: 26,
          height: 26,
          borderRadius: 9,
          borderCurve: "continuous",
          borderWidth: 1,
          borderColor: checked
            ? amberCellar.colors.primary
            : amberCellar.colors.outline,
          backgroundColor: checked
            ? amberCellar.colors.primaryContainer
            : amberCellar.colors.surfaceContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked ? (
          <Check
            size={17}
            strokeWidth={2.5}
            color={amberCellar.colors.onPrimaryContainer}
          />
        ) : null}
      </View>
      <Text
        style={[
          styles.text,
          {
            flex: 1,
            fontFamily: checked ? "NaviSansMedium" : "NaviSans",
            fontSize: 15,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function FilterChip({
  label,
  selected,
  onPress,
  compact = false,
  onLayout,
  hasSlidingThumb = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  compact?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
  hasSlidingThumb?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const progress = useSharedValue(selected ? 1 : 0);
  const thumbMode = useSharedValue(hasSlidingThumb ? 1 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    thumbMode.set(hasSlidingThumb ? 1 : 0);
  }, [hasSlidingThumb, thumbMode]);

  useEffect(() => {
    progress.set(
      withTiming(selected ? 1 : 0, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [progress, selected]);

  const animatedSurface = useAnimatedStyle(() => {
    const activeFill =
      thumbMode.get() === 1
        ? "rgba(217, 138, 60, 0)"
        : amberCellar.colors.primaryContainer;
    const activeBorder =
      thumbMode.get() === 1
        ? "rgba(217, 138, 60, 0)"
        : amberCellar.colors.primaryContainer;
    return {
      backgroundColor: interpolateColor(
        progress.get(),
        [0, 1],
        [amberCellar.colors.surfaceContainer, activeFill],
      ),
      borderColor: interpolateColor(
        progress.get(),
        [0, 1],
        ["rgba(83, 68, 56, 0.33)", activeBorder],
      ),
      transform: [{ scale: scale.get() }],
    };
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-pressed={selected}
      onLayout={onLayout}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPressIn={() =>
        scale.set(
          withSpring(0.96, {
            damping: 20,
            stiffness: 360,
            reduceMotion: ReduceMotion.System,
          }),
        )
      }
      onPressOut={() =>
        scale.set(
          withSpring(1, {
            damping: 18,
            stiffness: 320,
            reduceMotion: ReduceMotion.System,
          }),
        )
      }
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
    >
      <Animated.View
        style={[
          {
            minHeight: compact ? 36 : 44,
            paddingHorizontal: compact ? 14 : 16,
            paddingVertical: compact ? 7 : 10,
            borderRadius: amberCellar.radii.pill,
            borderCurve: "continuous",
            borderWidth: 1,
            boxShadow: focused ? "0 0 0 2px #ffb87744" : "none",
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          },
          animatedSurface,
          focused ? { borderColor: material.focus } : null,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={[selected ? "#ffffff20" : "#ffffff05", "#ffffff00"]}
          style={StyleSheet.absoluteFill}
        />
        <Text
          style={{
            ...styles.text,
            fontSize: compact ? 13 : 14,
            lineHeight: compact ? 18 : 20,
            fontFamily: selected ? "NaviSansBold" : "NaviSansMedium",
            color: selected
              ? amberCellar.colors.onPrimaryContainer
              : amberCellar.colors.onSurfaceVariant,
          }}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return <ChoiceRow label={label} checked={value} onChange={onChange} />;
}

export function Message({ error }: { error: unknown }) {
  return error ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {error instanceof Error ? error.message : String(error)}
    </Text>
  ) : null;
}
export function Photo({
  uri,
  label,
  backgroundColor = colors.background,
  aspectRatio,
  fill = false,
}: {
  uri?: string;
  label: string;
  backgroundColor?: string;
  aspectRatio?: number;
  fill?: boolean;
}) {
  const [failedUri, setFailedUri] = useState<string>();
  const [loadedUri, setLoadedUri] = useState<string>();
  return (
    <View
      style={[
        styles.image,
        fill
          ? { width: "100%", height: "100%", aspectRatio: undefined }
          : aspectRatio != null
            ? { aspectRatio }
            : null,
        { backgroundColor },
      ]}
    >
      {!uri || failedUri === uri ? (
        <View
          accessibilityLabel={`${label} 이미지 없음`}
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: amberCellar.colors.surfaceContainer,
              alignItems: "center",
              justifyContent: "center",
            },
          ]}
        >
          <ImageIcon
            size={40}
            color={amberCellar.colors.outline}
            strokeWidth={1.5}
          />
        </View>
      ) : (
        <Image
          source={{ uri }}
          accessibilityLabel={label}
          contentFit="contain"
          onLoad={() => setLoadedUri(uri)}
          onError={() => setFailedUri(uri)}
          style={StyleSheet.absoluteFill}
        />
      )}
      {uri && failedUri !== uri && loadedUri !== uri ? (
        <View style={StyleSheet.absoluteFill}>
          <Loading variant="media" label={`${label} 이미지 불러오는 중`} />
        </View>
      ) : null}
    </View>
  );
}
export function Gallery({
  images,
  label,
  surface = colors.background,
  imagePadding = 16,
  empty,
  onImagePress,
}: {
  images: (string | undefined)[];
  label: string;
  surface?: string;
  imagePadding?: number;
  empty?: ReactNode;
  onImagePress?: (uri: string) => void;
}) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const unique = [
    ...new Set(images.filter((uri): uri is string => Boolean(uri))),
  ];
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ gap: 12 }}
    >
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) =>
          setIndex(
            Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1)),
          )
        }
      >
        {unique.map((uri) => (
          <View
            key={uri}
            style={{
              width: width || 300,
              padding: imagePadding,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: surface,
            }}
          >
            {onImagePress ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${label} 이미지 확대`}
                onPress={() => onImagePress(uri)}
              >
                <Photo uri={uri} label={label} backgroundColor="transparent" />
              </Pressable>
            ) : (
              <Photo uri={uri} label={label} backgroundColor="transparent" />
            )}
          </View>
        ))}
      </ScrollView>
      {unique.length === 0 ? (empty ?? <Photo label={label} />) : null}
      {unique.length > 1 ? (
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Action
            secondary
            title="이전 이미지"
            disabled={index === 0}
            onPress={() => {
              const next = Math.max(0, index - 1);
              setIndex(next);
              scroll.current?.scrollTo({ x: next * width, animated: false });
            }}
          />
          <Text accessibilityLiveRegion="polite" style={styles.muted}>
            {index + 1} / {unique.length}
          </Text>
          <Action
            secondary
            title="다음 이미지"
            disabled={index >= unique.length - 1}
            onPress={() => {
              const next = Math.min(unique.length - 1, index + 1);
              setIndex(next);
              scroll.current?.scrollTo({ x: next * width, animated: false });
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
export function Screen({
  extendBehindTabBar = false,
  title,
  children,
  refresh,
  refreshing = false,
  contentStyle,
  scrollRef,
  onViewportLayout,
}: {
  extendBehindTabBar?: boolean;
  scrollRef?: import("react").Ref<ComponentRef<typeof ScrollView>>;
  title?: string;
  children: ReactNode;
  contentStyle?: import("react-native").StyleProp<
    import("react-native").ViewStyle
  >;
  refresh?: () => void;
  refreshing?: boolean;
  onViewportLayout?: (height: number) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView
      edges={
        extendBehindTabBar ? ["left", "right"] : ["left", "right", "bottom"]
      }
      style={styles.screen}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          onLayout={
            onViewportLayout
              ? ({ nativeEvent }) => {
                  if (nativeEvent.layout.height > 0)
                    onViewportLayout(nativeEvent.layout.height);
                }
              : undefined
          }
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior={
            extendBehindTabBar ? "never" : "automatic"
          }
          refreshControl={
            refresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refresh}
                tintColor={colors.accent}
              />
            ) : undefined
          }
          contentContainerStyle={[
            styles.content,
            contentStyle,
            extendBehindTabBar && {
              // The hero can extend under tabs, but the final content must
              // scroll clear of the floating bar and home indicator.
              paddingBottom:
                Platform.OS === "android"
                  ? 24
                  : Math.max(insets.bottom, 88) + 24,
            },
          ]}
        >
          {title ? (
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          ) : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Loading(props: SkeletonProps) {
  return <Skeleton {...props} />;
}
export function LoginNotice({
  description = "이 서비스를 이용하시려면 로그인해 주세요.",
}: {
  description?: string;
}) {
  const returnPath = useUnstableGlobalHref();
  return (
    <View
      style={{
        width: "100%",
        maxWidth: 480,
        alignSelf: "center",
        marginVertical: 28,
        padding: 24,
        paddingVertical: 32,
        gap: 24,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: 16,
      }}
    >
      <View style={{ gap: 10 }}>
        <Text
          accessibilityRole="header"
          style={[
            styles.text,
            {
              fontFamily: "NaviSansBold",
              fontSize: 20,
              lineHeight: 28,
              textAlign: "center",
            },
          ]}
        >
          로그인이 필요합니다
        </Text>
        <Text style={[styles.muted, { lineHeight: 22, textAlign: "center" }]}>
          {description}
        </Text>
      </View>
      <Action
        title="로그인하고 계속하기"
        leading={<LogIn size={20} color={colors.onPrimary} />}
        onPress={() =>
          router.push({
            pathname: "/sign-in",
            params: { callbackUrl: returnPath },
          })
        }
      />
    </View>
  );
}
export function RequireAuth({ children }: { children: ReactNode }) {
  const { ready, signedIn } = useSession();
  const pathname = usePathname();
  if (!ready)
    return (
      <Screen>
        <Loading
          variant={pathname.startsWith("/my-page") ? "account" : "form"}
          label="로그인 정보 확인 중"
        />
      </Screen>
    );
  if (!signedIn)
    return (
      <Screen>
        <LoginNotice />
      </Screen>
    );
  return children;
}
export function Quantity({
  value,
  onChange,
  max = 99,
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
}) {
  return (
    <View style={styles.row}>
      <Action
        size="compact"
        title="−"
        accessibilityLabel="수량 줄이기"
        secondary
        disabled={value <= 1}
        onPress={() => onChange(value - 1)}
      />
      <Label>{value}개</Label>
      <Action
        size="compact"
        title="+"
        accessibilityLabel="수량 늘리기"
        secondary
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
      />
    </View>
  );
}
export function confirmAction(
  title: string,
  message: string,
  action: () => void,
) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: "돌아가기", style: "cancel" },
    { text: "확인", style: "destructive", onPress: action },
  ]);
}
export function InfiniteList<T extends { id?: number }>({
  title,
  items,
  renderItem,
  hasNext,
  header,
  loading,
  error,
  refresh,
  columns = 1,
  columnGap = 12,
  rowGap,
  intro,
  skeleton,
  loadMore,
  loadingMore = false,
  refreshing = false,
  nextError,
  compact = false,
  hideTitle = false,
  footer,
  emptyContent,
  emptyText = "표시할 항목이 없습니다.",
  endText = "모두 확인했어요",
}: {
  intro?: ReactNode;
  skeleton?: ReactNode;
  footer?: ReactNode;
  emptyContent?: ReactNode;
  emptyText?: string;
  endText?: string;
  columnGap?: number;
  rowGap?: number;
  columns?: number;
  title: string;
  items: T[];
  renderItem: (item: T) => ReactNode;
  hasNext: boolean;
  header?: ReactNode;
  loading: boolean;
  error: unknown;
  refresh: () => void;
  loadMore: () => void;
  loadingMore?: boolean;
  refreshing?: boolean;
  nextError?: unknown;
  compact?: boolean;
  hideTitle?: boolean;
}) {
  const { width } = useWindowDimensions();
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={styles.screen}>
      <FlatList
        key={columns}
        testID="infinite-list"
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: columnGap } : undefined}
        data={items}
        keyExtractor={(item, i) =>
          item.id != null ? String(item.id) : String(i)
        }
        contentContainerStyle={[
          styles.content,
          intro ? { paddingTop: 0 } : null,
          hideTitle ? { paddingTop: 0 } : null,
          compact ? { gap: 0 } : null,
          rowGap != null ? { gap: rowGap } : null,
        ]}
        keyboardShouldPersistTaps="handled"
        refreshing={refreshing}
        onRefresh={refresh}
        onEndReached={() => {
          if (!nextError) loadMore();
        }}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <View
            style={{
              gap: hideTitle ? 0 : 16,
              paddingBottom: compact && !hideTitle ? 12 : 0,
            }}
          >
            {hideTitle
              ? null
              : (intro ?? (
                  <Text accessibilityRole="header" style={styles.title}>
                    {title}
                  </Text>
                ))}
            {header}
            <Message error={error} />
            {error && items.length ? (
              <Action secondary title="목록 다시 불러오기" onPress={refresh} />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              compact ? undefined : styles.section,
              columns > 1
                ? {
                    flex: 1,
                    maxWidth:
                      (Math.min(width, 760) - 32 - columnGap * (columns - 1)) /
                      columns,
                    borderBottomWidth: 0,
                    paddingVertical: 0,
                    marginBottom: 12,
                    gap: 0,
                  }
                : null,
            ]}
          >
            {renderItem(item)}
          </View>
        )}
        ListEmptyComponent={
          // VirtualizedList injects onLayout and style into this element.
          // Keep a native host here, including for caller-provided skeletons.
          <View>
            {loading ? (
              (skeleton ?? (
                <Loading
                  variant={columns > 1 ? "cards" : "rows"}
                  columns={columns}
                />
              ))
            ) : error ? (
              <Action title="다시 불러오기" onPress={refresh} />
            ) : (
              (emptyContent ??
              (emptyText ? <Label muted>{emptyText}</Label> : null))
            )}
          </View>
        }
        ListFooterComponent={
          <View style={{ gap: 16, paddingTop: 16 }}>
            <Message error={nextError} />
            {loadingMore ? (
              <Loading variant="inline" label="추가 목록 불러오는 중" />
            ) : hasNext ? (
              <Action
                title={nextError ? "추가 목록 다시 불러오기" : "더 보기"}
                secondary
                onPress={loadMore}
              />
            ) : items.length && endText ? (
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.muted, { textAlign: "center", fontSize: 12 }]}
              >
                {endText}
              </Text>
            ) : null}
            {footer}
          </View>
        }
      />
    </SafeAreaView>
  );
}
export function useTask() {
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState<unknown>(null);
  const run = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err);
    } finally {
      lock.current = false;
      setPending(false);
    }
  };
  return { pending, error, run, clearError: () => setError(null) };
}
export const money = (value?: number) =>
  value == null ? "-" : `${value.toLocaleString("ko-KR")}원`;
export const date = (value?: string) =>
  value ? new Date(value).toLocaleString("ko-KR") : "-";
export function go(path: string) {
  router.push(path as Href);
}

const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);

export function Sheet({
  returnFocusRef,
  footer,
  fullScreen = false,
  maxHeight = "86%",
  renderHeader,
  eyebrow,
  badge,
  visible,
  title,
  onDismiss,
  children,
}: {
  returnFocusRef?: import("react").RefObject<ComponentRef<typeof View> | null>;
  footer?: ReactNode;
  fullScreen?: boolean;
  maxHeight?: ViewStyle["maxHeight"];
  renderHeader?: (dismiss: () => void) => ReactNode;
  eyebrow?: string;
  badge?: string;
  visible: boolean;
  title: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const offset = useSharedValue(0);
  const origin = useSharedValue(0);
  const sheetHeight = useSharedValue(0);
  const closing = useSharedValue(false);
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const focusHeading = useCallback(() => {
    if (Platform.OS !== "web" && heading.current)
      AccessibilityInfo.sendAccessibilityEvent(heading.current, "focus");
  }, []);
  useLayoutEffect(() => {
    if (visible) {
      // Native Modal can retain its layout between presentations. Never wait
      // for another onLayout event to make an already measured sheet visible.
      closing.set(false);
      offset.set(sheetHeight.get() + 24);
      offset.set(
        withTiming(0, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
          reduceMotion: ReduceMotion.System,
        }),
      );
    }
  }, [visible, offset, closing, sheetHeight]);
  // The modal itself never slides: panel movement and dim opacity share one offset.
  const dismiss = useCallback(() => {
    "worklet";
    if (closing.get()) return;
    closing.set(true);
    offset.set(
      withTiming(
        sheetHeight.get() + 24,
        {
          duration: 180,
          easing: Easing.out(Easing.cubic),
          reduceMotion: ReduceMotion.System,
        },
        (finished) => {
          if (finished) scheduleOnRN(onDismiss);
        },
      ),
    );
  }, [closing, offset, sheetHeight, onDismiss]);
  const requestDismiss = useCallback(() => scheduleOnUI(dismiss), [dismiss]);
  const drag = usePanGesture({
    enabled: visible,
    activeOffsetY: 8,
    failOffsetX: [-20, 20],
    failOffsetY: -8,
    onActivate: () => {
      "worklet";
      if (closing.get()) return;
      cancelAnimation(offset);
      origin.set(offset.get());
    },
    onUpdate: (event) => {
      "worklet";
      if (!closing.get())
        offset.set(Math.max(0, origin.get() + event.translationY));
    },
    onDeactivate: (event) => {
      "worklet";
      if (closing.get()) return;
      if (
        !event.canceled &&
        (offset.get() > 80 ||
          (event.translationY > 16 && event.velocityY > 900))
      ) {
        dismiss();
      } else {
        offset.set(
          withSpring(0, {
            damping: 24,
            stiffness: 260,
            reduceMotion: ReduceMotion.System,
          }),
        );
      }
    },
    onFinalize: (event) => {
      "worklet";
      if (event.canceled && !closing.get())
        offset.set(
          withSpring(0, {
            damping: 24,
            stiffness: 260,
            reduceMotion: ReduceMotion.System,
          }),
        );
    },
  });
  const dragStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));
  const dimStyle = useAnimatedStyle(() => ({
    opacity: Math.max(
      0,
      Math.min(1, 1 - offset.get() / Math.max(sheetHeight.get() + 24, 1)),
    ),
  }));
  const wasVisible = useRef(false);
  useEffect(() => {
    if (!visible && wasVisible.current && Platform.OS !== "web") {
      const timer = setTimeout(() => {
        if (returnFocusRef?.current)
          AccessibilityInfo.sendAccessibilityEvent(
            returnFocusRef.current,
            "focus",
          );
      }, 350);
      wasVisible.current = visible;
      return () => clearTimeout(timer);
    }
    wasVisible.current = visible;
  }, [visible, returnFocusRef]);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={requestDismiss}
      onShow={focusHeading}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            justifyContent: "flex-end",
          }}
        >
          <Animated.View
            pointerEvents="none"
            testID="dropdown-dim"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: "#000000aa" },
              dimStyle,
            ]}
          />
          {!fullScreen ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              onPress={requestDismiss}
              style={{ flex: 1 }}
            />
          ) : null}
          <AnimatedSafeAreaView
            testID="dropdown-sheet"
            onLayout={(event) => {
              const height = event.nativeEvent.layout.height;
              sheetHeight.set(height);
            }}
            accessibilityViewIsModal
            onAccessibilityEscape={requestDismiss}
            edges={fullScreen ? ["top", "bottom", "left", "right"] : ["bottom"]}
            style={[
              {
                backgroundColor: amberCellar.colors.surfaceLow,
                borderTopLeftRadius: amberCellar.radii.sheet,
                borderTopRightRadius: amberCellar.radii.sheet,
                borderBottomLeftRadius: 0,
                borderBottomRightRadius: 0,
                borderCurve: "continuous",
                borderTopWidth: 1,
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderBottomWidth: 0,
                borderColor: "#53443855",
                overflow: "hidden",
                maxHeight,
                boxShadow: "0 -12px 40px rgba(0,0,0,0.6)",
              },
              fullScreen
                ? {
                    flex: 1,
                    width: "100%",
                    maxHeight: "100%",
                    borderTopLeftRadius: 0,
                    borderTopRightRadius: 0,
                    borderTopWidth: 0,
                    borderLeftWidth: 0,
                    borderRightWidth: 0,
                    boxShadow: "none",
                    backgroundColor: colors.background,
                  }
                : undefined,
              dragStyle,
            ]}
          >
            <GestureDetector gesture={drag}>
              {renderHeader ? (
                <View testID="dropdown-drag-header">
                  {renderHeader(requestDismiss)}
                </View>
              ) : (
                <View
                  testID="dropdown-drag-header"
                  style={{
                    paddingHorizontal: 20,
                    paddingTop: 12,
                    paddingBottom: 16,
                    gap: 14,
                    borderBottomWidth: 1,
                    borderBottomColor: "#53443838",
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: "#a08d7e55",
                      alignSelf: "center",
                    }}
                  />
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      {eyebrow ? (
                        <EditorialEyebrow>{eyebrow}</EditorialEyebrow>
                      ) : null}
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Text
                          ref={heading}
                          accessible
                          accessibilityRole="header"
                          style={[
                            styles.heading,
                            {
                              fontSize: 18,
                              lineHeight: 24,
                              color: amberCellar.colors.onSurface,
                            },
                          ]}
                        >
                          {title}
                        </Text>
                        {badge ? (
                          <View
                            style={{
                              paddingHorizontal: 8,
                              paddingVertical: 2,
                              borderRadius: amberCellar.radii.pill,
                              backgroundColor:
                                amberCellar.colors.surfaceContainer,
                              borderWidth: 1,
                              borderColor: "#53443855",
                            }}
                          >
                            <Text
                              style={{
                                fontFamily: amberCellar.fonts.mono,
                                fontSize: 11.5,
                                fontWeight: "600",
                                color: amberCellar.colors.onSurfaceVariant,
                                ...tabularNums,
                              }}
                            >
                              {badge}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="시트 닫기"
                      onPress={requestDismiss}
                      style={({ pressed }) => ({
                        width: 38,
                        height: 38,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 12,
                        borderCurve: "continuous",
                        backgroundColor: pressed
                          ? amberCellar.colors.surfaceHigh
                          : amberCellar.colors.surfaceContainer,
                        borderWidth: 1,
                        borderColor: "#53443855",
                      })}
                    >
                      <X
                        size={18}
                        color={amberCellar.colors.onSurfaceVariant}
                      />
                    </Pressable>
                  </View>
                </View>
              )}
            </GestureDetector>
            <ScrollView
              testID="dropdown-scroll-content"
              style={fullScreen ? { flex: 1 } : { flexShrink: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 16,
                paddingBottom: 24,
                gap: 12,
              }}
            >
              {children}
            </ScrollView>
            {footer ? (
              <View
                style={{
                  paddingHorizontal: 20,
                  paddingTop: 14,
                  paddingBottom: 16,
                  backgroundColor: amberCellar.colors.surfaceLow,
                  borderTopWidth: 1,
                  borderColor: "#53443844",
                }}
              >
                {footer}
              </View>
            ) : null}
          </AnimatedSafeAreaView>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

/** Muted section caption used inside BottomSheet surfaces. */
export function SheetSectionLabel({ children }: { children: string }) {
  return (
    <Text
      style={{
        fontFamily: "NaviSansMedium",
        fontSize: 12.5,
        lineHeight: 17,
        color: amberCellar.colors.outline,
        marginBottom: 2,
      }}
    >
      {children}
    </Text>
  );
}

/** Clean 2-option recessed matte segmented toggle used inside BottomSheets (e.g. sort direction). */
export function SheetSegmentControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { activeRect, hasThumb, onSegmentLayout } = useSlidingSegments(value);
  return (
    <View
      style={{
        padding: 4,
        borderRadius: 14,
        borderCurve: "continuous",
        backgroundColor: amberCellar.colors.surface,
        borderWidth: 1,
        borderColor: "#53443844",
      }}
    >
      <SlidingPillContainer
        activeRect={activeRect}
        thumbRadius={10}
        testID="sheet-segment-sliding-thumb"
        style={{ gap: 4 }}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onLayout={onSegmentLayout(opt.value)}
              accessibilityRole="radio"
              accessibilityLabel={opt.label}
              accessibilityState={{ checked: active }}
              onPress={() => onChange(opt.value)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 40,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 10,
                borderCurve: "continuous",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor:
                  active && !hasThumb
                    ? amberCellar.colors.primaryContainer
                    : pressed && !active
                      ? "#ffffff0d"
                      : "transparent",
              })}
            >
              <Text
                style={{
                  fontFamily: active ? "NaviSansBold" : "NaviSansMedium",
                  fontSize: 13.5,
                  lineHeight: 18,
                  color: active
                    ? amberCellar.colors.onPrimaryContainer
                    : amberCellar.colors.onSurfaceVariant,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </SlidingPillContainer>
    </View>
  );
}

/**
 * Unified Amber Cellar selectable option row for BottomSheets.
 * - `variant="list"`: hairline-separated rows where the active row lifts into a warm amber highlight container.
 * - `variant="card"`: rich 2-line selectable card with optional left icon, subtitle, price meta, and disabled badge.
 */
export function SheetOptionRow({
  title,
  subtitle,
  meta,
  icon,
  selected = false,
  disabled = false,
  disabledBadge,
  variant = "list",
  showDivider = false,
  onPress,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  disabledBadge?: string;
  variant?: "list" | "card";
  showDivider?: boolean;
  onPress: () => void;
}) {
  const isCard = variant === "card";
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ checked: selected, disabled }}
      aria-checked={selected}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        minHeight: isCard ? 64 : 52,
        paddingHorizontal: 16,
        paddingVertical: isCard ? 14 : 13,
        borderRadius: isCard ? 14 : selected ? 12 : 0,
        borderCurve: "continuous",
        backgroundColor: selected
          ? "#281e15"
          : isCard
            ? amberCellar.colors.surfaceContainer
            : pressed
              ? "#ffffff0a"
              : "transparent",
        borderWidth: selected || isCard ? 1 : 0,
        borderColor: selected
          ? "#d98a3c99"
          : isCard
            ? "#53443840"
            : "transparent",
        borderBottomWidth:
          !isCard && !selected && showDivider ? 1 : selected || isCard ? 1 : 0,
        borderBottomColor: selected
          ? "#d98a3c99"
          : isCard
            ? "#53443840"
            : "#5344382e",
        opacity: disabled ? 0.45 : pressed && !selected ? 0.85 : 1,
      })}
    >
      {icon ? <View style={{ flexShrink: 0 }}>{icon}</View> : null}
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text
          numberOfLines={isCard ? 2 : 1}
          style={{
            fontFamily: selected ? "NaviSansBold" : "NaviSansMedium",
            fontSize: 15,
            lineHeight: 20,
            color: selected ? "#f5e6d0" : amberCellar.colors.onSurface,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={2}
            style={{
              fontFamily: "NaviSans",
              fontSize: 12.5,
              lineHeight: 17,
              color: amberCellar.colors.onSurfaceVariant,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {meta ? (
        <Text
          style={{
            fontFamily: amberCellar.fonts.mono,
            fontSize: 12.5,
            fontWeight: "600",
            color: selected
              ? amberCellar.colors.secondary
              : amberCellar.colors.onSurfaceVariant,
            ...tabularNums,
          }}
        >
          {meta}
        </Text>
      ) : null}
      {disabled && disabledBadge ? (
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: amberCellar.radii.pill,
            backgroundColor: amberCellar.colors.surfaceHigh,
            borderWidth: 1,
            borderColor: "#53443844",
          }}
        >
          <Text
            style={{
              fontFamily: "NaviSansMedium",
              fontSize: 11,
              color: amberCellar.colors.outline,
            }}
          >
            {disabledBadge}
          </Text>
        </View>
      ) : selected ? (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: amberCellar.colors.primaryContainer,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Check
            size={13}
            color={amberCellar.colors.onPrimaryContainer}
            strokeWidth={2.8}
          />
        </View>
      ) : (
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            borderWidth: 1.5,
            borderColor: "#6b5c4f",
            flexShrink: 0,
          }}
        />
      )}
    </Pressable>
  );
}

/** Uppercase editorial display eyebrow (Playfair / Georgia serif in Champagne Gold). */
export function EditorialEyebrow({
  children,
  color = amberCellar.colors.secondary,
}: {
  children: string;
  color?: string;
}) {
  return (
    <Text
      style={{
        fontFamily: amberCellar.fonts.display,
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 2.2,
        textTransform: "uppercase",
        color,
      }}
    >
      {children}
    </Text>
  );
}

/** Compact pill badge aligned with WHISKYNAVI Amber Cellar semantic tones. */
export function Badge({
  label,
  tone = "secondary",
}: {
  label: string;
  tone?: "primary" | "secondary" | "tertiary" | "error" | "neutral";
}) {
  const palette = {
    primary: {
      bg: "#d98a3c2e",
      text: amberCellar.colors.primary,
    },
    secondary: {
      bg: "#e0c291e6",
      text: amberCellar.colors.onSecondary,
    },
    tertiary: {
      bg: "#62d5f026",
      text: amberCellar.colors.tertiary,
    },
    error: {
      bg: "#ffb4ab26",
      text: amberCellar.colors.error,
    },
    neutral: {
      bg: amberCellar.colors.surfaceHigh,
      text: amberCellar.colors.onSurfaceVariant,
    },
  }[tone];
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: amberCellar.radii.pill,
        backgroundColor: palette.bg,
        alignSelf: "flex-start",
      }}
    >
      <Text
        style={{
          fontFamily: "NaviSansBold",
          fontSize: 10,
          lineHeight: 14,
          color: palette.text,
          ...tabularNums,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

/** Tonal surface card container (#1C1B1B with optional subtle hairline border). */
export function SurfaceCard({
  children,
  style,
  elevated = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: elevated
            ? amberCellar.colors.surfaceContainer
            : amberCellar.colors.surfaceLow,
          borderRadius: amberCellar.radii.lg,
          borderCurve: "continuous",
          borderWidth: 1,
          borderColor: "#53443840",
          overflow: "hidden",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Subtle full-width tonal pill button for secondary navigation actions (e.g. 전체 제품 보기). */
export function TonalPillButton({
  title,
  onPress,
  trailing,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  trailing?: ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 46,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: amberCellar.radii.pill,
        backgroundColor: pressed
          ? amberCellar.colors.surfaceHigh
          : amberCellar.colors.surfaceContainer,
        borderWidth: 1,
        borderColor: "#53443840",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        opacity: pressed ? 0.88 : 1,
      })}
    >
      <Text
        style={{
          fontFamily: "NaviSansMedium",
          fontSize: 13,
          lineHeight: 18,
          color: amberCellar.colors.onSurface,
        }}
      >
        {title}
      </Text>
      {trailing}
    </Pressable>
  );
}
