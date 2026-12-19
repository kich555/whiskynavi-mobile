import type { ComponentRef } from "react";
import { Image } from "expo-image";
import { Link, type Href } from "expo-router";
import {
  Menu,
  ShoppingCart,
  Search,
  ChevronDown,
  ChevronRight,
  X,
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
import { useSession } from "@/lib/providers";
import { colors, Photo, Sheet, SurfaceCard } from "./ui";
import type { BottleResponse } from "@/apis/generated/api";
export const bottleFrame = { borderWidth: 1, borderColor: "#53443840" };

export function BrandHeader() {
  const [pressedControl, setPressedControl] = useState<string>();
  const [open, setOpen] = useState(false);
  const { signedIn } = useSession();
  const menuRef = useRef<ComponentRef<typeof View>>(null);
  const menuGroups: {
    title: string;
    items: readonly (readonly [string, string, boolean?])[];
  }[] = [
    {
      title: "브랜드 & 아카이브",
      items: [
        ["/about", "회사소개"],
        ["/brand", "브랜드"],
        ["/archive", "아카이브"],
        ["/stories", "칼럼"],
      ],
    },
    {
      title: "스토어 & 예약",
      items: [
        ["/reservation", "예약하기", true],
        ["/general-items", "일반상품"],
        ["/ticket-products", "이용권"],
        ["/smart-order", "스마트오더"],
      ],
    },
    {
      title: "소식 & 지원",
      items: [
        ["/board/community", "커뮤니티"],
        ["/notices", "공지사항"],
        ["/orders/guest", "비회원 주문 조회"],
        ["/terms", "이용약관"],
      ],
    },
  ];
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
              height: 60,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 8,
              backgroundColor: amberCellar.colors.surfaceLowest,
              borderBottomWidth: 1,
              borderBottomColor: "#53443826",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="메뉴 닫기"
              onPress={dismiss}
              style={({ pressed }) => ({
                width: 48,
                height: 48,
                borderRadius: 24,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : "transparent",
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <X
                size={23}
                color={amberCellar.colors.onSurface}
                strokeWidth={1.8}
              />
            </Pressable>
            <Image
              source={require("../../../assets/brand/logo.png")}
              accessibilityLabel="WHISKYNAVI"
              contentFit="contain"
              style={{ width: 136, height: 32 }}
            />
          </View>
        )}
        returnFocusRef={menuRef}
        onDismiss={() => setOpen(false)}
      >
        <View style={{ gap: 22, paddingBottom: 16 }}>
          <SurfaceCard
            style={{
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              borderColor: "#53443838",
            }}
          >
            {signedIn ? (
              <>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text
                    style={{
                      fontFamily: "NaviSansBold",
                      fontSize: 15,
                      lineHeight: 20,
                      color: amberCellar.colors.onSurface,
                    }}
                  >
                    마이페이지
                  </Text>
                  <Text
                    style={{
                      fontFamily: "NaviSans",
                      fontSize: 12.5,
                      lineHeight: 18,
                      color: amberCellar.colors.onSurfaceVariant,
                    }}
                  >
                    예약 신청 · 주문 내역 · 멤버십 확인
                  </Text>
                </View>
                <Link href={"/my-page" as Href} asChild>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="마이페이지"
                    onPress={() => setOpen(false)}
                    style={({ pressed }) => ({
                      minHeight: 40,
                      paddingHorizontal: 18,
                      paddingVertical: 9,
                      borderRadius: amberCellar.radii.pill,
                      backgroundColor: amberCellar.colors.primaryContainer,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text
                      style={{
                        fontFamily: "NaviSansBold",
                        fontSize: 13.5,
                        color: amberCellar.colors.onPrimaryContainer,
                      }}
                    >
                      마이페이지
                    </Text>
                  </Pressable>
                </Link>
              </>
            ) : (
              <>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text
                    style={{
                      fontFamily: "NaviSansMedium",
                      fontSize: 14.5,
                      lineHeight: 20,
                      color: amberCellar.colors.onSurface,
                    }}
                  >
                    로그인하고 예약·멤버십 이용하기
                  </Text>
                  <Link href={"/sign-up" as Href} asChild>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel="회원가입"
                      onPress={() => setOpen(false)}
                      style={({ pressed }) => ({
                        alignSelf: "flex-start",
                        paddingVertical: 2,
                        opacity: pressed ? 0.72 : 1,
                      })}
                    >
                      <Text
                        style={{
                          fontFamily: "NaviSansMedium",
                          fontSize: 12.5,
                          lineHeight: 17,
                          color: amberCellar.colors.onSurfaceVariant,
                          textDecorationLine: "underline",
                        }}
                      >
                        회원가입
                      </Text>
                    </Pressable>
                  </Link>
                </View>
                <Link href={"/sign-in" as Href} asChild>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="로그인"
                    onPress={() => setOpen(false)}
                    style={({ pressed }) => ({
                      minHeight: 40,
                      paddingHorizontal: 18,
                      paddingVertical: 9,
                      borderRadius: amberCellar.radii.pill,
                      backgroundColor: amberCellar.colors.primaryContainer,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text
                      style={{
                        fontFamily: "NaviSansBold",
                        fontSize: 13.5,
                        color: amberCellar.colors.onPrimaryContainer,
                      }}
                    >
                      로그인
                    </Text>
                  </Pressable>
                </Link>
              </>
            )}
          </SurfaceCard>

          {menuGroups.map((group) => (
            <View key={group.title} style={{ gap: 8 }}>
              <Text
                style={{
                  paddingHorizontal: 6,
                  fontFamily: "NaviSansBold",
                  fontSize: 12,
                  lineHeight: 16,
                  letterSpacing: 0.4,
                  color: amberCellar.colors.secondary,
                }}
              >
                {group.title}
              </Text>
              <SurfaceCard style={{ borderColor: "#53443833" }}>
                {group.items.map(([href, label, accentDot], rowIndex) => (
                  <Link key={href} href={href as Href} asChild>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={label}
                      onPress={() => setOpen(false)}
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingHorizontal: 16,
                        minHeight: 52,
                        backgroundColor: pressed
                          ? amberCellar.colors.surfaceContainer
                          : "transparent",
                        borderTopWidth: rowIndex > 0 ? 1 : 0,
                        borderTopColor: "#5344382e",
                      })}
                    >
                      <View
                        style={{
                          flex: 1,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "NaviSansMedium",
                            fontSize: 15,
                            lineHeight: 22,
                            color: amberCellar.colors.onSurface,
                          }}
                        >
                          {label}
                        </Text>
                        {accentDot ? (
                          <View
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                            aria-hidden
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor:
                                amberCellar.colors.primaryContainer,
                            }}
                          />
                        ) : null}
                      </View>
                      <View
                        pointerEvents="none"
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                        aria-hidden
                      >
                        <ChevronRight
                          size={18}
                          color={amberCellar.colors.outline}
                          strokeWidth={1.75}
                        />
                      </View>
                    </Pressable>
                  </Link>
                ))}
              </SurfaceCard>
            </View>
          ))}

          <View
            style={{ paddingTop: 4, paddingBottom: 8, alignItems: "center" }}
          >
            <Text
              style={{
                fontFamily: "NaviSans",
                fontSize: 12,
                lineHeight: 18,
                color: amberCellar.colors.outline,
                textAlign: "center",
              }}
            >
              주식회사 캐스크야드 · 대한민국 최초의 독립병입 브랜드
            </Text>
          </View>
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
