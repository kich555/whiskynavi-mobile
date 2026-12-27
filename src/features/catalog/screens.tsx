import {
  useAdultProfile,
  adultAllowed,
  TicketAdultGate,
  TicketPolicy,
} from "./ticket-policy";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { findCachedProduct } from "@/lib/detail-cache";
import { useAfterTransition } from "@/lib/use-after-transition";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ChevronRight,
  CreditCard,
  Globe,
  MapPin,
  Receipt,
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  Ticket,
  Truck,
  X,
} from "lucide-react-native";
import { randomUUID } from "expo-crypto";
import { createURL } from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FLOATING_HEADER_BAR_HEIGHT,
  FloatingGlassHeader,
  GlassHeaderButton,
} from "@/components/native/detail-header";
import {
  getApiV2GeneralProducts,
  getApiV2TicketProducts,
  getApiV2SmartOrderProducts,
  getApiV2GeneralProductsId,
  getApiV2TicketProductsId,
  getApiV2SmartOrderProductsId,
  getOrCreate,
  postApiV2CartsItemsBatch,
  updateQuantity,
  deleteItem,
  getApiV2ShippingPolicy,
  getApiUsersBusinessesPickupLocations,
  getApiUsersMeDeliveryAddresses,
  getApiUsersMe,
  postApiOrdersGeneralItemsDeliveryCartTossTickets,
  postApiV2OrdersGeneralProductsDirectTossTickets,
  postApiV2TicketProductOrdersTossTickets,
  postApiV2SmartOrdersTossTickets,
  type UserOrderTicketResponse,
  type UserGeneralProductResponse,
  type SmartOrderProductResponse,
} from "@/apis/generated/api";
import { readCart, readCartQuote } from "./cart";
import { RichContent } from "@/components/native/rich-content";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
import {
  colors,
  Action,
  ActionRow,
  Badge,
  EditorialEyebrow,
  Field,
  FilterChip,
  SurfaceCard,
  SurfaceLink,
  TonalPillButton,
  Heading,
  Label,
  Loading,
  Message,
  NavLink,
  InfiniteList,
  Photo,
  Quantity,
  RequireAuth,
  Screen,
  Sheet,
  SheetOptionRow,
  SheetSectionLabel,
  Toggle,
  date,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import { useSession } from "@/lib/providers";
import { type PaymentChannel, providerFlow } from "@/lib/provider-flow";

export type Channel = "general" | "ticket" | "smart";
const paths = {
  general: "/general-items",
  ticket: "/ticket-products",
  smart: "/smart-order",
};
const titles = { general: "일반상품", ticket: "이용권", smart: "스마트오더" };
const channelEyebrows: Record<Channel, string> = {
  general: "STORE · GENERAL",
  ticket: "STORE · TICKETS",
  smart: "STORE · SMART ORDER",
};
export function canOrder(
  product: UserGeneralProductResponse | SmartOrderProductResponse,
) {
  return (
    product.saleStatus === "OPEN" &&
    (product.availableQuantity ?? 0) > 0 &&
    (!product.saleStartAt || Date.parse(product.saleStartAt) <= Date.now()) &&
    (!product.saleEndAt || Date.parse(product.saleEndAt) > Date.now())
  );
}
export function ShopScreen() {
  const { channel: requestedChannel } = useLocalSearchParams<{
    channel?: string;
  }>();
  const channel: Channel =
    requestedChannel === "ticket" || requestedChannel === "smart"
      ? requestedChannel
      : "general";
  const channelSeg = useSlidingSegments(channel);
  return (
    <CatalogScreen
      channel={channel}
      onSelectChannel={(next) => router.setParams({ channel: next })}
      navigation={
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 2 }}
        >
          <SlidingPillContainer
            activeRect={channelSeg.activeRect}
            testID="shop-channel-sliding-thumb"
            style={{ gap: 8 }}
          >
            {(["general", "ticket", "smart"] as const).map((key) => (
              <FilterChip
                key={key}
                compact
                label={titles[key]}
                selected={channel === key}
                hasSlidingThumb={channelSeg.hasThumb}
                onLayout={channelSeg.onSegmentLayout(key)}
                onPress={() => router.setParams({ channel: key })}
              />
            ))}
          </SlidingPillContainer>
        </ScrollView>
      }
    />
  );
}
export function CatalogScreen({
  channel,
  navigation,
  onSelectChannel,
}: {
  channel: Channel;
  navigation?: ReactNode;
  onSelectChannel?: (next: Channel) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const gridColumns =
    channel === "ticket" ? 1 : width >= 375 && fontScale <= 1.3 ? 2 : 1;
  const query = useInfiniteFeed({
    queryKey: ["catalog", channel],
    queryFn: async (page) =>
      (
        await (channel === "ticket"
          ? getApiV2TicketProducts({ page, size: 20, sort: ["createdAt,desc"] })
          : channel === "smart"
            ? getApiV2SmartOrderProducts({ page, size: 20 })
            : getApiV2GeneralProducts({
                page,
                size: 20,
                sort: ["createdAt,desc"],
              }))
      ).data,
  });
  const otherChannels = (["general", "ticket", "smart"] as const).filter(
    (key) => key !== channel,
  );
  const navigateToChannel = (next: Channel) => {
    if (onSelectChannel) onSelectChannel(next);
    else router.push(paths[next] as never);
  };
  return (
    <InfiniteList
      skeleton={<Loading variant="cards" columns={gridColumns} />}
      columns={gridColumns}
      columnGap={12}
      rowGap={0}
      title={titles[channel]}
      emptyContent={
        <SurfaceCard style={commerceStyles.emptyCatalogCard}>
          <View
            style={commerceStyles.emptyCatalogRing}
            {...decorativeIconAccessibility(Platform.OS)}
          >
            {channel === "ticket" ? (
              <Ticket
                size={26}
                strokeWidth={1.6}
                color={amberCellar.colors.secondary}
              />
            ) : channel === "smart" ? (
              <Store
                size={26}
                strokeWidth={1.6}
                color={amberCellar.colors.secondary}
              />
            ) : (
              <ShoppingBag
                size={26}
                strokeWidth={1.6}
                color={amberCellar.colors.secondary}
              />
            )}
          </View>
          <View style={commerceStyles.emptyCatalogCopy}>
            <Text style={commerceStyles.emptyCatalogTitle}>상품이 없어요</Text>
            <Text style={commerceStyles.emptyCatalogDesc}>
              {
                "현재 판매 중인 상품이 없습니다.\n다른 상품 분류를 확인해 보세요."
              }
            </Text>
          </View>
          <View style={commerceStyles.emptyCatalogActions}>
            <Action
              size="compact"
              title={`${titles[otherChannels[0]]} 둘러보기`}
              onPress={() => navigateToChannel(otherChannels[0])}
            />
            <Action
              size="compact"
              secondary
              title={`${titles[otherChannels[1]]} 보기`}
              onPress={() => navigateToChannel(otherChannels[1])}
            />
          </View>
        </SurfaceCard>
      }
      hideTitle
      {...query.feed}
      header={
        <View style={commerceStyles.catalogHeader}>
          {navigation}
          <View style={commerceStyles.catalogTitleRow}>
            <Text
              accessibilityRole="header"
              style={commerceStyles.catalogHeadline}
            >
              {titles[channel]}
            </Text>
            {channel === "smart" ? (
              <View style={commerceStyles.pickupOnlyPill}>
                <View {...decorativeIconAccessibility(Platform.OS)}>
                  <Store size={12} color={amberCellar.colors.secondary} />
                </View>
                <Text style={commerceStyles.pickupOnlyText}>
                  매장 픽업 전용
                </Text>
              </View>
            ) : channel === "ticket" ? (
              <SurfaceLink
                href="/foreign/ticket-product"
                style={commerceStyles.foreignPill}
              >
                <View {...decorativeIconAccessibility(Platform.OS)}>
                  <Globe size={13} color={amberCellar.colors.secondary} />
                </View>
                <Text style={commerceStyles.foreignPillText}>EN / 日本語</Text>
              </SurfaceLink>
            ) : null}
          </View>
          <View style={commerceStyles.utilityBar}>
            {query.isLoading ? (
              <Loading variant="inline" label="상품 수 불러오는 중" />
            ) : (
              <Text style={commerceStyles.countText}>
                판매중인 {titles[channel]}{" "}
                <Text style={commerceStyles.countNumber}>{query.total}</Text>건
              </Text>
            )}
            <View style={commerceStyles.utilityActions}>
              {channel === "general" ? (
                <>
                  <SurfaceLink
                    href="/general-items/cart"
                    style={commerceStyles.utilityLink}
                  >
                    <View {...decorativeIconAccessibility(Platform.OS)}>
                      <ShoppingBag
                        size={14}
                        color={amberCellar.colors.secondary}
                      />
                    </View>
                    <Text style={commerceStyles.utilityLinkText}>장바구니</Text>
                  </SurfaceLink>
                  <View style={commerceStyles.utilityDivider} />
                </>
              ) : null}
              <SurfaceLink
                href="/orders/guest"
                style={commerceStyles.utilityLink}
              >
                <Text style={commerceStyles.utilityLinkText}>
                  비회원 주문 조회
                </Text>
              </SurfaceLink>
            </View>
          </View>
          {channel === "ticket" ? (
            <View style={commerceStyles.ticketInfoStrip}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <ShieldCheck size={16} color={amberCellar.colors.secondary} />
              </View>
              <Text style={commerceStyles.ticketInfoText}>
                성인 전용 이용권은 만 19세 이상 본인인증 후 구매할 수 있습니다.
              </Text>
            </View>
          ) : null}
          {channel === "smart" ? (
            <View style={commerceStyles.notice}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <ShieldAlert size={16} color={amberCellar.colors.primary} />
              </View>
              <Text style={commerceStyles.noticeText}>
                19세 미만은 주류를 구매할 수 없습니다. 픽업 시 신분증을 지참해
                주세요.
              </Text>
            </View>
          ) : null}
        </View>
      }
      renderItem={(product) => {
        const available = canOrder(product);
        const statusText = available
          ? "판매중"
          : (product.availableQuantity ?? 0) < 1 ||
              product.saleStatus === "SOLD_OUT"
            ? "품절"
            : product.saleStatus === "CLOSED"
              ? "판매 종료"
              : "판매 대기";
        if (channel === "ticket") {
          const isAdult =
            "adultVerificationRequired" in product &&
            Boolean(product.adultVerificationRequired);
          const validFrom =
            "ticketValidFrom" in product &&
            typeof product.ticketValidFrom === "string"
              ? product.ticketValidFrom
              : undefined;
          const validUntil =
            "ticketValidUntil" in product &&
            typeof product.ticketValidUntil === "string"
              ? product.ticketValidUntil
              : undefined;
          return (
            <SurfaceLink
              href={`${paths[channel]}/${product.id}`}
              testID={`product-card-${product.id}`}
              accessibilityLabel={`${product.name} 상세보기`}
              style={[
                commerceStyles.ticketPassCard,
                !available && { opacity: 0.68 },
              ]}
            >
              <View style={commerceStyles.ticketPassTop}>
                <View style={commerceStyles.badgeRow}>
                  <SaleBadge available={available} label={statusText} />
                  {isAdult ? (
                    <Badge label="만 19세 이상" tone="secondary" />
                  ) : null}
                </View>
                <View
                  testID={`product-image-${product.id}`}
                  style={commerceStyles.ticketPassThumb}
                >
                  {product.imageUrl ? (
                    <Photo
                      uri={product.imageUrl}
                      label={product.name ?? "이용권"}
                      backgroundColor="transparent"
                    />
                  ) : (
                    <View
                      style={commerceStyles.ticketThumbFallback}
                      {...decorativeIconAccessibility(Platform.OS)}
                    >
                      <Ticket size={18} color={amberCellar.colors.primary} />
                    </View>
                  )}
                </View>
              </View>
              <Text numberOfLines={2} style={commerceStyles.ticketPassTitle}>
                {product.name}
              </Text>
              {validFrom || validUntil ? (
                <Text style={commerceStyles.ticketPassValidity}>
                  이용 기간: {date(validFrom)} ~ {date(validUntil)}
                </Text>
              ) : null}
              <View style={commerceStyles.ticketPassFooter}>
                <Text style={commerceStyles.ticketPassPrice}>
                  {money(product.salePrice)}
                </Text>
                <View style={commerceStyles.ticketPassMetaRight}>
                  <Text
                    style={[
                      commerceStyles.ticketPassStock,
                      !available && { color: amberCellar.colors.outline },
                    ]}
                  >
                    {available
                      ? `${product.availableQuantity ?? 0}매 남음`
                      : statusText}
                  </Text>
                  <View style={commerceStyles.detailCue}>
                    <Text style={commerceStyles.detailCueText}>상세보기</Text>
                    <ArrowUpRight
                      size={13}
                      color={amberCellar.colors.secondary}
                      {...decorativeIconAccessibility(Platform.OS)}
                    />
                  </View>
                </View>
              </View>
            </SurfaceLink>
          );
        }
        return (
          <SurfaceLink
            href={`${paths[channel]}/${product.id}`}
            testID={`product-card-${product.id}`}
            accessibilityLabel={`${product.name} 상세보기`}
            style={[commerceStyles.listCard, { flex: 1 }]}
          >
            <View
              testID={`product-image-${product.id}`}
              style={[
                commerceStyles.thumbnail,
                channel === "smart" && commerceStyles.smartThumbnail,
              ]}
            >
              <View style={commerceStyles.thumbnailFrame}>
                <Photo
                  uri={product.imageUrl}
                  label={product.name ?? "상품"}
                  backgroundColor="transparent"
                  fill
                />
              </View>
              <View style={commerceStyles.thumbnailBadgeOverlay}>
                <SaleBadge available={available} label={statusText} />
              </View>
            </View>
            <View style={[commerceStyles.cardBody, { flex: 1 }]}>
              {channel === "smart" ? (
                <View style={commerceStyles.smartChannelPill}>
                  <Text style={commerceStyles.channelTag}>매장 픽업</Text>
                </View>
              ) : null}
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={[commerceStyles.cardName, { minHeight: 38 * fontScale }]}
              >
                {product.name}
              </Text>
              <Text style={[commerceStyles.cardPrice, { marginTop: "auto" }]}>
                {money(product.salePrice)}
              </Text>
              <View style={commerceStyles.cardFooter}>
                <Text style={commerceStyles.stockMeta}>
                  {product.availableQuantity ?? 0}개 남음
                </Text>
                <View style={commerceStyles.detailCue}>
                  <Text style={commerceStyles.detailCueText}>상세보기</Text>
                  <ArrowUpRight
                    size={13}
                    color={amberCellar.colors.secondary}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                </View>
              </View>
            </View>
          </SurfaceLink>
        );
      }}
    />
  );
}
const commerceStyles = StyleSheet.create({
  catalogHeader: {
    gap: 10,
    paddingTop: 8,
    paddingBottom: 12,
  },
  catalogTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 10,
    rowGap: 6,
  },
  catalogHeadline: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 19,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
  },
  pickupOnlyPill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: "#e0c2911f",
    borderWidth: 1,
    borderColor: "#e0c29148",
  },
  pickupOnlyText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    color: amberCellar.colors.secondary,
  },
  foreignPill: {
    flexShrink: 0,
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#e0c29140",
  },
  foreignPillText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
  },
  utilityBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  utilityActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  utilityLink: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
  },
  utilityLinkText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  utilityDivider: {
    width: 1,
    height: 11,
    backgroundColor: amberCellar.colors.hairline,
  },
  countText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  countNumber: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "600",
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  ticketInfoStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#e0c29140",
  },
  ticketInfoText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  emptyCatalogCard: {
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: "center",
    gap: 16,
    marginTop: 8,
  },
  emptyCatalogRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCatalogCopy: {
    alignItems: "center",
    gap: 6,
  },
  emptyCatalogTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  emptyCatalogDesc: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  emptyCatalogActions: {
    width: "100%",
    maxWidth: 240,
    gap: 8,
    marginTop: 4,
  },
  listCard: {
    borderWidth: 1,
    borderColor: "#53443838",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  thumbnail: {
    position: "relative",
    aspectRatio: 1,
    padding: 8,
    backgroundColor: amberCellar.colors.surfaceContainer,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  thumbnailFrame: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  smartThumbnail: {
    aspectRatio: 4 / 5,
  },
  thumbnailBadgeOverlay: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 2,
  },
  cardBody: {
    padding: 10,
    gap: 6,
  },
  badgeRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  smartChannelPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.surfaceHigh,
  },
  channelTag: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.onSurfaceVariant,
    fontSize: 10,
    lineHeight: 14,
  },
  cardName: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.onSurface,
    fontSize: 13,
    lineHeight: 19,
  },
  cardPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    color: amberCellar.colors.secondary,
    fontSize: 15,
    lineHeight: 21,
    ...tabularNums,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 6,
    rowGap: 4,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 7,
  },
  stockMeta: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.outline,
    fontSize: 11,
    lineHeight: 16,
    ...tabularNums,
  },
  detailCue: {
    flexShrink: 0,
    flexDirection: "row",
    gap: 2,
    alignItems: "center",
  },
  detailCueText: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.onSurfaceVariant,
    fontSize: 11,
    lineHeight: 16,
  },
  ticketPassCard: {
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    padding: 16,
    gap: 10,
  },
  ticketPassTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  ticketPassThumb: {
    flexShrink: 0,
    width: 44,
    height: 44,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  ticketThumbFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  ticketPassTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  ticketPassValidity: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  ticketPassFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 10,
    rowGap: 6,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 10,
  },
  ticketPassPrice: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  ticketPassMetaRight: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginLeft: "auto",
  },
  ticketPassStock: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.primary,
    ...tabularNums,
  },
  detailScreenContent: {
    padding: 0,
    paddingBottom: 40,
    gap: 16,
  },
  detailBody: {
    paddingHorizontal: 16,
    gap: 16,
  },
  card: {
    padding: 18,
    gap: 12,
  },
  heroStage: {
    position: "relative",
    width: "100%",
    aspectRatio: 4 / 5,
    maxHeight: 500,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.hairline,
    overflow: "hidden",
  },
  stageBadgeOverlay: {
    position: "absolute",
    bottom: 14,
    left: 16,
    zIndex: 2,
  },
  productHeading: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  priceStockRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  detailPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 24,
    lineHeight: 32,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  detailStockLabel: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  metaInset: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 12,
    gap: 6,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  metaLabel: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  metaValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  optionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  optionHeaderTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  optionTag: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  subtotalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 4,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 12,
  },
  subtotalLabel: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  subtotalValue: {
    marginLeft: "auto",
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 18,
    lineHeight: 24,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderColor: "#d98a3c44",
    backgroundColor: amberCellar.colors.surfaceContainer,
    padding: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
  },
  noticeText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
  },
  infoCardText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  cartHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 6,
    paddingTop: 4,
    paddingBottom: 4,
  },
  cartCountBadge: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  cartItemCard: {
    padding: 14,
    gap: 10,
  },
  cartItemBodyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cartThumbBox: {
    flexShrink: 0,
    width: 68,
    height: 68,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c2912e",
    alignItems: "center",
    justifyContent: "center",
  },
  cartTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  cartItemLink: {
    minHeight: 28,
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  cartItemTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  cartRemoveBtn: {
    flexShrink: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  cartUnitPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  cartLineTotal: {
    marginLeft: "auto",
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  cartInvalidBox: {
    padding: 10,
    borderRadius: amberCellar.radii.sm,
    backgroundColor: "#ffb4ab1a",
    borderWidth: 1,
    borderColor: "#ffb4ab44",
  },
  cartInvalidText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.error,
  },
  cartBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 10,
    rowGap: 8,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 10,
  },
  summaryCard: {
    padding: 18,
    gap: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 16,
    rowGap: 4,
  },
  summaryLabelWrap: {
    flexShrink: 1,
    minWidth: 0,
  },
  summaryValue: {
    marginLeft: "auto",
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  summaryTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    columnGap: 16,
    rowGap: 4,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 12,
  },
  summaryTotalText: {
    marginLeft: "auto",
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 19,
    lineHeight: 26,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  emptyCartCard: {
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: "center",
    gap: 14,
  },
  emptyCartRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCartHeading: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  emptyCartActions: {
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  checkoutSection: {
    padding: 16,
    gap: 12,
  },
  checkoutSectionTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
  },
  checkoutItemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkoutThumb: {
    flexShrink: 0,
    width: 52,
    height: 52,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  checkoutItemTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  checkoutItemMetaRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 8,
    rowGap: 2,
  },
  checkoutItemSub: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  checkoutItemSubtotal: {
    marginLeft: "auto",
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  savedAddressPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#d98a3c66",
  },
  savedAddressLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  savedAddressText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
  },
  savedAddressApply: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.primary,
  },
  paymentMethodCaption: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingTop: 4,
  },
  paymentMethodText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  freeShippingHint: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.tertiary,
    textAlign: "right",
    ...tabularNums,
  },
});
function SaleBadge({
  available,
  label,
}: {
  available: boolean;
  label?: string;
}) {
  // Opaque high-contrast surfaces satisfy WCAG AA contrast checks on both web and native.
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: amberCellar.radii.pill,
        backgroundColor: available ? "#12363e" : amberCellar.colors.surfaceHigh,
      }}
    >
      <Text
        style={{
          fontFamily: amberCellar.fonts.bold,
          fontSize: 11,
          lineHeight: 15,
          color: available
            ? amberCellar.colors.tertiary
            : amberCellar.colors.onSurfaceVariant,
        }}
      >
        {label ?? (available ? "판매중" : "품절")}
      </Text>
    </View>
  );
}
export function ProductScreen({ channel }: { channel: Channel }) {
  const params = useLocalSearchParams<{
    saleId?: string;
    productId?: string;
  }>();
  const id = Number(params.saleId ?? params.productId);
  const { width } = useWindowDimensions();
  const [quantity, setQuantity] = useState(1);
  const [optionId, setOptionId] = useState<number>();
  const [optionSheet, setOptionSheet] = useState(false);
  const task = useTask();
  const client = useQueryClient();
  const settled = useAfterTransition();
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const query = useQuery({
    queryKey: ["product", channel, id],
    queryFn: async () =>
      (
        await (channel === "ticket"
          ? getApiV2TicketProductsId(id)
          : channel === "smart"
            ? getApiV2SmartOrderProductsId(id)
            : getApiV2GeneralProductsId(id))
      ).data,
    placeholderData: () => findCachedProduct(client, channel, id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
  const cartQuery = useQuery({
    queryKey: ["cart"],
    queryFn: readCart,
    enabled: channel === "general",
  });
  const cartCount =
    cartQuery.data?.items?.reduce(
      (sum, item) => sum + (item.quantity ?? 1),
      0,
    ) ?? 0;
  const { signedIn } = useSession();
  const adultProfile = useAdultProfile(id);
  const member = useQuery({
    queryKey: ["me"],
    queryFn: () => getApiUsersMe(),
    enabled: signedIn && channel === "ticket",
  });
  const product = query.data;
  const options = product && "options" in product ? product.options : undefined;
  const selected = options?.values?.find((option) => option.id === optionId);
  const limit = Math.min(
    product?.maxOrderQuantity ?? 99,
    product?.availableQuantity ?? 0,
    selected?.availableQuantity ?? Infinity,
  );
  const permitted =
    product &&
    canOrder(product) &&
    quantity <= limit &&
    (!options?.required || Boolean(optionId));
  if (
    channel === "ticket" &&
    product &&
    "adultVerificationRequired" in product &&
    product.adultVerificationRequired &&
    !adultAllowed(
      signedIn ? member.data?.data.birthDate : adultProfile?.birthDate,
    )
  )
    return (
      <TicketAdultGate
        member={signedIn}
        saleId={id}
        preview={{
          name: product.name,
          salePrice: product.salePrice,
          availableQuantity: product.availableQuantity,
        }}
      />
    );
  const unitPrice =
    (product?.salePrice ?? 0) + (selected?.additionalPrice ?? 0);
  const productAvailable = product ? canOrder(product) : false;
  const productStatusLabel = product
    ? productAvailable
      ? "판매중"
      : (product.availableQuantity ?? 0) < 1 ||
          product.saleStatus === "SOLD_OUT"
        ? "품절"
        : product.saleStatus === "CLOSED"
          ? "판매 종료"
          : "판매 대기"
    : "품절";
  const handleShare = () => {
    const shareTitle = product?.name ?? `${titles[channel]} 상세`;
    const shareUrl = createURL(`${paths[channel]}/${id}`);
    void Share.share({
      title: shareTitle,
      message: `${shareTitle}\n${shareUrl}`,
      url: shareUrl,
    }).catch(() => undefined);
  };
  const hasHero = Boolean(product);
  const heroImageUri = selected?.imageUrl ?? product?.imageUrl;
  return (
    <Screen
      scrollY={scrollY}
      contentStyle={commerceStyles.detailScreenContent}
      overlay={
        <FloatingGlassHeader
          title={product?.name ?? `${titles[channel]} 상세`}
          fallbackHref={paths[channel] as never}
          backLabel="목록으로 돌아가기"
          scrollY={scrollY}
          solid={!hasHero}
          rightActions={
            <>
              <GlassHeaderButton
                accessibilityLabel="상품 공유"
                onPress={handleShare}
                icon={<Share2 size={18} color={amberCellar.colors.onSurface} />}
              />
              {channel === "general" ? (
                <GlassHeaderButton
                  accessibilityLabel="장바구니"
                  badgeCount={cartCount}
                  onPress={() => router.push("/general-items/cart")}
                  icon={
                    <ShoppingBag
                      size={18}
                      color={amberCellar.colors.onSurface}
                    />
                  }
                />
              ) : null}
            </>
          }
        />
      }
    >
      {!hasHero ? (
        <View
          style={[
            commerceStyles.detailBody,
            { paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 12 },
          ]}
        >
          <Message error={query.error ?? task.error} />
          {query.isPending ? <Loading variant="detail" /> : null}
          {!query.isPending ? (
            <NavLink href={paths[channel]}>목록으로</NavLink>
          ) : null}
        </View>
      ) : null}
      {product ? (
        <>
          <View
            style={[
              commerceStyles.heroStage,
              heroImageUri
                ? {
                    paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 8,
                    paddingHorizontal: 20,
                    paddingBottom: 24,
                  }
                : null,
            ]}
          >
            <Photo
              uri={heroImageUri}
              label={product.name ?? "상품"}
              backgroundColor="transparent"
              fill
            />
            <View style={commerceStyles.stageBadgeOverlay}>
              <SaleBadge
                available={productAvailable}
                label={productStatusLabel}
              />
            </View>
          </View>

          <View style={commerceStyles.detailBody}>
            <Message error={query.error ?? task.error} />
            <SurfaceCard style={commerceStyles.card}>
              <View style={commerceStyles.productHeading}>
                <EditorialEyebrow>{channelEyebrows[channel]}</EditorialEyebrow>
                {channel === "ticket" &&
                "adultVerificationRequired" in product &&
                product.adultVerificationRequired ? (
                  <Badge label="만 19세 이상" tone="secondary" />
                ) : channel === "smart" ? (
                  <Badge label="매장 픽업 전용" tone="secondary" />
                ) : null}
              </View>
              <Text
                accessibilityRole="header"
                style={[styles.title, { fontSize: 21, lineHeight: 29 }]}
              >
                {product.name}
              </Text>
              <View style={commerceStyles.priceStockRow}>
                <Text style={commerceStyles.detailPrice}>
                  {money(unitPrice)}
                </Text>
                <Text style={commerceStyles.detailStockLabel}>
                  {product.availableQuantity ?? 0} /{" "}
                  {product.totalQuantity ?? 0}
                  {channel === "ticket" ? "매 남음" : "개 남음"}
                </Text>
              </View>

              {product.maxOrderQuantity ||
              (channel === "ticket" && "ticketValidFrom" in product) ? (
                <View style={commerceStyles.metaInset}>
                  {product.maxOrderQuantity ? (
                    <Label muted>
                      인당 구매 한도 {product.maxOrderQuantity}개 · 옵션과 이전
                      구매를 합산합니다.
                    </Label>
                  ) : null}
                  {channel === "ticket" && "ticketValidFrom" in product ? (
                    <Label muted>
                      이용 기간: {date(product.ticketValidFrom)} ~{" "}
                      {date(product.ticketValidUntil)}
                    </Label>
                  ) : null}
                </View>
              ) : null}
            </SurfaceCard>

            {options ? (
              <SurfaceCard style={commerceStyles.card}>
                <View style={commerceStyles.optionHeaderRow}>
                  <Text
                    style={[
                      commerceStyles.optionHeaderTitle,
                      { flex: 1, minWidth: 0 },
                    ]}
                  >
                    {options.name ?? "상품 옵션"}
                  </Text>
                  <Text style={commerceStyles.optionTag}>
                    {options.required ? "필수 선택" : "선택 옵션"}
                  </Text>
                </View>
                <Action
                  secondary
                  leading={
                    <SlidersHorizontal
                      size={16}
                      color={amberCellar.colors.secondary}
                    />
                  }
                  title={selected?.label ?? selected?.value ?? "옵션 선택"}
                  onPress={() => setOptionSheet(true)}
                />
                <Sheet
                  visible={optionSheet}
                  eyebrow="PRODUCT OPTIONS"
                  title="상품 옵션"
                  badge={
                    options.values?.length
                      ? String(options.values.length)
                      : undefined
                  }
                  onDismiss={() => setOptionSheet(false)}
                >
                  <SheetSectionLabel>
                    {options.name ?? "옵션 선택"}
                  </SheetSectionLabel>
                  <View style={{ gap: 10 }}>
                    {!options.required ? (
                      <SheetOptionRow
                        variant="card"
                        title="선택 안 함"
                        selected={!optionId}
                        onPress={() => {
                          setOptionId(undefined);
                          setOptionSheet(false);
                        }}
                      />
                    ) : null}
                    {options.values?.map((option) => {
                      const soldOut = (option.availableQuantity ?? 0) < 1;
                      const extra = option.additionalPrice ?? 0;
                      return (
                        <SheetOptionRow
                          key={option.id}
                          variant="card"
                          title={option.label ?? option.value ?? "옵션"}
                          meta={extra > 0 ? `+${money(extra)}` : "기본"}
                          selected={option.id === optionId}
                          disabled={soldOut}
                          disabledBadge={soldOut ? "품절" : undefined}
                          onPress={() => {
                            setOptionId(option.id);
                            setQuantity(1);
                            setOptionSheet(false);
                          }}
                        />
                      );
                    })}
                  </View>
                </Sheet>
              </SurfaceCard>
            ) : null}

            <SurfaceCard style={commerceStyles.card}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <View style={{ gap: 2, flexShrink: 1, minWidth: 0 }}>
                  <Text style={commerceStyles.optionHeaderTitle}>
                    구매 수량
                  </Text>
                  {limit > 0 && limit < 99 ? (
                    <Text style={commerceStyles.metaLabel}>
                      최대 {limit}개 선택 가능
                    </Text>
                  ) : null}
                </View>
                <Quantity value={quantity} onChange={setQuantity} max={limit} />
              </View>
              <View style={commerceStyles.subtotalRow}>
                <Text style={commerceStyles.subtotalLabel}>총 상품 금액</Text>
                <Text style={commerceStyles.subtotalValue}>
                  {money(unitPrice * quantity)}
                </Text>
              </View>
              <View testID="purchase-actions">
                <ActionRow
                  compact
                  hasIcon
                  containerPadding={70}
                  gap={8}
                  maxLabelChars={6.3}
                  forceStack={
                    channel !== "general" || !permitted || width < 375
                  }
                >
                  {channel === "general" ? (
                    <Action
                      size="compact"
                      secondary
                      leading={<ShoppingCart size={18} color={colors.text} />}
                      title="장바구니 담기"
                      disabled={!permitted || task.pending}
                      onPress={() =>
                        void task.run(async () => {
                          await getOrCreate();
                          await postApiV2CartsItemsBatch({
                            items: [
                              { generalProductId: id, quantity, optionId },
                            ],
                          });
                          await client.invalidateQueries({
                            queryKey: ["cart"],
                          });
                          router.push("/general-items/cart");
                        })
                      }
                    />
                  ) : null}
                  <Action
                    size="compact"
                    leading={
                      channel === "smart" ? (
                        <MapPin
                          size={18}
                          color={amberCellar.colors.onPrimaryContainer}
                        />
                      ) : channel === "ticket" ? (
                        <Ticket
                          size={18}
                          color={amberCellar.colors.onPrimaryContainer}
                        />
                      ) : (
                        <ShoppingBag
                          size={18}
                          color={amberCellar.colors.onPrimaryContainer}
                        />
                      )
                    }
                    title={
                      permitted
                        ? channel === "smart"
                          ? "픽업 주문하기"
                          : "바로 주문하기"
                        : "현재 주문할 수 없습니다"
                    }
                    disabled={!permitted || task.pending}
                    onPress={() =>
                      router.push(
                        (channel === "smart"
                          ? `/smart-order/${id}/order?quantity=${quantity}`
                          : `${channel === "ticket" ? "/ticket-products/order" : "/general-items/delivery-order"}?saleId=${id}&quantity=${quantity}${optionId ? `&optionId=${optionId}` : ""}`) as never,
                      )
                    }
                  />
                </ActionRow>
              </View>
            </SurfaceCard>

            <SurfaceCard style={commerceStyles.card}>
              <EditorialEyebrow>PRODUCT DETAILS</EditorialEyebrow>
              <Heading>상품 상세 안내</Heading>
              {settled &&
              (!query.isPlaceholderData || Boolean(product.description)) ? (
                <RichContent html={product.description} />
              ) : (
                <View style={{ minHeight: 48 }}>
                  <Loading variant="inline" label="상품 설명 불러오는 중" />
                </View>
              )}
            </SurfaceCard>

            {channel === "ticket" ? (
              <TicketPolicy />
            ) : (
              <SurfaceCard style={commerceStyles.infoCard}>
                <View {...decorativeIconAccessibility(Platform.OS)}>
                  <Truck size={18} color={amberCellar.colors.secondary} />
                </View>
                <Text style={commerceStyles.infoCardText}>
                  제주·도서산간 지역은 추가 배송비가 발생할 수 있습니다. 최종
                  결제 금액을 확인해 주세요.
                </Text>
              </SurfaceCard>
            )}
            {channel === "smart" ? (
              <View style={commerceStyles.notice}>
                <View {...decorativeIconAccessibility(Platform.OS)}>
                  <ShieldAlert size={18} color={amberCellar.colors.primary} />
                </View>
                <Text style={commerceStyles.noticeText}>
                  19세 미만은 주류를 구매할 수 없습니다. 픽업 시 신분증을 지참해
                  주세요.
                </Text>
              </View>
            ) : null}
            <View style={styles.row}>
              <NavLink href="/terms">판매·교환·환불 정책 확인</NavLink>
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}
export function CartScreen() {
  const client = useQueryClient();
  const task = useTask();
  const query = useQuery({
    queryKey: ["cart"],
    queryFn: readCart,
  });
  const priced = useQuery({
    queryKey: ["cart", "quote"],
    queryFn: readCartQuote,
    enabled: Boolean(query.data?.items?.length),
  });
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["cart"] });
  };
  const totalQty =
    query.data?.items?.reduce((sum, item) => sum + (item.quantity ?? 1), 0) ??
    0;
  return (
    <Screen refresh={() => void refresh()} refreshing={query.isFetching}>
      <View style={commerceStyles.cartHeaderRow}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <EditorialEyebrow>SHOPPING BAG</EditorialEyebrow>
          <Text
            accessibilityRole="header"
            style={[styles.title, { fontSize: 22, lineHeight: 30 }]}
          >
            일반상품 장바구니
          </Text>
        </View>
        {totalQty > 0 ? (
          <Text style={commerceStyles.cartCountBadge}>{totalQty}개</Text>
        ) : null}
      </View>
      <Message error={query.error ?? task.error ?? priced.error} />
      {query.isLoading ? <Loading variant="rows" /> : null}
      {query.data?.items?.length ? (
        <View style={{ gap: 12 }}>
          {query.data.items.map((item) => (
            <SurfaceCard
              key={item.cartItemId}
              style={commerceStyles.cartItemCard}
            >
              <View style={commerceStyles.cartItemBodyRow}>
                <View
                  style={commerceStyles.cartThumbBox}
                  {...decorativeIconAccessibility(Platform.OS)}
                >
                  <ShoppingBag size={24} color={amberCellar.colors.secondary} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <View style={commerceStyles.cartTitleRow}>
                    <SurfaceLink
                      href={`/general-items/${item.generalProductId}`}
                      style={commerceStyles.cartItemLink}
                    >
                      <Text
                        numberOfLines={2}
                        style={commerceStyles.cartItemTitle}
                      >
                        {item.itemName}
                      </Text>
                    </SurfaceLink>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="장바구니에서 삭제"
                      accessibilityState={{ disabled: task.pending }}
                      disabled={task.pending}
                      onPress={() =>
                        void task.run(async () => {
                          await deleteItem(item.cartItemId!);
                          await refresh();
                        })
                      }
                      style={({ pressed }) => [
                        commerceStyles.cartRemoveBtn,
                        { opacity: task.pending ? 0.4 : pressed ? 0.72 : 1 },
                      ]}
                    >
                      <View {...decorativeIconAccessibility(Platform.OS)}>
                        <X size={16} color={amberCellar.colors.outline} />
                      </View>
                    </Pressable>
                  </View>
                  <Text style={commerceStyles.cartUnitPrice}>
                    단가 {money(item.unitPrice)}
                  </Text>
                </View>
              </View>
              <View style={commerceStyles.cartBottomRow}>
                <Quantity
                  value={item.quantity ?? 1}
                  max={Math.min(
                    item.maxOrderQuantity ?? 99,
                    item.availableQuantity ?? 99,
                  )}
                  onChange={(quantity) =>
                    void task.run(async () => {
                      await updateQuantity(item.cartItemId!, { quantity });
                      await refresh();
                    })
                  }
                />
                <Text style={commerceStyles.cartLineTotal}>
                  {money(item.lineTotalPrice)}
                </Text>
              </View>
              {item.valid === false ? (
                <View style={commerceStyles.cartInvalidBox}>
                  <Text style={commerceStyles.cartInvalidText}>
                    {item.invalidReason ?? "상품을 다시 확인해 주세요."}
                  </Text>
                </View>
              ) : null}
            </SurfaceCard>
          ))}
        </View>
      ) : !query.isLoading && !query.error ? (
        <>
          <SurfaceCard style={commerceStyles.emptyCartCard}>
            <View
              style={commerceStyles.emptyCartRing}
              {...decorativeIconAccessibility(Platform.OS)}
            >
              <ShoppingBag
                size={26}
                strokeWidth={1.6}
                color={amberCellar.colors.secondary}
              />
            </View>
            <View style={{ alignItems: "center", gap: 6 }}>
              <EditorialEyebrow>EMPTY BAG</EditorialEyebrow>
              <Text style={commerceStyles.emptyCartHeading}>
                장바구니가 비어 있습니다.
              </Text>
              <Label muted>장바구니에 담긴 상품이 없습니다.</Label>
            </View>
            <View style={commerceStyles.emptyCartActions}>
              <TonalPillButton
                title="스토어 둘러보기"
                trailing={
                  <ChevronRight
                    size={16}
                    color={amberCellar.colors.secondary}
                  />
                }
                onPress={() => router.push("/general-items")}
              />
              <NavLink href="/orders/guest">비회원 주문 조회</NavLink>
            </View>
          </SurfaceCard>
          <SurfaceCard elevated style={commerceStyles.summaryCard}>
            <View style={{ gap: 4 }}>
              <EditorialEyebrow>ORDER SUMMARY</EditorialEyebrow>
              <Heading>주문 요약</Heading>
            </View>
            <View style={{ gap: 10 }}>
              <View style={commerceStyles.summaryRow}>
                <View style={commerceStyles.summaryLabelWrap}>
                  <Label muted>상품 금액</Label>
                </View>
                <Text style={commerceStyles.summaryValue}>0원</Text>
              </View>
              <View style={commerceStyles.summaryRow}>
                <View style={commerceStyles.summaryLabelWrap}>
                  <Label muted>배송비</Label>
                </View>
                <Text style={commerceStyles.summaryValue}>0원</Text>
              </View>
              <View style={commerceStyles.summaryTotalRow}>
                <View style={commerceStyles.summaryLabelWrap}>
                  <Label>총 결제 금액</Label>
                </View>
                <Text style={commerceStyles.summaryTotalText}>0원</Text>
              </View>
            </View>
          </SurfaceCard>
        </>
      ) : null}
      {priced.isLoading ? (
        <Loading variant="inline" label="주문 금액 계산 중" />
      ) : null}
      {priced.data && query.data?.items?.length ? (
        <SurfaceCard elevated style={commerceStyles.summaryCard}>
          <View style={{ gap: 4 }}>
            <EditorialEyebrow>ORDER SUMMARY</EditorialEyebrow>
            <Heading>주문 요약</Heading>
          </View>
          <View style={{ gap: 10 }}>
            <View style={commerceStyles.summaryRow}>
              <View style={commerceStyles.summaryLabelWrap}>
                <Label muted>총 수량</Label>
              </View>
              <Text style={commerceStyles.summaryValue}>{totalQty}개</Text>
            </View>
            <View style={commerceStyles.summaryRow}>
              <View style={commerceStyles.summaryLabelWrap}>
                <Label muted>상품 금액</Label>
              </View>
              <Text style={commerceStyles.summaryValue}>
                {money(priced.data.data.itemsTotalPrice)}
              </Text>
            </View>
            <View style={{ gap: 4 }}>
              <View style={commerceStyles.summaryRow}>
                <View style={commerceStyles.summaryLabelWrap}>
                  <Label muted>배송비</Label>
                </View>
                <Text style={commerceStyles.summaryValue}>
                  {money(priced.data.data.shippingFee)}
                </Text>
              </View>
              {priced.data.data.freeShippingRemainingAmount ? (
                <Text style={commerceStyles.freeShippingHint}>
                  {money(priced.data.data.freeShippingRemainingAmount)} 추가
                  구매 시 무료 배송
                </Text>
              ) : null}
            </View>
            <View style={commerceStyles.summaryTotalRow}>
              <View style={commerceStyles.summaryLabelWrap}>
                <Label>총 결제 금액</Label>
              </View>
              <Text
                accessibilityRole="header"
                style={commerceStyles.summaryTotalText}
              >
                총 {money(priced.data.data.totalPrice)}
              </Text>
            </View>
          </View>
          <Action
            title="주문서 작성"
            leading={
              <Receipt
                size={18}
                color={amberCellar.colors.onPrimaryContainer}
              />
            }
            disabled={
              task.pending ||
              query.data.items.some((item) => item.valid === false)
            }
            onPress={() => router.push("/general-items/cart/order")}
          />
        </SurfaceCard>
      ) : null}
      {query.data?.items?.length || query.error ? (
        <View style={styles.row}>
          <NavLink href="/general-items">상품 둘러보기</NavLink>
          <NavLink href="/orders/guest">비회원 주문 조회</NavLink>
        </View>
      ) : null}
    </Screen>
  );
}
export function CheckoutScreen({ channel }: { channel: PaymentChannel }) {
  return channel === "smart" ? (
    <RequireAuth>
      <CheckoutForm channel={channel} />
    </RequireAuth>
  ) : (
    <CheckoutForm channel={channel} />
  );
}
function CheckoutForm({ channel }: { channel: PaymentChannel }) {
  const params = useLocalSearchParams<{
    saleId?: string;
    productId?: string;
    quantity?: string;
    optionId?: string;
    selections?: string;
  }>();
  const { signedIn } = useSession();
  const id = Number(params.saleId ?? params.productId);
  const [quantity] = useState(Number(params.quantity ?? 1));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [memo, setMemo] = useState("");
  const [pickup, setPickup] = useState<number>();
  const [agree, setAgree] = useState(false);
  const task = useTask();
  const identity = useRef({ fingerprint: "", key: randomUUID() });
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => getApiUsersMe(),
    enabled: signedIn,
  });
  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: () => getApiUsersMeDeliveryAddresses(),
    enabled: signedIn && (channel === "cart" || channel === "direct"),
  });
  const product = useQuery({
    queryKey: ["product", channel === "direct" ? "general" : channel, id],
    queryFn: async () =>
      (
        await (channel === "ticket"
          ? getApiV2TicketProductsId(id)
          : channel === "smart"
            ? getApiV2SmartOrderProductsId(id)
            : getApiV2GeneralProductsId(id))
      ).data,
    enabled: channel !== "cart" && Number.isSafeInteger(id) && id > 0,
  });
  const cart = useQuery({
    queryKey: ["cart", "quote"],
    queryFn: readCartQuote,
    enabled: channel === "cart",
  });
  const shipping = useQuery({
    queryKey: ["shipping"],
    queryFn: () => getApiV2ShippingPolicy(),
    enabled: channel === "direct",
  });
  const locations = useQuery({
    queryKey: ["pickup-locations"],
    queryFn: async () => {
      const first = await getApiUsersBusinessesPickupLocations({
        page: 0,
        size: 100,
      });
      const rest = await Promise.all(
        Array.from(
          { length: Math.max(0, (first.data.page?.totalPages ?? 1) - 1) },
          (_, i) =>
            getApiUsersBusinessesPickupLocations({ page: i + 1, size: 100 }),
        ),
      );
      return [first, ...rest].flatMap((r) => r.data.content ?? []);
    },
    enabled: channel === "smart",
  });
  const adultProfile = useAdultProfile(id);
  const adultRequired =
    channel === "ticket" &&
    product.data &&
    "adultVerificationRequired" in product.data &&
    product.data.adultVerificationRequired;
  const verifiedGuest = adultRequired && !signedIn ? adultProfile : null;
  const customerName = verifiedGuest?.name || name || me.data?.data.name || "";
  const customerPhone =
    verifiedGuest?.phone || phone || me.data?.data.phone || "";
  const customerEmail = email || me.data?.data.email || "";
  let selections: { quantity: number; optionId?: number }[] = [
    {
      quantity,
      optionId: params.optionId ? Number(params.optionId) : undefined,
    },
  ];
  let selectionError = "";
  try {
    if (params.selections) {
      if (params.selections.length > 5000) throw new Error();
      const input: unknown = JSON.parse(params.selections);
      if (
        !Array.isArray(input) ||
        !input.length ||
        input.length > 31 ||
        new Set(input.map((item) => item?.optionId)).size !== input.length
      )
        throw new Error();
      selections = input;
    }
    if (
      selections.some(
        (item) =>
          !Number.isSafeInteger(item.quantity) ||
          item.quantity < 1 ||
          (item.optionId !== undefined &&
            (!Number.isSafeInteger(item.optionId) || item.optionId < 1)),
      )
    )
      throw new Error();
  } catch {
    selectionError =
      "주문 수량·옵션이 올바르지 않습니다. 상품에서 다시 선택해 주세요.";
  }
  const physical = channel === "cart" || channel === "direct";
  const totalQuantity = selections.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const selectedProduct = product.data;
  const variants =
    selectedProduct && "options" in selectedProduct
      ? selectedProduct.options
      : undefined;
  const itemsTotal = selectedProduct
    ? selections.reduce(
        (sum, item) =>
          sum +
          ((selectedProduct.salePrice ?? 0) +
            (variants?.values?.find((v) => v.id === item.optionId)
              ?.additionalPrice ?? 0)) *
            item.quantity,
        0,
      )
    : 0;
  const shippingFee =
    channel === "direct" && shipping.data
      ? itemsTotal >= (shipping.data.data.freeShippingThreshold ?? Infinity)
        ? 0
        : (shipping.data.data.baseShippingFee ?? 0)
      : 0;
  const productValid =
    channel === "cart" ||
    Boolean(
      selectedProduct &&
      canOrder(selectedProduct) &&
      totalQuantity <=
        Math.min(
          selectedProduct.maxOrderQuantity ?? Infinity,
          selectedProduct.availableQuantity ?? 0,
        ) &&
      selections.every((item) => {
        const option = variants?.values?.find((v) => v.id === item.optionId);
        return (
          (!variants?.required || Boolean(option)) &&
          (!item.optionId || Boolean(option)) &&
          item.quantity <= (option?.availableQuantity ?? Infinity)
        );
      }),
    );
  const start = () =>
    void task.run(async () => {
      if (selectionError || !productValid)
        throw new Error(
          selectionError || "판매 상태·수량·옵션을 다시 확인해 주세요.",
        );
      if (
        adultRequired &&
        !adultAllowed(
          signedIn
            ? me.data?.data.birthDate
            : providerFlow.ticketProfile(id)?.birthDate,
        )
      )
        throw new Error("상세페이지에서 성인인증을 완료해 주세요.");
      const delivery = {
        receiverName: customerName.trim(),
        receiverPhone: customerPhone.trim(),
        guestEmail: customerEmail.trim(),
        deliveryAddress: address.trim(),
        deliveryMemo: memo,
      };
      if (
        !delivery.receiverName ||
        !delivery.receiverPhone ||
        !delivery.guestEmail ||
        (physical && !delivery.deliveryAddress)
      )
        throw new Error("주문자 정보와 배송 주소를 확인해 주세요.");
      const payload = JSON.stringify({
        channel,
        id,
        selections,
        delivery,
        pickup,
      });
      if (identity.current.fingerprint !== payload)
        identity.current = { fingerprint: payload, key: randomUUID() };
      const options = { headers: { "Idempotency-Key": identity.current.key } };
      const result =
        channel === "cart"
          ? await postApiOrdersGeneralItemsDeliveryCartTossTickets(
              delivery,
              options,
            )
          : channel === "direct"
            ? await postApiV2OrdersGeneralProductsDirectTossTickets(
                {
                  delivery,
                  items: selections.map((item) => ({
                    ...item,
                    generalProductId: id,
                  })),
                },
                options,
              )
            : channel === "ticket"
              ? await postApiV2TicketProductOrdersTossTickets(
                  {
                    ...(verifiedGuest
                      ? {
                          niceRequestNo: verifiedGuest.niceRequestNo,
                          niceWebTransactionId:
                            verifiedGuest.niceWebTransactionId,
                        }
                      : {}),
                    ticketProductId: id,
                    items: selections,
                    customerName,
                    customerPhone,
                    email: customerEmail,
                    orderNote: memo,
                  },
                  options,
                )
              : await postApiV2SmartOrdersTossTickets(
                  {
                    productId: id,
                    pickupBusinessId: pickup!,
                    requestedQuantity: quantity,
                    orderNote: memo,
                  },
                  options,
                );
      const data = result.data;
      const ticket: UserOrderTicketResponse | undefined =
        channel === "smart"
          ? (data as UserOrderTicketResponse)
          : (data as { ticket?: UserOrderTicketResponse }).ticket;
      if (
        !ticket?.clientKey ||
        !ticket.pgOrderId ||
        !ticket.successUrl ||
        !ticket.failUrl ||
        !ticket.amount
      )
        throw new Error("결제 티켓 정보가 올바르지 않습니다.");
      if (
        new URL(ticket.successUrl).protocol !== "https:" ||
        new URL(ticket.failUrl).protocol !== "https:"
      )
        throw new Error("결제 결과 주소는 HTTPS여야 합니다.");
      providerFlow.set({
        kind: "payment",
        channel,
        ticket,
        customerName,
        customerEmail,
        customerPhone,
      });
      router.push("/provider");
    });
  const screenTitle =
    channel === "smart"
      ? "픽업 주문서"
      : channel === "ticket"
        ? "이용권 주문서"
        : "배송 주문서";
  const checkoutEyebrow =
    channel === "smart"
      ? "CHECKOUT · PICKUP"
      : channel === "ticket"
        ? "CHECKOUT · TICKET"
        : "CHECKOUT · DELIVERY";
  if (
    product.isLoading ||
    cart.isLoading ||
    shipping.isLoading ||
    locations.isLoading ||
    me.isLoading ||
    addresses.isLoading
  )
    return (
      <Screen title={screenTitle}>
        <Loading variant="form" label="주문 정보 불러오는 중" />
      </Screen>
    );
  return (
    <Screen title={screenTitle}>
      <EditorialEyebrow>{checkoutEyebrow}</EditorialEyebrow>
      <Message
        error={
          !productValid && product.data
            ? "판매 상태·수량·옵션을 다시 확인해 주세요."
            : (task.error ??
              product.error ??
              cart.error ??
              shipping.error ??
              locations.error ??
              (selectionError || null))
        }
      />

      {product.data ? (
        <SurfaceCard style={commerceStyles.checkoutSection}>
          <Text style={commerceStyles.checkoutSectionTitle}>
            주문 상품 ({totalQuantity}개)
          </Text>
          <View style={commerceStyles.checkoutItemRow}>
            <View style={commerceStyles.checkoutThumb}>
              {product.data.imageUrl ? (
                <Photo
                  uri={product.data.imageUrl}
                  label={product.data.name ?? "주문 상품"}
                  backgroundColor="transparent"
                />
              ) : (
                <ShoppingBag
                  size={20}
                  color={amberCellar.colors.secondary}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              )}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text numberOfLines={2} style={commerceStyles.checkoutItemTitle}>
                {product.data.name}
              </Text>
              <View style={commerceStyles.checkoutItemMetaRow}>
                <Text style={commerceStyles.checkoutItemSub}>
                  {totalQuantity}개 · 기본 단가 {money(product.data.salePrice)}
                </Text>
                <Text style={commerceStyles.checkoutItemSubtotal}>
                  {money(itemsTotal)}
                </Text>
              </View>
            </View>
          </View>
        </SurfaceCard>
      ) : null}

      {cart.data ? (
        <SurfaceCard style={commerceStyles.checkoutSection}>
          <Text style={commerceStyles.checkoutSectionTitle}>
            주문 상품 ({cart.data.data.items?.length ?? 0}건)
          </Text>
          <View style={commerceStyles.checkoutItemRow}>
            <View
              style={commerceStyles.checkoutThumb}
              {...decorativeIconAccessibility(Platform.OS)}
            >
              <ShoppingBag size={20} color={amberCellar.colors.secondary} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text numberOfLines={2} style={commerceStyles.checkoutItemTitle}>
                {cart.data.data.items?.[0]?.itemName ?? "장바구니 상품"}
                {(cart.data.data.items?.length ?? 0) > 1
                  ? ` 외 ${(cart.data.data.items?.length ?? 1) - 1}건`
                  : ""}
              </Text>
              <View style={commerceStyles.checkoutItemMetaRow}>
                <Text style={commerceStyles.checkoutItemSub}>
                  총{" "}
                  {cart.data.data.items?.reduce(
                    (sum, item) => sum + (item.quantity ?? 1),
                    0,
                  ) ?? 0}
                  개 · 장바구니 주문
                </Text>
                <Text style={commerceStyles.checkoutItemSubtotal}>
                  {money(cart.data.data.itemsTotalPrice)}
                </Text>
              </View>
            </View>
          </View>
        </SurfaceCard>
      ) : null}

      <SurfaceCard style={commerceStyles.checkoutSection}>
        <Text
          accessibilityRole="header"
          style={commerceStyles.checkoutSectionTitle}
        >
          주문자 정보
        </Text>
        <Field
          label="주문자 이름"
          value={customerName}
          onChangeText={setName}
        />
        <Field
          label="연락처"
          keyboardType="phone-pad"
          value={customerPhone}
          onChangeText={setPhone}
        />
        <Field
          label="이메일"
          keyboardType="email-address"
          value={customerEmail}
          onChangeText={setEmail}
        />
      </SurfaceCard>

      {physical ? (
        <SurfaceCard style={commerceStyles.checkoutSection}>
          <Text
            accessibilityRole="header"
            style={commerceStyles.checkoutSectionTitle}
          >
            배송 정보
          </Text>
          {addresses.data?.data.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`저장된 배송지: ${item.address}`}
              onPress={() => {
                setAddress(item.address ?? "");
                setName(item.receiverName ?? customerName);
                setPhone(item.receiverPhone ?? customerPhone);
              }}
              style={({ pressed }) => [
                commerceStyles.savedAddressPill,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <View style={commerceStyles.savedAddressLeft}>
                <View {...decorativeIconAccessibility(Platform.OS)}>
                  <MapPin
                    size={15}
                    color={amberCellar.colors.primaryContainer}
                  />
                </View>
                <Text numberOfLines={1} style={commerceStyles.savedAddressText}>
                  저장된 배송지: {item.address}
                </Text>
              </View>
              <Text style={commerceStyles.savedAddressApply}>적용</Text>
            </Pressable>
          ))}
          <Field
            label="배송 주소 (우편번호·상세주소 포함)"
            value={address}
            onChangeText={setAddress}
            multiline
          />
          <Field label="주문·배송 메모" value={memo} onChangeText={setMemo} />
        </SurfaceCard>
      ) : null}

      {channel === "smart" ? (
        <SurfaceCard style={commerceStyles.checkoutSection}>
          <Text
            accessibilityRole="header"
            style={commerceStyles.checkoutSectionTitle}
          >
            픽업 매장 선택
          </Text>
          {locations.data?.map((item) => (
            <Action
              key={item.id}
              size="compact"
              secondary={pickup !== item.id}
              title={`${item.businessName} · ${item.pickupAddress}`}
              onPress={() => setPickup(item.id)}
            />
          ))}
          <View style={commerceStyles.notice}>
            <View {...decorativeIconAccessibility(Platform.OS)}>
              <ShieldAlert size={16} color={amberCellar.colors.primary} />
            </View>
            <Text style={commerceStyles.noticeText}>
              19세 미만은 주류를 구매할 수 없습니다. 매장 수령 시 신분증을
              지참해 주세요.
            </Text>
          </View>
          <Field label="주문·배송 메모" value={memo} onChangeText={setMemo} />
        </SurfaceCard>
      ) : null}

      {!physical && channel !== "smart" ? (
        <SurfaceCard style={commerceStyles.checkoutSection}>
          <Text
            accessibilityRole="header"
            style={commerceStyles.checkoutSectionTitle}
          >
            요청 사항
          </Text>
          <Field label="주문·배송 메모" value={memo} onChangeText={setMemo} />
        </SurfaceCard>
      ) : null}

      {product.data || cart.data ? (
        <SurfaceCard elevated style={commerceStyles.checkoutSection}>
          <Text
            accessibilityRole="header"
            style={commerceStyles.checkoutSectionTitle}
          >
            결제 금액
          </Text>
          <View style={{ gap: 10 }}>
            <View style={commerceStyles.summaryRow}>
              <View style={commerceStyles.summaryLabelWrap}>
                <Label muted>상품 금액</Label>
              </View>
              <Text style={commerceStyles.summaryValue}>
                {money(cart.data ? cart.data.data.itemsTotalPrice : itemsTotal)}
              </Text>
            </View>
            <View style={commerceStyles.summaryRow}>
              <View style={commerceStyles.summaryLabelWrap}>
                <Label muted>배송비</Label>
              </View>
              <Text style={commerceStyles.summaryValue}>
                {money(cart.data ? cart.data.data.shippingFee : shippingFee)}
              </Text>
            </View>
            <View style={commerceStyles.summaryTotalRow}>
              <View style={commerceStyles.summaryLabelWrap}>
                <Label>최종 결제 금액</Label>
              </View>
              <Text
                accessibilityRole="header"
                style={commerceStyles.summaryTotalText}
              >
                총{" "}
                {money(
                  cart.data
                    ? cart.data.data.totalPrice
                    : itemsTotal + shippingFee,
                )}
              </Text>
            </View>
          </View>
          <View style={commerceStyles.paymentMethodCaption}>
            <View
              style={{ marginTop: 2, flexShrink: 0 }}
              {...decorativeIconAccessibility(Platform.OS)}
            >
              <CreditCard size={15} color={amberCellar.colors.secondary} />
            </View>
            <Text style={commerceStyles.paymentMethodText}>
              토스페이먼츠 (카드 · 간편결제 · 가상계좌)
            </Text>
          </View>
        </SurfaceCard>
      ) : null}

      <SurfaceCard style={commerceStyles.checkoutSection}>
        <Toggle
          label="주문 정보와 판매·환불 정책을 확인하고 동의합니다."
          value={agree}
          onChange={setAgree}
        />
        <NavLink href="/terms">판매·제공 기간·환불 정책</NavLink>
        <Action
          title={task.pending ? "결제 준비 중…" : "결제 진행"}
          disabled={
            task.pending ||
            !agree ||
            !productValid ||
            Boolean(selectionError) ||
            !customerName ||
            !customerPhone ||
            !customerEmail ||
            (physical && !address) ||
            (channel === "smart" && !pickup) ||
            (channel !== "cart" && !product.data) ||
            (channel === "cart" && !cart.data?.data.items?.length)
          }
          onPress={start}
        />
      </SurfaceCard>
    </Screen>
  );
}
