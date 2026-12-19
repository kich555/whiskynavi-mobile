import {
  useAdultProfile,
  adultAllowed,
  TicketAdultGate,
  TicketPolicy,
} from "./ticket-policy";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { EmptyState } from "@/components/native/empty-state";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Globe,
  MapPin,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Ticket,
  Truck,
} from "lucide-react-native";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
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
  colors,
  Action,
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
  return (
    <CatalogScreen
      channel={channel}
      navigation={
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {(["general", "ticket", "smart"] as const).map((key) => (
            <FilterChip
              key={key}
              label={titles[key]}
              selected={channel === key}
              onPress={() => router.setParams({ channel: key })}
            />
          ))}
        </ScrollView>
      }
    />
  );
}
export function CatalogScreen({
  channel,
  navigation,
}: {
  channel: Channel;
  navigation?: ReactNode;
}) {
  const { width, fontScale } = useWindowDimensions();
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
  return (
    <InfiniteList
      skeleton={
        <Loading
          variant="cards"
          columns={width >= 375 && fontScale <= 1.3 ? 2 : 1}
        />
      }
      columns={width >= 375 && fontScale <= 1.3 ? 2 : 1}
      columnGap={14}
      rowGap={0}
      title={titles[channel]}
      emptyContent={
        <EmptyState
          title="상품이 없어요"
          description={
            "현재 판매 중인 상품이 없습니다.\n다른 상품 분류를 확인해 보세요."
          }
        />
      }
      hideTitle
      {...query.feed}
      header={
        <View style={commerceStyles.catalogHeader}>
          <View style={{ gap: 4 }}>
            <EditorialEyebrow>{channelEyebrows[channel]}</EditorialEyebrow>
            <Text style={commerceStyles.catalogHeadline}>
              {titles[channel]}
            </Text>
          </View>
          {channel === "ticket" ? (
            <View style={commerceStyles.foreignBanner}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <Globe size={16} color={amberCellar.colors.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <NavLink href="/foreign/ticket-product">
                  English / 日本語 · PayPal
                </NavLink>
              </View>
            </View>
          ) : null}
          {navigation}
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
                <SurfaceLink
                  href="/general-items/cart"
                  style={commerceStyles.cartPill}
                >
                  <View {...decorativeIconAccessibility(Platform.OS)}>
                    <ShoppingCart
                      size={15}
                      color={amberCellar.colors.secondary}
                    />
                  </View>
                  <Text style={commerceStyles.cartPillText}>장바구니 보기</Text>
                </SurfaceLink>
              ) : null}
              <NavLink href="/orders/guest">비회원 주문 조회</NavLink>
            </View>
          </View>
        </View>
      }
      renderItem={(product) => (
        <SurfaceLink
          href={`${paths[channel]}/${product.id}`}
          testID={`product-card-${product.id}`}
          accessibilityLabel={`${product.name} 상세보기`}
          style={[
            commerceStyles.listCard,
            channel === "general" && { flex: 1 },
          ]}
        >
          <View
            testID={`product-image-${product.id}`}
            style={commerceStyles.thumbnail}
          >
            <Photo
              uri={product.imageUrl}
              label={product.name ?? "상품"}
              backgroundColor="transparent"
            />
          </View>
          <View
            style={[
              commerceStyles.cardBody,
              channel === "general" && { flex: 1 },
            ]}
          >
            <View style={commerceStyles.badgeRow}>
              <SaleBadge
                available={canOrder(product)}
                label={
                  canOrder(product)
                    ? "판매중"
                    : (product.availableQuantity ?? 0) < 1 ||
                        product.saleStatus === "SOLD_OUT"
                      ? "품절"
                      : product.saleStatus === "CLOSED"
                        ? "판매 종료"
                        : "판매 대기"
                }
              />
              {channel !== "general" ? (
                <Text style={commerceStyles.channelTag}>
                  {channel === "smart" ? "매장 픽업" : "이용권"}
                </Text>
              ) : null}
            </View>
            <Text
              numberOfLines={channel === "general" ? 2 : undefined}
              ellipsizeMode="tail"
              style={[
                commerceStyles.cardName,
                channel === "general" && { minHeight: 40 * fontScale },
              ]}
            >
              {product.name}
            </Text>
            <Text
              style={[
                commerceStyles.cardPrice,
                channel === "general" && { marginTop: "auto" },
              ]}
            >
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
                  color={amberCellar.colors.onSurfaceVariant}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              </View>
            </View>
          </View>
        </SurfaceLink>
      )}
    />
  );
}
const commerceStyles = StyleSheet.create({
  catalogHeader: {
    gap: 14,
    paddingTop: 12,
    paddingBottom: 14,
  },
  catalogHeadline: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: amberCellar.colors.onSurface,
  },
  foreignBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#e0c29133",
  },
  utilityBar: {
    gap: 10,
  },
  utilityActions: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  countText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.outline,
  },
  countNumber: {
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  cartPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  cartPillText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
  },
  listCard: {
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  thumbnail: {
    aspectRatio: 1,
    padding: 8,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  channelTag: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.onSurfaceVariant,
    fontSize: 11,
    lineHeight: 16,
  },
  cardName: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.onSurface,
    fontSize: 14,
    lineHeight: 20,
  },
  cardPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    color: amberCellar.colors.secondary,
    fontSize: 16,
    lineHeight: 22,
    ...tabularNums,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  stockMeta: {
    flex: 1,
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.outline,
    fontSize: 11,
    lineHeight: 16,
    ...tabularNums,
  },
  detailCue: {
    flexDirection: "row",
    gap: 2,
    alignItems: "center",
  },
  detailCueText: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.onSurfaceVariant,
    fontSize: 12,
    lineHeight: 18,
  },
  card: {
    padding: 20,
    gap: 14,
  },
  imageStage: {
    aspectRatio: 1,
    backgroundColor: amberCellar.colors.surfaceContainer,
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  productHeading: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 24,
    lineHeight: 32,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  metaInset: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 14,
    gap: 8,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  metaLabel: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.outline,
  },
  metaValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  order: {
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 16,
    gap: 14,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderColor: "#d98a3c44",
    backgroundColor: amberCellar.colors.surfaceContainer,
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
  },
  noticeText: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
  },
  infoCardText: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  cartItemCard: {
    padding: 16,
    gap: 14,
  },
  cartItemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cartThumbBox: {
    width: 48,
    height: 48,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29133",
    alignItems: "center",
    justifyContent: "center",
  },
  cartPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  cartUnitPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  cartLineTotal: {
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
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.error,
  },
  cartControlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 12,
  },
  summaryCard: {
    padding: 20,
    gap: 14,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  summaryValue: {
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
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 14,
  },
  summaryTotalText: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  emptyCartCard: {
    paddingHorizontal: 24,
    paddingVertical: 40,
    alignItems: "center",
    gap: 16,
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
  checkoutSection: {
    padding: 18,
    gap: 14,
  },
  checkoutSectionHeader: {
    gap: 4,
  },
  checkoutTotalBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
  },
  freeShippingHint: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.tertiary,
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
  const { width, fontScale } = useWindowDimensions();
  const [quantity, setQuantity] = useState(1);
  const [optionId, setOptionId] = useState<number>();
  const [optionSheet, setOptionSheet] = useState(false);
  const task = useTask();
  const client = useQueryClient();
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
    enabled: Number.isSafeInteger(id) && id > 0,
  });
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
    return <TicketAdultGate member={signedIn} saleId={id} />;
  return (
    <Screen>
      <SurfaceLink href={paths[channel]} style={[styles.row, { gap: 8 }]}>
        <ArrowLeft size={18} color={amberCellar.colors.outline} />
        <Label muted>목록으로 돌아가기</Label>
      </SurfaceLink>
      <Message error={query.error ?? task.error} />
      {query.isLoading ? <Loading variant="detail" /> : null}
      {product ? (
        <>
          <View
            style={[
              commerceStyles.imageStage,
              {
                padding: (selected?.imageUrl ?? product.imageUrl) ? 16 : 0,
              },
            ]}
          >
            <Photo
              uri={selected?.imageUrl ?? product.imageUrl}
              label={product.name ?? "상품"}
              backgroundColor="transparent"
            />
          </View>
          <SurfaceCard style={commerceStyles.card}>
            <View style={commerceStyles.productHeading}>
              <EditorialEyebrow>{channelEyebrows[channel]}</EditorialEyebrow>
              <SaleBadge available={(product.availableQuantity ?? 0) > 0} />
            </View>
            <Text
              accessibilityRole="header"
              style={[styles.title, { fontSize: 22, lineHeight: 30 }]}
            >
              {product.name}
            </Text>
            <Text style={commerceStyles.detailPrice}>
              {money(
                (product.salePrice ?? 0) + (selected?.additionalPrice ?? 0),
              )}
            </Text>

            <View style={commerceStyles.metaInset}>
              <View style={commerceStyles.metaRow}>
                <Text style={commerceStyles.metaLabel}>남은 수량</Text>
                <Text style={commerceStyles.metaValue}>
                  {product.availableQuantity ?? 0} /{" "}
                  {product.totalQuantity ?? 0}개 남음
                </Text>
              </View>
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

            <View style={commerceStyles.order}>
              {options ? (
                <>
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
                    title="상품 옵션"
                    onDismiss={() => setOptionSheet(false)}
                  >
                    <Heading>{options.name ?? "옵션 선택"}</Heading>
                    {!options.required ? (
                      <Action
                        secondary={Boolean(optionId)}
                        title="선택 안 함"
                        onPress={() => setOptionId(undefined)}
                      />
                    ) : null}
                    {options.values?.map((option) => (
                      <Action
                        key={option.id}
                        title={`${option.label ?? option.value} (+${money(option.additionalPrice ?? 0)})`}
                        secondary={option.id !== optionId}
                        disabled={(option.availableQuantity ?? 0) < 1}
                        onPress={() => {
                          setOptionId(option.id);
                          setQuantity(1);
                          setOptionSheet(false);
                        }}
                      />
                    ))}
                  </Sheet>
                </>
              ) : null}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <Label muted>구매 수량</Label>
                <Quantity value={quantity} onChange={setQuantity} max={limit} />
              </View>
              <View
                testID="purchase-actions"
                style={{
                  flexDirection:
                    width >= 375 && fontScale <= 1.3 ? "row" : "column",
                  gap: 8,
                  alignItems: "stretch",
                }}
              >
                {channel === "general" ? (
                  <View style={{ flex: 1 }}>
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
                  </View>
                ) : null}
                <View style={{ flex: 1 }}>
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
                </View>
              </View>
            </View>
          </SurfaceCard>

          <SurfaceCard style={commerceStyles.card}>
            <EditorialEyebrow>PRODUCT DETAILS</EditorialEyebrow>
            <Heading>{product.name}</Heading>
            <RichContent html={product.description} />
          </SurfaceCard>

          {channel === "ticket" ? (
            <TicketPolicy />
          ) : (
            <SurfaceCard style={commerceStyles.infoCard}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <Truck size={18} color={amberCellar.colors.secondary} />
              </View>
              <Text style={commerceStyles.infoCardText}>
                제주·도서산간 지역은 추가 배송비가 발생할 수 있습니다. 최종 결제
                금액을 확인해 주세요.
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
            <NavLink href={paths[channel]}>목록으로</NavLink>
          </View>
        </>
      ) : (
        <NavLink href={paths[channel]}>목록으로</NavLink>
      )}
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
  return (
    <Screen refresh={() => void refresh()} refreshing={query.isFetching}>
      <View style={{ gap: 6, marginTop: 4, marginBottom: 8 }}>
        <EditorialEyebrow>SHOPPING BAG</EditorialEyebrow>
        <Text
          style={[
            styles.text,
            {
              color: amberCellar.colors.secondary,
              fontFamily: amberCellar.fonts.medium,
            },
          ]}
        >
          일반상품 장바구니
        </Text>
        <Text
          accessibilityRole="header"
          style={[styles.title, { fontSize: 24, lineHeight: 34 }]}
        >
          주문할 상품을 확인해 주세요.
        </Text>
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
              <View style={commerceStyles.cartItemHeader}>
                <View
                  style={commerceStyles.cartThumbBox}
                  {...decorativeIconAccessibility(Platform.OS)}
                >
                  <ShoppingBag size={20} color={amberCellar.colors.secondary} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <NavLink href={`/general-items/${item.generalProductId}`}>
                    {item.itemName}
                  </NavLink>
                  <View style={commerceStyles.cartPriceRow}>
                    <Text style={commerceStyles.cartUnitPrice}>
                      단가 {money(item.unitPrice)}
                    </Text>
                    <Text style={commerceStyles.cartLineTotal}>
                      {money(item.lineTotalPrice)}
                    </Text>
                  </View>
                </View>
              </View>
              {item.valid === false ? (
                <View style={commerceStyles.cartInvalidBox}>
                  <Text style={commerceStyles.cartInvalidText}>
                    {item.invalidReason ?? "상품을 다시 확인해 주세요."}
                  </Text>
                </View>
              ) : null}
              <View style={commerceStyles.cartControlsRow}>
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
                <Action
                  size="compact"
                  secondary
                  title="장바구니에서 삭제"
                  disabled={task.pending}
                  onPress={() =>
                    void task.run(async () => {
                      await deleteItem(item.cartItemId!);
                      await refresh();
                    })
                  }
                />
              </View>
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
              <Label muted>장바구니에 담긴 상품이 없습니다.</Label>
            </View>
            <TonalPillButton
              title="스토어 둘러보기"
              trailing={
                <ChevronRight size={16} color={amberCellar.colors.secondary} />
              }
              onPress={() => router.push("/general-items")}
            />
          </SurfaceCard>
          <SurfaceCard elevated style={commerceStyles.summaryCard}>
            <View style={{ gap: 4 }}>
              <EditorialEyebrow>ORDER SUMMARY</EditorialEyebrow>
              <Heading>주문 요약</Heading>
            </View>
            <View style={{ gap: 12 }}>
              <View style={commerceStyles.summaryRow}>
                <Label muted>상품 금액</Label>
                <Text style={commerceStyles.summaryValue}>0원</Text>
              </View>
              <View style={commerceStyles.summaryRow}>
                <Label muted>배송비</Label>
                <Text style={commerceStyles.summaryValue}>0원</Text>
              </View>
              <View style={commerceStyles.summaryTotalRow}>
                <Label>총 결제 금액</Label>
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
              <Label muted>상품 금액</Label>
              <Text style={commerceStyles.summaryValue}>
                {money(priced.data.data.itemsTotalPrice)}
              </Text>
            </View>
            <View style={commerceStyles.summaryRow}>
              <Label muted>배송비</Label>
              <Text style={commerceStyles.summaryValue}>
                {money(priced.data.data.shippingFee)}
              </Text>
            </View>
            {priced.data.data.freeShippingRemainingAmount ? (
              <Text style={commerceStyles.freeShippingHint}>
                {money(priced.data.data.freeShippingRemainingAmount)} 추가 구매
                시 무료 배송
              </Text>
            ) : null}
            <View style={commerceStyles.summaryTotalRow}>
              <Label>총 결제 금액</Label>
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
        <NavLink href="/general-items">상품 둘러보기</NavLink>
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
          <View style={commerceStyles.checkoutSectionHeader}>
            <EditorialEyebrow>ORDER SUMMARY</EditorialEyebrow>
            <Heading>주문 상품 요약</Heading>
          </View>
          <View style={commerceStyles.metaInset}>
            <Text
              style={[
                styles.text,
                { fontFamily: amberCellar.fonts.bold, fontSize: 15 },
              ]}
            >
              {product.data.name}
            </Text>
            <View style={commerceStyles.summaryRow}>
              <Text style={commerceStyles.metaLabel}>수량 · 기본 단가</Text>
              <Text style={commerceStyles.metaValue}>
                {totalQuantity}개 · {money(product.data.salePrice)}
              </Text>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <View style={commerceStyles.summaryRow}>
              <Label muted>상품 금액</Label>
              <Text style={commerceStyles.summaryValue}>
                {money(itemsTotal)}
              </Text>
            </View>
            <View style={commerceStyles.summaryRow}>
              <Label muted>배송비</Label>
              <Text style={commerceStyles.summaryValue}>
                {money(shippingFee)}
              </Text>
            </View>
          </View>
          <View style={commerceStyles.checkoutTotalBanner}>
            <Label>결제 예정 금액</Label>
            <Text
              accessibilityRole="header"
              style={commerceStyles.summaryTotalText}
            >
              총 {money(itemsTotal + shippingFee)}
            </Text>
          </View>
        </SurfaceCard>
      ) : null}

      {cart.data ? (
        <SurfaceCard style={commerceStyles.checkoutSection}>
          <View style={commerceStyles.checkoutSectionHeader}>
            <EditorialEyebrow>ORDER SUMMARY</EditorialEyebrow>
            <Heading>주문 상품 요약</Heading>
          </View>
          <View style={{ gap: 10 }}>
            <View style={commerceStyles.summaryRow}>
              <Label muted>상품 금액</Label>
              <Text style={commerceStyles.summaryValue}>
                {money(cart.data.data.itemsTotalPrice)}
              </Text>
            </View>
            <View style={commerceStyles.summaryRow}>
              <Label muted>배송비</Label>
              <Text style={commerceStyles.summaryValue}>
                {money(cart.data.data.shippingFee)}
              </Text>
            </View>
          </View>
          <View style={commerceStyles.checkoutTotalBanner}>
            <Label>결제 예정 금액</Label>
            <Text
              accessibilityRole="header"
              style={commerceStyles.summaryTotalText}
            >
              총 {money(cart.data.data.totalPrice)}
            </Text>
          </View>
        </SurfaceCard>
      ) : null}

      <SurfaceCard style={commerceStyles.checkoutSection}>
        <View style={commerceStyles.checkoutSectionHeader}>
          <EditorialEyebrow>CUSTOMER</EditorialEyebrow>
          <Heading>주문자 정보</Heading>
        </View>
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
          <View style={commerceStyles.checkoutSectionHeader}>
            <EditorialEyebrow>DELIVERY</EditorialEyebrow>
            <Heading>배송 정보</Heading>
          </View>
          {addresses.data?.data.map((item) => (
            <Action
              secondary
              key={item.id}
              title={`저장된 배송지: ${item.address}`}
              onPress={() => {
                setAddress(item.address ?? "");
                setName(item.receiverName ?? customerName);
                setPhone(item.receiverPhone ?? customerPhone);
              }}
            />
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
          <View style={commerceStyles.checkoutSectionHeader}>
            <EditorialEyebrow>PICKUP STORE</EditorialEyebrow>
            <Heading>픽업 매장 선택</Heading>
          </View>
          {locations.data?.map((item) => (
            <Action
              key={item.id}
              secondary={pickup !== item.id}
              title={`${item.businessName} · ${item.pickupAddress}`}
              onPress={() => setPickup(item.id)}
            />
          ))}
          <View style={commerceStyles.notice}>
            <View {...decorativeIconAccessibility(Platform.OS)}>
              <ShieldAlert size={18} color={amberCellar.colors.primary} />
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
          <View style={commerceStyles.checkoutSectionHeader}>
            <EditorialEyebrow>ORDER NOTE</EditorialEyebrow>
            <Heading>요청 사항</Heading>
          </View>
          <Field label="주문·배송 메모" value={memo} onChangeText={setMemo} />
        </SurfaceCard>
      ) : null}

      <SurfaceCard style={commerceStyles.checkoutSection}>
        <View style={commerceStyles.checkoutSectionHeader}>
          <EditorialEyebrow>AGREEMENT</EditorialEyebrow>
          <Heading>약관 동의 및 결제</Heading>
        </View>
        <NavLink href="/terms">판매·제공 기간·환불 정책</NavLink>
        <Toggle
          label="주문 정보와 판매·환불 정책을 확인하고 동의합니다."
          value={agree}
          onChange={setAgree}
        />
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
