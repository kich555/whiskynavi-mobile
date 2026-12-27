import { Platform } from "react-native";
import { NativeTabs } from "expo-router/native-tabs";
import { material } from "@/components/native/material";
import { NativeTabsProvider, colors } from "@/components/native/ui";
export default function Layout() {
  return (
    <NativeTabsProvider>
      <NativeTabs
        backgroundColor={Platform.OS === "ios" ? undefined : colors.background}
        blurEffect="systemMaterialDark"
        disableTransparentOnScrollEdge={Platform.OS === "ios"}
        indicatorColor={material.selected}
        rippleColor={colors.line}
        tintColor={colors.accent}
        labelStyle={{
          color: colors.muted,
          selected: { color: colors.accent },
        }}
      >
        <NativeTabs.Trigger
          name="index"
          disableAutomaticContentInsets={Platform.OS === "ios"}
        >
          <NativeTabs.Trigger.Label>홈</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "house", selected: "house.fill" }}
            md="home"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(archive)" disablePopToTop disableScrollToTop>
          <NativeTabs.Trigger.Label>아카이브</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{
              default: "square.grid.2x2",
              selected: "square.grid.2x2.fill",
            }}
            md="grid_view"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(store)" disablePopToTop disableScrollToTop>
          <NativeTabs.Trigger.Label>스토어</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "bag", selected: "bag.fill" }}
            md="shopping_bag"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="(community)"
          disablePopToTop
          disableScrollToTop
        >
          <NativeTabs.Trigger.Label>커뮤니티</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{
              default: "bubble.left.and.bubble.right",
              selected: "bubble.left.and.bubble.right.fill",
            }}
            md="forum"
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="my-page">
          <NativeTabs.Trigger.Label>마이</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{
              default: "person.crop.circle",
              selected: "person.crop.circle.fill",
            }}
            md="person"
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    </NativeTabsProvider>
  );
}
