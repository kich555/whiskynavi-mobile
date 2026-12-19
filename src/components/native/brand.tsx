import type { ComponentRef } from "react";
import { Image } from "expo-image";
import { Link } from "expo-router";
import {
  Menu,
  ShoppingCart,
  Search,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
} from "lucide-react-native";
import { useRef, useState } from "react";
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  colors,
  EditorialEyebrow,
  NavLink,
  Photo,
  Sheet,
  SurfaceCard,
} from "./ui";
import type { BottleResponse } from "@/apis/generated/api";
export const bottleFrame = { borderWidth: 1, borderColor: "#53443840" };

export function BrandHeader() {
  const [pressedControl, setPressedControl] = useState<string>();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<ComponentRef<typeof View>>(null);
  return (
    <>
      <View
        style={{
          height: 60,
          paddingHorizontal: 16,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottomWidth: 1,
          borderColor: "#53443833",
          backgroundColor: colors.background,
        }}
      >
        <Link href="/" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="WHISKYNAVI"
            onPressIn={() => setPressedControl("logo")}
            onPressOut={() => setPressedControl(undefined)}
            style={{
              height: 44,
              justifyContent: "center",
              opacity: pressedControl === "logo" ? 0.7 : 1,
            }}
          >
            <Image
              source={require("../../../assets/brand/logo.png")}
              contentFit="contain"
              style={{ width: 124, height: 28 }}
            />
          </Pressable>
        </Link>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Link href="/general-items/cart" asChild>
            <Pressable
              accessibilityLabel="일반상품 장바구니"
              onPressIn={() => setPressedControl("cart")}
              onPressOut={() => setPressedControl(undefined)}
              style={{
                ...brand.icon,
                backgroundColor:
                  pressedControl === "cart"
                    ? amberCellar.colors.surfaceHigh
                    : "transparent",
                opacity: pressedControl === "cart" ? 0.85 : 1,
              }}
            >
              <ShoppingCart
                color={amberCellar.colors.onSurfaceVariant}
                size={21}
                strokeWidth={1.75}
              />
            </Pressable>
          </Link>
          <Pressable
            accessibilityRole="button"
            ref={menuRef}
            accessibilityState={{ expanded: open }}
            accessibilityLabel="메뉴 열기"
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              brand.icon,
              {
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : "transparent",
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Menu
              color={amberCellar.colors.onSurfaceVariant}
              size={22}
              strokeWidth={1.75}
            />
          </Pressable>
        </View>
      </View>
      <Sheet
        visible={open}
        title="WHISKYNAVI"
        fullScreen
        renderHeader={(dismiss) => (
          <View
            style={{
              height: 64,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingHorizontal: 12,
              backgroundColor: colors.background,
              borderBottomWidth: 1,
              borderBottomColor: colors.line,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="메뉴 닫기"
              onPress={dismiss}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <ArrowLeft size={24} color={colors.text} strokeWidth={2} />
            </Pressable>
            <Image
              source={require("../../../assets/brand/logo.png")}
              accessibilityLabel="WHISKYNAVI"
              contentFit="contain"
              style={{ width: 156, height: 40 }}
            />
          </View>
        )}
        returnFocusRef={menuRef}
        onDismiss={() => setOpen(false)}
      >
        <View style={{ gap: 20, paddingBottom: 24 }}>
          {[
            {
              eyebrow: "EXPLORE",
              title: "탐색",
              items: [
                ["/brand", "브랜드"],
                ["/archive", "아카이브"],
                ["/stories", "칼럼"],
              ],
            },
            {
              eyebrow: "STORE & RESERVATION",
              title: "스토어·예약",
              items: [
                ["/reservation", "예약하기"],
                ["/general-items", "일반상품"],
                ["/ticket-products", "이용권"],
                ["/smart-order", "스마트오더"],
              ],
            },
            {
              eyebrow: "COMMUNITY",
              title: "커뮤니티",
              items: [["/board/community", "커뮤니티"]],
            },
            {
              eyebrow: "ACCOUNT & INFO",
              title: "계정·안내",
              items: [
                ["/sign-in", "로그인"],
                ["/about", "회사소개"],
                ["/terms", "이용약관"],
              ],
            },
          ].map((group) => (
            <View key={group.title} style={{ gap: 8 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  paddingHorizontal: 4,
                }}
              >
                <Text
                  style={{
                    fontFamily: "NaviSansBold",
                    fontSize: 13,
                    lineHeight: 18,
                    color: amberCellar.colors.onSurfaceVariant,
                  }}
                >
                  {group.title}
                </Text>
                <EditorialEyebrow>{group.eyebrow}</EditorialEyebrow>
              </View>
              <SurfaceCard>
                {group.items.map(([href, label], rowIndex) => (
                  <View
                    key={href}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingHorizontal: 16,
                      minHeight: 52,
                      borderTopWidth: rowIndex > 0 ? 1 : 0,
                      borderTopColor: "#53443833",
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <NavLink href={href} onPress={() => setOpen(false)}>
                        {label}
                      </NavLink>
                    </View>
                    <View
                      pointerEvents="none"
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      aria-hidden
                    >
                      <ChevronRight
                        size={16}
                        color={amberCellar.colors.outline}
                        strokeWidth={1.75}
                      />
                    </View>
                  </View>
                ))}
              </SurfaceCard>
            </View>
          ))}
        </View>
      </Sheet>
    </>
  );
}
export function BottleCard({ bottle }: { bottle: BottleResponse }) {
  const [pressed, setPressed] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const bodyPadding = width >= 375 || fontScale > 1.3 ? 12 : 10;
  const specLine = [
    bottle.distillery ? bottle.distillery.toUpperCase() : null,
    bottle.abv != null ? `${bottle.abv}%` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const hasB2bBoth = bottle.supplyPrice != null && bottle.consumerPrice != null;
  const singlePrice = !hasB2bBoth
    ? (bottle.consumerPrice ?? bottle.supplyPrice)
    : undefined;
  return (
    <Link href={`/archive/${bottle.id}`} asChild>
      <Pressable
        accessibilityLabel={bottle.name}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={{
          ...brand.card,
          opacity: pressed ? 0.86 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        }}
      >
        <View style={brand.imageStage}>
          <View style={brand.imageFrame}>
            {bottle.imgUrl ? (
              <Photo
                uri={bottle.imgUrl}
                label={bottle.name ?? "위스키"}
                backgroundColor="transparent"
                fill
              />
            ) : (
              <Image
                source={require("../../../assets/brand/default-bottle-v2.png")}
                contentFit="contain"
                style={{ width: "100%", height: "100%" }}
              />
            )}
          </View>
          {bottle.series ? (
            <View style={brand.seriesBadge}>
              <Text numberOfLines={1} style={brand.seriesBadgeText}>
                {bottle.series}
              </Text>
            </View>
          ) : null}
        </View>
        <View
          style={{
            paddingHorizontal: bodyPadding,
            paddingTop: 10,
            paddingBottom: bodyPadding,
            gap: 6,
            flex: 1,
            justifyContent: "space-between",
          }}
        >
          <View style={{ gap: 4 }}>
            {specLine ? (
              <Text numberOfLines={1} style={brand.spec}>
                {specLine}
              </Text>
            ) : null}
            <Text numberOfLines={2} style={brand.name}>
              {bottle.name}
            </Text>
          </View>
          {hasB2bBoth ? (
            <View
              style={{
                marginTop: 4,
                paddingTop: 8,
                gap: 4,
                borderTopWidth: 1,
                borderColor: colors.line,
              }}
            >
              {[
                ["공급가", bottle.supplyPrice],
                ["권장소매가", bottle.consumerPrice],
              ].map(([label, value]) =>
                value != null ? (
                  <View key={String(label)} style={brand.between}>
                    <Text style={{ ...brand.meta, fontSize: 10 }}>{label}</Text>
                    <Text style={brand.price}>
                      {Number(value).toLocaleString("ko-KR")}원
                    </Text>
                  </View>
                ) : null,
              )}
            </View>
          ) : singlePrice != null ? (
            <Text style={brand.price}>
              {Number(singlePrice).toLocaleString("ko-KR")}원
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}
export { Search, ChevronDown };
export const brand = StyleSheet.create({
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    flex: 1,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443838",
    overflow: "hidden",
  },
  imageStage: {
    width: "100%",
    aspectRatio: 4 / 5,
    padding: 8,
    backgroundColor: amberCellar.colors.surfaceContainer,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
  },
  imageFrame: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
    borderCurve: "continuous",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  seriesBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    maxWidth: "82%",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: "#131313d9",
    borderWidth: 1,
    borderColor: "#e0c29138",
  },
  seriesBadgeText: {
    fontFamily: "NaviSansMedium",
    fontSize: 10.5,
    lineHeight: 14,
    color: amberCellar.colors.secondary,
  },
  spec: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "600",
    color: amberCellar.colors.primaryContainer,
    ...tabularNums,
  },
  meta: {
    fontFamily: "NaviSansMedium",
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  name: {
    fontFamily: "NaviSansBold",
    fontSize: 13.5,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    minHeight: 38,
  },
  price: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
});
