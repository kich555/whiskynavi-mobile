import { usePathname } from "expo-router";
import { Tabs, TabList, TabTrigger, TabSlot } from "expo-router/ui";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text, Pressable, View, useWindowDimensions } from "react-native";
import type { ComponentProps } from "react";
import {
  House,
  Grid2X2,
  ShoppingBag,
  MessagesSquare,
  UserRound,
  type LucideIcon,
} from "lucide-react-native";
import { amberCellar } from "@/constants/amber-cellar";
import { colors } from "@/components/native/ui";
import { GlassBackdrop } from "@/components/native/material";
import { BrandHeader } from "@/components/native/brand";
function BottomTab({
  label,
  icon: Icon,
  isFocused,
  ...props
}: ComponentProps<typeof Pressable> & {
  label: string;
  icon: LucideIcon;
  isFocused?: boolean;
}) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        minHeight: 60,
        minWidth: 0,
        borderRadius: 32,
        borderWidth: 1,
        borderColor: isFocused ? "#d98a3c45" : "transparent",
        backgroundColor: isFocused
          ? amberCellar.colors.surfaceContainer
          : "transparent",
      }}
    >
      <Icon
        size={22}
        color={
          isFocused
            ? amberCellar.colors.primary
            : amberCellar.colors.onSurfaceVariant
        }
        strokeWidth={isFocused ? 2.2 : 1.6}
      />
      <Text
        style={{
          color: isFocused
            ? amberCellar.colors.primary
            : amberCellar.colors.onSurfaceVariant,
          fontSize: 11,
          fontFamily: isFocused ? "NaviSansBold" : "NaviSansMedium",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export default function Layout() {
  const { width } = useWindowDimensions();
  const isHome = usePathname() === "/";
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <BrandHeader />
      <Tabs style={{ flex: 1 }}>
        <View style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          <TabSlot detachInactiveScreens style={{ flex: 1, minHeight: 0 }} />
        </View>
        <TabList
          accessibilityRole="tablist"
          accessibilityLabel="하단 메뉴"
          style={{
            ...(isHome ? { position: "absolute" as const, bottom: 0 } : {}),
            height: 74,
            padding: 5,
            flexShrink: 0,
            marginHorizontal: 12,
            marginBottom: 12,
            marginTop: 8,
            width: Math.min(width - 24, 640),
            maxWidth: 640,
            alignSelf: "center",
            alignItems: "stretch",
            borderRadius: 40,
            borderWidth: 1,
            borderColor: amberCellar.colors.subtleBorder,
            boxShadow: "0 10px 28px #00000066",
            overflow: "hidden",
          }}
        >
          <GlassBackdrop />
          {[
            { name: "main-home", href: "/", label: "홈", icon: House },
            {
              name: "main-archive",
              href: "/brand",
              label: "아카이브",
              icon: Grid2X2,
            },
            {
              name: "main-store",
              href: "/reservation",
              label: "스토어",
              icon: ShoppingBag,
            },
            {
              name: "main-community",
              href: "/board/news",
              label: "커뮤니티",
              icon: MessagesSquare,
            },
            {
              name: "main-my",
              href: "/my-page",
              label: "마이",
              icon: UserRound,
            },
          ].map(({ name, href, label, icon }) => (
            <TabTrigger
              key={name}
              name={name}
              href={href as never}
              resetOnFocus={false}
              asChild
            >
              <BottomTab label={label} icon={icon} />
            </TabTrigger>
          ))}
        </TabList>
      </Tabs>
    </SafeAreaView>
  );
}
