import { Tabs, TabList, TabTrigger, TabSlot } from "expo-router/ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
} from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { amberCellar } from "@/constants/amber-cellar";
import { BrandHeader } from "./brand";
import { SegmentedPillTrack, type SegmentRect } from "./segmented-pill";
import { colors } from "./ui";

type SectionTabsContextValue = {
  activeName?: string;
  setActiveName: (name: string) => void;
  registerLayout: (name: string, rect: SegmentRect) => void;
  activeRect?: SegmentRect;
};

const SectionTabsContext = createContext<SectionTabsContextValue | null>(null);

export function SectionTab({
  tabName,
  label,
  isFocused,
  ...props
}: ComponentProps<typeof Pressable> & {
  tabName?: string;
  label: string;
  isFocused?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const ctx = useContext(SectionTabsContext);
  const setActiveName = ctx?.setActiveName;
  const id = tabName ?? label;
  const hasSlidingThumb = Boolean(ctx?.activeRect);

  useEffect(() => {
    if (isFocused && setActiveName) {
      setActiveName(id);
    }
  }, [id, isFocused, setActiveName]);

  return (
    <Pressable
      {...props}
      onLayout={(event) => {
        const { x, width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) {
          ctx?.registerLayout(id, { x, width, height });
        }
        props.onLayout?.(event);
      }}
      onFocus={(event) => {
        setFocused(
          Platform.OS !== "web" ||
            (event.currentTarget as unknown as HTMLElement).matches(
              ":focus-visible",
            ),
        );
        props.onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        props.onBlur?.(event);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      style={({ pressed }) => ({
        minHeight: 36,
        minWidth: 64,
        paddingHorizontal: 16,
        paddingVertical: 7,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor:
          isFocused && !hasSlidingThumb
            ? amberCellar.colors.primaryContainer
            : pressed && !isFocused
              ? "#ffffff12"
              : "transparent",
        borderRadius: amberCellar.radii.pill,
        outlineWidth: focused ? 2 : 0,
        outlineColor: amberCellar.colors.primary,
        outlineStyle: "solid",
      })}
    >
      <Text
        style={{
          fontFamily: isFocused ? "NaviSansBold" : "NaviSansMedium",
          fontSize: 13.5,
          lineHeight: 18,
          color: isFocused
            ? amberCellar.colors.onPrimaryContainer
            : amberCellar.colors.onSurfaceVariant,
        }}
      >
        {label}
      </Text>
      {isFocused ? (
        <View
          testID="section-tab-indicator"
          pointerEvents="none"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: amberCellar.radii.pill,
          }}
        />
      ) : null}
    </Pressable>
  );
}

// TabList injects View layout styles. Keep them on this outer surface so
// native ScrollView receives child layout only through contentContainerStyle.
function SectionTabStrip({
  children,
  style,
  ...props
}: ComponentProps<typeof View>) {
  const ctx = useContext(SectionTabsContext);
  return (
    <SafeAreaView {...props} edges={["left", "right"]} style={style}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingVertical: 8,
          justifyContent: "flex-start",
          alignItems: "center",
        }}
      >
        <SegmentedPillTrack activeRect={ctx?.activeRect}>
          {children}
        </SegmentedPillTrack>
      </ScrollView>
    </SafeAreaView>
  );
}

export function SectionTabs({
  title,
  items,
}: {
  title: string;
  items: { name: string; label: string; href: string }[];
}) {
  const [activeName, setActiveNameState] = useState<string | undefined>(
    undefined,
  );
  const [layouts, setLayouts] = useState<Record<string, SegmentRect>>({});

  const setActiveName = useCallback((name: string) => {
    setActiveNameState((prev) => (prev === name ? prev : name));
  }, []);

  const registerLayout = useCallback((name: string, rect: SegmentRect) => {
    setLayouts((prev) => {
      const existing = prev[name];
      if (
        existing &&
        Math.abs(existing.x - rect.x) < 0.5 &&
        Math.abs(existing.width - rect.width) < 0.5 &&
        Math.abs(existing.height - rect.height) < 0.5
      ) {
        return prev;
      }
      return { ...prev, [name]: rect };
    });
  }, []);

  const activeRect = activeName ? layouts[activeName] : undefined;
  const contextValue = useMemo(
    () => ({ activeName, setActiveName, registerLayout, activeRect }),
    [activeName, activeRect, registerLayout, setActiveName],
  );

  return (
    <SectionTabsContext.Provider value={contextValue}>
      <SafeAreaView
        edges={Platform.OS === "web" ? [] : ["top"]}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        {Platform.OS !== "web" ? <BrandHeader /> : null}
        <Tabs options={{ backBehavior: "initialRoute" }} style={{ flex: 1 }}>
          <TabList
            asChild
            style={{
              flexGrow: 0,
              flexShrink: 0,
              borderBottomWidth: 1,
              borderColor: colors.line,
            }}
          >
            <SectionTabStrip
              accessibilityRole="tablist"
              accessibilityLabel={`${title} 메뉴`}
            >
              {items.map(({ name, label, href }) => (
                <TabTrigger
                  key={name}
                  name={name}
                  href={href as never}
                  resetOnFocus={false}
                  asChild
                >
                  <SectionTab tabName={name} label={label} />
                </TabTrigger>
              ))}
            </SectionTabStrip>
          </TabList>
          <View style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
            <TabSlot detachInactiveScreens style={{ flex: 1, minHeight: 0 }} />
          </View>
        </Tabs>
      </SafeAreaView>
    </SectionTabsContext.Provider>
  );
}
