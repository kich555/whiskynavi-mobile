import type { ComponentRef, ComponentType } from "react";
import { Image } from "expo-image";
import { Link, router, type Href } from "expo-router";
import {
  Archive,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  FileText,
  Info,
  Megaphone,
  Menu,
  MessageSquare,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  ShoppingCart,
  Ticket,
  Wine,
  X,
} from "lucide-react-native";
import { memo, useCallback, useRef, useState } from "react";
import {
  Dimensions,
  Pressable,
  Text,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { isLargeFontScale, shouldStackCompactRow } from "@/lib/responsive";
import { useSession } from "@/lib/providers";
import { colors, EditorialEyebrow, Photo, Sheet, SurfaceCard } from "./ui";
import type { BottleResponse } from "@/apis/generated/api";
export const bottleFrame = { borderWidth: 1, borderColor: "#53443840" };

type MenuIconComponent = ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

export function BrandHeader() {
  const [pressedControl, setPressedControl] = useState<string>();
  const [open, setOpen] = useState(false);
  const { signedIn } = useSession();
  const { width, fontScale } = useWindowDimensions();
  const menuRef = useRef<ComponentRef<typeof View>>(null);
  const navigateFromMenu = (href: string) => {
    setOpen(false);
    router.push(href as Href);
  };
  const menuGroups: {
    title: string;
    items: readonly {
      href: string;
      label: string;
      icon: MenuIconComponent;
      accentDot?: boolean;
    }[];
  }[] = [
    {
      title: "브랜드 & 아카이브",
      items: [
        { href: "/about", label: "회사소개", icon: Info },
        { href: "/brand", label: "브랜드", icon: Wine },
        { href: "/archive", label: "아카이브", icon: Archive },
        { href: "/stories", label: "칼럼", icon: BookOpen },
      ],
    },
    {
      title: "스토어 & 예약",
      items: [
        {
          href: "/reservation",
          label: "예약하기",
          icon: CalendarCheck,
          accentDot: true,
        },
        { href: "/general-items", label: "일반상품", icon: ShoppingBag },
        { href: "/ticket-products", label: "이용권", icon: Ticket },
        { href: "/smart-order", label: "스마트오더", icon: QrCode },
      ],
    },
    {
      title: "소식 & 지원",
      items: [
        { href: "/board/community", label: "커뮤니티", icon: MessageSquare },
        { href: "/notices", label: "공지사항", icon: Megaphone },
        { href: "/orders/guest", label: "비회원 주문 조회", icon: Receipt },
        { href: "/terms", label: "이용약관", icon: FileText },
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
              gap: 12,
              paddingHorizontal: 16,
              backgroundColor: amberCellar.colors.surfaceLowest,
              borderBottomWidth: 1,
              borderBottomColor: "#53443833",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="메뉴 닫기"
              onPress={dismiss}
              style={({ pressed }) => ({
                width: 38,
                height: 38,
                borderRadius: 12,
                borderCurve: "continuous",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : amberCellar.colors.surfaceContainer,
                borderWidth: 1,
                borderColor: "#53443855",
              })}
            >
              <X
                size={19}
                color={amberCellar.colors.onSurface}
                strokeWidth={1.85}
              />
            </Pressable>
            <Image
              source={require("../../../assets/brand/logo.png")}
              accessibilityLabel="WHISKYNAVI"
              contentFit="contain"
              style={{ width: 132, height: 30 }}
            />
          </View>
        )}
        returnFocusRef={menuRef}
        onDismiss={() => setOpen(false)}
      >
        <View style={{ gap: 22, paddingBottom: 16 }}>
          <SurfaceCard
            style={{
              padding: 18,
              borderColor: "#53443844",
              gap: 14,
            }}
          >
            {signedIn ? (
              <View
                style={{
                  flexDirection: shouldStackCompactRow(width, fontScale)
                    ? "column"
                    : "row",
                  alignItems: shouldStackCompactRow(width, fontScale)
                    ? "stretch"
                    : "center",
                  justifyContent: "space-between",
                  gap: 14,
                }}
              >
                <View
                  style={{
                    flex: shouldStackCompactRow(width, fontScale)
                      ? undefined
                      : 1,
                    minWidth: 0,
                    gap: 4,
                  }}
                >
                  <EditorialEyebrow>CELLAR MEMBER</EditorialEyebrow>
                  <Text
                    style={{
                      fontFamily: "NaviSansBold",
                      fontSize: 18,
                      lineHeight: 24,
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
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="마이페이지"
                  onPress={() => navigateFromMenu("/my-page")}
                  style={({ pressed }) => ({
                    flexShrink: 0,
                    minHeight: 44,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: amberCellar.radii.pill,
                    borderCurve: "continuous",
                    backgroundColor: amberCellar.colors.primaryContainer,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: "NaviSansBold",
                      fontSize: 13.5,
                      lineHeight: 18,
                      color: amberCellar.colors.onPrimaryContainer,
                      textAlign: "center",
                    }}
                  >
                    마이페이지
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                <View style={{ gap: 5 }}>
                  <EditorialEyebrow>WELCOME TO CELLAR</EditorialEyebrow>
                  <Text
                    style={{
                      fontFamily: "NaviSansBold",
                      fontSize: 17,
                      lineHeight: 23,
                      color: amberCellar.colors.onSurface,
                    }}
                  >
                    로그인하고 예약·멤버십 이용하기
                  </Text>
                  <Text
                    style={{
                      fontFamily: "NaviSans",
                      fontSize: 12.5,
                      lineHeight: 18,
                      color: amberCellar.colors.onSurfaceVariant,
                    }}
                  >
                    한정판 보틀 사전예약과 주문 내역을 확인하세요
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: isLargeFontScale(fontScale)
                      ? "column"
                      : "row",
                    alignItems: "stretch",
                    gap: 10,
                  }}
                >
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="로그인"
                    onPress={() => navigateFromMenu("/sign-in")}
                    style={({ pressed }) => ({
                      flex: isLargeFontScale(fontScale) ? undefined : 1,
                      minHeight: 44,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderRadius: amberCellar.radii.pill,
                      borderCurve: "continuous",
                      backgroundColor: amberCellar.colors.primaryContainer,
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: "NaviSansBold",
                        fontSize: 14,
                        lineHeight: 18,
                        color: amberCellar.colors.onPrimaryContainer,
                        textAlign: "center",
                      }}
                    >
                      로그인
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="회원가입"
                    onPress={() => navigateFromMenu("/sign-up")}
                    style={({ pressed }) => ({
                      flex: isLargeFontScale(fontScale) ? undefined : 1,
                      minHeight: 44,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderRadius: amberCellar.radii.pill,
                      borderCurve: "continuous",
                      backgroundColor: pressed
                        ? amberCellar.colors.surfaceHighest
                        : amberCellar.colors.surfaceHigh,
                      borderWidth: 1,
                      borderColor: "#53443866",
                      alignItems: "center",
                      justifyContent: "center",
                    })}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: "NaviSansMedium",
                        fontSize: 14,
                        lineHeight: 18,
                        color: amberCellar.colors.onSurface,
                        textAlign: "center",
                      }}
                    >
                      회원가입
                    </Text>
                  </Pressable>
                </View>
              </View>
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
              <SurfaceCard style={{ borderColor: "#53443838" }}>
                {group.items.map(
                  (
                    { href, label, icon: IconComponent, accentDot },
                    rowIndex,
                  ) => (
                    <Pressable
                      key={href}
                      accessibilityRole="link"
                      accessibilityLabel={label}
                      onPress={() => navigateFromMenu(href)}
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingHorizontal: 16,
                        minHeight: 54,
                        gap: 12,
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
                          gap: 12,
                        }}
                      >
                        <View
                          pointerEvents="none"
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                          aria-hidden
                          style={{
                            width: 22,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <IconComponent
                            size={18}
                            color={
                              accentDot
                                ? amberCellar.colors.primaryContainer
                                : amberCellar.colors.onSurfaceVariant
                            }
                            strokeWidth={1.75}
                          />
                        </View>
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
                  ),
                )}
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
export const BottleCard = memo(function BottleCard({
  bottle,
  windowWidth,
  fontScale: fontScaleProp,
  onPressIn,
}: {
  bottle: BottleResponse;
  windowWidth?: number;
  fontScale?: number;
  onPressIn?: () => void;
}) {
  const press = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => {
    const p = press.get();
    return {
      opacity: 1 - p * 0.14,
      transform: [{ scale: 1 - p * 0.015 }],
    };
  });
  const handlePressIn = useCallback(() => {
    press.set(
      withTiming(1, {
        duration: 70,
        reduceMotion: ReduceMotion.System,
      }),
    );
    onPressIn?.();
  }, [onPressIn, press]);
  const handlePressOut = useCallback(() => {
    press.set(
      withTiming(0, {
        duration: 110,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [press]);
  const dims =
    windowWidth == null || fontScaleProp == null
      ? Dimensions.get("window")
      : undefined;
  const width = windowWidth ?? dims?.width ?? 390;
  const fontScale = fontScaleProp ?? dims?.fontScale ?? 1;
  const bodyPadding = width >= 375 || fontScale > 1.3 ? 12 : 10;
  const stackB2bPrice = width < 375 || fontScale >= 1.15;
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
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={brand.cardPressable}
      >
        <Animated.View style={[brand.card, pressStyle]}>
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
                    <View
                      key={String(label)}
                      style={[
                        brand.between,
                        stackB2bPrice
                          ? {
                              flexDirection: "column",
                              alignItems: "flex-start",
                              gap: 1,
                            }
                          : null,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={{
                          ...brand.meta,
                          fontSize: 10,
                          flexShrink: 1,
                        }}
                      >
                        {label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[brand.price, { flexShrink: 0 }]}
                      >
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
        </Animated.View>
      </Pressable>
    </Link>
  );
});
export { Search, ChevronDown };
export const brand = StyleSheet.create({
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  cardPressable: {
    width: "100%",
    flex: 1,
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
