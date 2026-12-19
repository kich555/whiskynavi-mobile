import { Tabs, TabList, TabTrigger, TabSlot } from "expo-router/ui";
import { useState, type ComponentProps } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { amberCellar } from "@/constants/amber-cellar";
import { BrandHeader } from "./brand";
import { colors } from "./ui";

export function SectionTab({
  label,
  isFocused,
  ...props
}: ComponentProps<typeof Pressable> & { label: string; isFocused?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      {...props}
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
        backgroundColor: isFocused
          ? amberCellar.colors.primaryContainer
          : pressed
            ? amberCellar.colors.surfaceHigh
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
            borderWidth: 1,
            borderColor: "#ffb87740",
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
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            padding: 3,
            borderRadius: amberCellar.radii.pill,
            backgroundColor: amberCellar.colors.surfaceContainer,
            borderWidth: 1,
            borderColor: "#53443844",
          }}
        >
          {children}
        </View>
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
  return (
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
                <SectionTab label={label} />
              </TabTrigger>
            ))}
          </SectionTabStrip>
        </TabList>
        <View style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          <TabSlot detachInactiveScreens style={{ flex: 1, minHeight: 0 }} />
        </View>
      </Tabs>
    </SafeAreaView>
  );
}
