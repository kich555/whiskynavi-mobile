import {
  OrderFilters,
  type OrderType,
  type OrderStatusGroup,
  type OrderHistoryMode,
} from "./order-filters";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { EmptyState } from "@/components/native/empty-state";
import { statusLabel } from "@/lib/status-label";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  CircleCheck,
  CircleX,
  Copy,
  CreditCard,
  KeyRound,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Truck,
  Wine,
} from "lucide-react-native";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  Action,
  Badge,
  EditorialEyebrow,
  Field,
  Heading,
  InfiniteList,
  Loading,
  Message,
  NavLink,
  RequireAuth,
  Screen,
  SurfaceCard,
  SurfaceLink,
  confirmAction,
  date,
  go,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import { useSession } from "@/lib/providers";
import { isLargeFontScale, shouldStackActionRow } from "@/lib/responsive";
import { providerFlow, type PaymentChannel } from "@/lib/provider-flow";
import { storage } from "@/lib/storage";
import {
  isOrderCancellationAllowed,
  isReceiptCompletionAllowed,
  ORDER_STATUS_MAP,
} from "@/features/account/constants";
import {
  getApiV2Orders,
  getApiOrdersOrderid,
  getApiV2SmartOrdersOrderId,
  getApiOrdersGuest,
  patchApiOrdersOrderidCancel,
  patchApiOrdersGuestOrdernumberCancel,
  patchApiV2OrdersOrderidReceipt,
  postApiV2OrdersEntitlementsLookup,
  postApiV2OrdersEntitlementsUse,
  postApiOrdersGeneralItemsDeliveryCartTossConfirm,
  postApiOrdersGeneralItemsDeliveryTossConfirm,
  postApiV2TicketProductOrdersTossConfirm,
  postApiV2SmartOrdersTossConfirm,
  type UserOrderResponse,
  type UserGeneralItemDeliveryOrderResponse,
} from "@/apis/generated/api";

type BadgeTone = "primary" | "secondary" | "tertiary" | "error" | "neutral";

interface PickupLocationSummary {
  businessName?: string;
  pickupAddress?: string;
  contact?: string;
}

function orderBadgeTone(status?: string): BadgeTone {
  if (status && /CANCEL|REFUND|FAIL|REJECT/.test(status)) return "error";
  if (status && /COMPLETED/.test(status)) return "tertiary";
  if (status && /SHIPPING|PREPARING|RECEIPT_PENDING/.test(status))
    return "primary";
  if (status && /PENDING|REQUESTED/.test(status)) return "secondary";
  return "neutral";
}

function paymentBadgeTone(status?: string): BadgeTone {
  if (status && /DONE|PAID|COMPLETED/.test(status)) return "tertiary";
  if (status && /CANCEL|ABORT|EXPIRED|FAIL/.test(status)) return "error";
  if (status && /WAITING|READY|IN_PROGRESS/.test(status)) return "secondary";
  return "neutral";
}

function entitlementBadgeTone(status?: string): BadgeTone {
  if (status === "USED") return "tertiary";
  if (status === "AVAILABLE") return "primary";
  if (status === "CANCELED" || status === "EXPIRED" || status === "SUSPENDED")
    return "error";
  return "neutral";
}

function formatCompactDate(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return date(value);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
}

function formatCompactDateTime(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return date(value);
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${formatCompactDate(value)} ${hours}:${minutes}`;
}

function fulfillmentSummary(
  order: UserOrderResponse,
  isTicket: boolean,
): string {
  const method =
    isTicket || order.fulfillmentMethod === "TICKET" || order.ticketProductId
      ? "이용권"
      : order.smartOrder
        ? "스마트오더"
        : order.fulfillmentMethod === "PICKUP"
          ? "매장 픽업"
          : "택배 배송";
  const qty = order.totalQuantity ?? order.requestedQuantity;
  const qtyText =
    qty != null
      ? order.itemsCount && order.itemsCount > 1
        ? `총 ${qty}개`
        : `${qty}개`
      : null;
  return qtyText ? `${method} · ${qtyText}` : method;
}

function orderProgressSteps(order: UserOrderResponse): {
  labels: readonly [string, string, string, string];
  currentIndex: number;
  completedAll: boolean;
} | null {
  const status = order.orderStatus;
  if (!status) return null;
  if (
    order.fulfillmentMethod === "TICKET" ||
    Boolean(order.ticketProductId) ||
    status === "ORDER_CANCELED" ||
    status === "CANCEL_REQUESTED" ||
    status === "CANCEL_REJECTED"
  ) {
    return null;
  }
  const isPickup =
    order.fulfillmentMethod === "PICKUP" || Boolean(order.smartOrder);
  const labels = isPickup
    ? (["결제완료", "상품준비중", "픽업 대기", "픽업 완료"] as const)
    : (["결제완료", "상품준비중", "배송 진행", "배송 완료"] as const);

  if (status === "ORDER_REQUESTED" || status === "PAYMENT_PENDING") {
    return { labels, currentIndex: 0, completedAll: false };
  }
  if (status === "PAYMENT_COMPLETED" || status === "ORDER_PREPARING") {
    return { labels, currentIndex: 1, completedAll: false };
  }
  if (status === "SHIPPING" || status === "RECEIPT_PENDING") {
    return { labels, currentIndex: 2, completedAll: false };
  }
  if (status === "DELIVERY_COMPLETED" || status === "RECEIPT_COMPLETED") {
    return { labels, currentIndex: 3, completedAll: true };
  }
  return null;
}

function canUseWebClipboard(): boolean {
  return (
    Platform.OS === "web" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.clipboard?.writeText)
  );
}

function CopyPillButton({
  value,
  accessibilityLabel,
}: {
  value: string;
  accessibilityLabel: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!canUseWebClipboard()) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
      style={({ pressed }) => [ui.copyPill, pressed && ui.pressed]}
    >
      <Copy
        size={12}
        color={amberCellar.colors.secondary}
        {...decorativeIconAccessibility(Platform.OS)}
      />
      <Text style={ui.copyPillText}>{copied ? "복사됨" : "복사"}</Text>
    </Pressable>
  );
}

function OrderProgressStepper({ order }: { order: UserOrderResponse }) {
  const { fontScale } = useWindowDimensions();
  const progress = orderProgressSteps(order);
  if (!progress) return null;
  if (isLargeFontScale(fontScale)) {
    return (
      <View style={ui.stepperVertical}>
        {progress.labels.map((label, idx) => {
          const isCompleted =
            progress.completedAll || idx < progress.currentIndex;
          const isCurrent =
            !progress.completedAll && idx === progress.currentIndex;
          const showLine = idx < progress.labels.length - 1;
          return (
            <View key={label} style={ui.stepperVerticalStep}>
              <View style={ui.stepperVerticalRail}>
                <View
                  style={[
                    ui.stepperDot,
                    isCompleted && ui.stepperDotCompleted,
                    isCurrent && ui.stepperDotCurrent,
                  ]}
                >
                  {isCompleted ? <View style={ui.stepperInnerDark} /> : null}
                  {isCurrent ? <View style={ui.stepperInnerAmber} /> : null}
                </View>
                {showLine ? (
                  <View
                    style={[
                      ui.stepperVerticalLine,
                      isCompleted && ui.stepperVerticalLineCompleted,
                    ]}
                  />
                ) : null}
              </View>
              <Text
                style={[
                  ui.stepperLabel,
                  ui.stepperLabelVertical,
                  isCompleted && ui.stepperLabelCompleted,
                  isCurrent && ui.stepperLabelCurrent,
                ]}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  }
  const fillPercent = progress.completedAll
    ? "100%"
    : progress.currentIndex === 0
      ? "0%"
      : progress.currentIndex === 1
        ? "33%"
        : "66%";

  return (
    <View style={ui.stepperWrap}>
      <View style={ui.stepperTrack}>
        <View style={[ui.stepperTrackFill, { width: fillPercent }]} />
      </View>
      <View style={ui.stepperRow}>
        {progress.labels.map((label, idx) => {
          const isCompleted =
            progress.completedAll || idx < progress.currentIndex;
          const isCurrent =
            !progress.completedAll && idx === progress.currentIndex;
          return (
            <View key={label} style={ui.stepperStep}>
              <View
                style={[
                  ui.stepperDot,
                  isCompleted && ui.stepperDotCompleted,
                  isCurrent && ui.stepperDotCurrent,
                ]}
              >
                {isCompleted ? <View style={ui.stepperInnerDark} /> : null}
                {isCurrent ? <View style={ui.stepperInnerAmber} /> : null}
              </View>
              <Text
                style={[
                  ui.stepperLabel,
                  isCompleted && ui.stepperLabelCompleted,
                  isCurrent && ui.stepperLabelCurrent,
                ]}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function SectionCard({
  title,
  icon,
  badge,
  children,
}: {
  title: string;
  icon: ReactNode;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <SurfaceCard style={ui.card}>
      <View style={ui.cardHeader}>
        <View style={ui.cardHeaderLeft}>
          <View
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={ui.sectionIconBox}
          >
            {icon}
          </View>
          <Text accessibilityRole="header" style={ui.cardTitle}>
            {title}
          </Text>
        </View>
        {badge}
      </View>
      {children}
    </SurfaceCard>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
  accentColor,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  accentColor?: string;
}) {
  const { fontScale } = useWindowDimensions();
  const stacked = isLargeFontScale(fontScale);
  return (
    <View style={[ui.detailRow, stacked && ui.detailRowStacked]}>
      <Text style={[ui.detailLabel, stacked && ui.detailLabelStacked]}>
        {label}
      </Text>
      <Text
        selectable
        style={[
          ui.detailValue,
          stacked && ui.detailValueStacked,
          mono && ui.monoValue,
          accentColor ? { color: accentColor } : null,
        ]}
      >
        {value ?? "—"}
      </Text>
    </View>
  );
}

function CategoryThumb({
  kind,
  size = 64,
}: {
  kind: "ticket" | "bottle" | "item";
  size?: number;
}) {
  const Icon = kind === "ticket" ? Ticket : kind === "bottle" ? Wine : Package;
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        ui.orderThumb,
        {
          width: size,
          height: size,
        },
      ]}
    >
      <Icon
        size={size >= 60 ? 24 : 20}
        strokeWidth={1.7}
        color={amberCellar.colors.secondary}
        {...decorativeIconAccessibility(Platform.OS)}
      />
    </View>
  );
}

function orderThumbKind(
  order: UserOrderResponse,
  isTicket = false,
): "ticket" | "bottle" | "item" {
  if (isTicket || order.fulfillmentMethod === "TICKET" || order.ticketProductId)
    return "ticket";
  if (order.productType === "BOTTLE") return "bottle";
  return "item";
}

export function OrdersList({ ticketOnly = false }: { ticketOnly?: boolean }) {
  const { signedIn } = useSession();
  const [orderType, setOrderType] = useState<OrderType>(
    ticketOnly ? "ticket" : "bottle",
  );
  const [statusGroup, setStatusGroup] = useState<OrderStatusGroup>();
  const [manual, setManual] = useState<OrderHistoryMode>("all");
  const isTicket = ticketOnly || orderType === "ticket";
  const orderKindLabel = isTicket
    ? "이용권"
    : orderType === "bottle"
      ? "보틀"
      : "일반상품";
  const hasOrderFilter =
    !isTicket && (Boolean(statusGroup) || manual !== "all");
  const query = useInfiniteFeed({
    queryKey: ["orders", orderType, isTicket, statusGroup, manual],
    queryFn: async (page) =>
      (
        await getApiV2Orders({
          page,
          size: 20,
          ticketOnly: isTicket,
          productType: isTicket
            ? undefined
            : orderType === "bottle"
              ? "BOTTLE"
              : "ITEM",
          statusGroup: isTicket ? undefined : statusGroup,
          manualOnly:
            !isTicket && !statusGroup && manual === "only" ? true : undefined,
          excludeManual:
            !isTicket && (Boolean(statusGroup) || manual === "exclude")
              ? true
              : undefined,
        })
      ).data,
    enabled: signedIn,
  });
  const titleText = ticketOnly ? "내 이용권 주문" : "주문 내역";
  const loadedCount = query.feed.items.length;

  return (
    <RequireAuth>
      <InfiniteList
        title={titleText}
        {...query.feed}
        compact
        intro={
          <View style={ui.listIntro}>
            <EditorialEyebrow>
              {ticketOnly ? "TICKET ORDERS" : "ORDER HISTORY"}
            </EditorialEyebrow>
            <View style={ui.listIntroRow}>
              <Text
                accessibilityRole="header"
                style={[styles.title, ui.listIntroTitle]}
              >
                {titleText}
              </Text>
              {loadedCount > 0 ? (
                <Text style={ui.countMono}>{loadedCount}건</Text>
              ) : null}
            </View>
          </View>
        }
        emptyContent={
          <EmptyState
            title={
              hasOrderFilter
                ? "조건에 맞는 주문이 없어요"
                : `${orderKindLabel} 주문 내역이 없어요`
            }
            description={
              hasOrderFilter
                ? "주문 상태나 과거 주문 조건을 바꿔보세요."
                : "주문하신 내역은 이곳에서 확인할 수 있어요."
            }
          />
        }
        header={
          <OrderFilters
            ticketOnly={ticketOnly}
            orderType={orderType}
            statusGroup={statusGroup}
            manual={manual}
            onTypeChange={(value) => {
              setOrderType(value);
              setStatusGroup(undefined);
              setManual("all");
            }}
            onStatusChange={(value) => {
              setStatusGroup(value);
              if (value) setManual("exclude");
            }}
            onManualChange={setManual}
          />
        }
        renderItem={(order) => {
          const href = order.smartOrder
            ? `/smart-orders/${order.id}`
            : `${isTicket ? "/my-page/ticket-orders" : "/my-page/order"}/${order.id}`;
          const orderTitle =
            order.itemName ??
            order.itemsSummary ??
            order.saleTitle ??
            order.orderNumber ??
            "주문 내역";
          const statusText =
            ORDER_STATUS_MAP[order.orderStatus ?? ""]?.label ??
            order.orderStatus ??
            "상태 확인";
          return (
            <SurfaceLink href={href} style={ui.orderCard}>
              <View style={ui.orderCardTop}>
                <View style={ui.orderCardMetaRow}>
                  <Text style={ui.orderDateMono}>
                    {formatCompactDate(order.createdAt)}
                  </Text>
                  <Text style={ui.orderMetaDot}>·</Text>
                  <Text numberOfLines={1} style={ui.orderNumberMono}>
                    {order.orderNumber ?? "—"}
                  </Text>
                </View>
                <Badge
                  label={statusText}
                  tone={orderBadgeTone(order.orderStatus)}
                />
              </View>

              <View style={ui.orderCardBody}>
                <CategoryThumb
                  kind={orderThumbKind(order, isTicket)}
                  size={64}
                />
                <View style={ui.orderCardCopy}>
                  <Text numberOfLines={2} style={ui.orderCardTitle}>
                    {orderTitle}
                  </Text>
                  <Text numberOfLines={1} style={ui.orderSubMeta}>
                    {fulfillmentSummary(order, isTicket)}
                  </Text>
                  <Text style={ui.orderPriceMono}>
                    {money(order.totalPrice)}
                  </Text>
                </View>
              </View>

              <View style={ui.orderCardFooter}>
                <Text style={ui.orderDetailCtaText}>주문 상세 보기</Text>
                <ArrowRight
                  size={14}
                  color={amberCellar.colors.secondary}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              </View>
            </SurfaceLink>
          );
        }}
      />
    </RequireAuth>
  );
}

function Entitlements({
  order,
  guestToken,
}: {
  order: UserOrderResponse;
  guestToken?: string;
}) {
  const task = useTask();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["entitlements", order.id, Boolean(guestToken)],
    queryFn: () =>
      postApiV2OrdersEntitlementsLookup({
        orderId: order.id!,
        guestOrderToken: guestToken,
      }),
    enabled:
      Boolean(order.id) &&
      Boolean(
        order.fulfillmentMethod === "TICKET" ||
        order.ticketProductId ||
        order.items?.some((item) => Boolean(item.ticketProductId)),
      ),
  });
  const labels: Record<string, string> = {
    AVAILABLE: "이용 가능",
    USED: "사용 완료",
    CANCELED: "취소",
    EXPIRED: "만료",
    SUSPENDED: "이용 정지",
    NOT_YET_VALID: "이용 시작 전",
  };
  const items = query.data?.data ?? [];
  if (!query.isLoading && !query.error && !task.error && !items.length)
    return null;

  return (
    <View style={{ gap: 12 }}>
      <Message error={query.error ?? task.error} />
      {query.isLoading ? (
        <Loading variant="rows" count={2} label="이용권 불러오는 중" />
      ) : null}
      {items.length ? (
        <SurfaceCard style={ui.card}>
          <View style={ui.cardHeader}>
            <View style={ui.cardHeaderLeft}>
              <View
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={ui.sectionIconBox}
              >
                <Ticket
                  size={17}
                  color={amberCellar.colors.secondary}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              </View>
              <Heading>이용권</Heading>
            </View>
            <Text style={ui.countMono}>{items.length}매</Text>
          </View>
          <View style={{ gap: 12 }}>
            {items.map((item) => {
              const statusText = labels[item.status ?? ""] ?? item.status ?? "";
              return (
                <View key={item.id} style={ui.entitlementCard}>
                  <View style={ui.entitlementHeader}>
                    <Text selectable style={ui.entitlementTitle}>
                      {item.itemName} · {statusText}
                    </Text>
                    <Badge
                      label={statusText || "상태 확인"}
                      tone={entitlementBadgeTone(item.status)}
                    />
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text style={ui.entitlementDateMono}>
                      {date(item.validFrom)} ~ {date(item.validUntil)}
                    </Text>
                    {item.usedAt ? (
                      <Text style={ui.entitlementDateMono}>
                        사용일 {date(item.usedAt)}
                      </Text>
                    ) : null}
                  </View>
                  {item.status === "AVAILABLE" &&
                  order.orderStatus !== "CANCEL_REQUESTED" ? (
                    <Action
                      size="compact"
                      title="이용권 사용 완료"
                      disabled={task.pending}
                      onPress={() =>
                        confirmAction(
                          "이용권 사용 완료",
                          "실제 서비스를 이용했나요? 사용 완료 후에는 되돌릴 수 없으며 전체 주문 취소가 제한됩니다.",
                          () =>
                            void task.run(async () => {
                              await postApiV2OrdersEntitlementsUse({
                                orderId: order.id!,
                                entitlementId: item.id!,
                                guestOrderToken: guestToken,
                              });
                              await client.invalidateQueries({
                                queryKey: ["entitlements", order.id],
                              });
                            }),
                        )
                      }
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        </SurfaceCard>
      ) : null}
    </View>
  );
}

export function OrderSummary({
  order,
  guestToken,
  pickupLocation,
  refresh,
}: {
  order: UserOrderResponse;
  guestToken?: string;
  pickupLocation?: PickupLocationSummary;
  refresh: () => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const [reason, setReason] = useState("");
  const task = useTask();
  const statusText =
    ORDER_STATUS_MAP[order.orderStatus ?? ""]?.label ??
    order.orderStatus ??
    "상태 확인";
  const hasCancel =
    !order.afterSaleManaged &&
    isOrderCancellationAllowed(
      order.orderStatus,
      order.saleTiming,
      order.smartOrder,
    );
  const hasReceipt =
    !guestToken &&
    isReceiptCompletionAllowed(order.orderStatus, order.fulfillmentMethod);
  const stackBottomActions =
    (hasCancel || hasReceipt) &&
    shouldStackActionRow({
      width,
      fontScale,
      maxLabelChars: 6.6,
      gap: 10,
      containerPadding: 32,
      hasIcon: true,
      compact: true,
    });
  const cancelDisabled = task.pending || !reason.trim();
  const totalQty = order.totalQuantity ?? order.requestedQuantity;
  const fallbackHeadline =
    order.itemName ?? order.itemsSummary ?? order.saleTitle ?? "주문 상품";

  const handleReceipt = () =>
    confirmAction(
      "수령 완료 확인",
      "실제로 상품을 수령했나요? 처리 후에는 이전 상태로 되돌릴 수 없습니다.",
      () =>
        void task.run(async () => {
          await patchApiV2OrdersOrderidReceipt(order.id!);
          refresh();
        }),
    );

  const handleCancel = () =>
    confirmAction(
      "주문 취소 요청",
      "결제 완료 건은 관리자 승인 후 취소됩니다. 취소를 요청하시겠습니까?",
      () =>
        void task.run(async () => {
          if (guestToken)
            await patchApiOrdersGuestOrdernumberCancel(order.orderNumber!, {
              guestOrderToken: guestToken,
              reason,
            });
          else
            await patchApiOrdersOrderidCancel(order.id!, {
              reason,
            });
          refresh();
        }),
    );

  return (
    <View style={{ gap: 14 }}>
      {/* 1. Order Summary Header Card */}
      <SurfaceCard style={ui.card}>
        <View style={ui.cardHeader}>
          <View style={ui.cardHeaderLeft}>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={ui.sectionIconBox}
            >
              <Package
                size={17}
                color={amberCellar.colors.secondary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <Text accessibilityRole="header" style={ui.cardTitle}>
              주문 정보
            </Text>
          </View>
          <Text style={ui.orderMetaMono}>
            {formatCompactDateTime(order.createdAt)}
          </Text>
        </View>

        <View style={ui.statusSummaryRow}>
          <Badge label={statusText} tone={orderBadgeTone(order.orderStatus)} />
          <Text selectable style={ui.detailHeadline}>
            {fallbackHeadline}
          </Text>
        </View>

        <View style={ui.orderNumberBar}>
          <Text selectable style={ui.orderNumberBarText}>
            주문번호 {order.orderNumber ?? "—"}
          </Text>
          {order.orderNumber ? (
            <CopyPillButton
              value={order.orderNumber}
              accessibilityLabel="주문번호 복사"
            />
          ) : null}
        </View>

        <OrderProgressStepper order={order} />
      </SurfaceCard>

      {/* 2. Ordered Items Card */}
      <SurfaceCard style={ui.card}>
        <View style={ui.cardHeader}>
          <View style={ui.cardHeaderLeft}>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={ui.sectionIconBox}
            >
              <ShoppingBag
                size={17}
                color={amberCellar.colors.secondary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <Text accessibilityRole="header" style={ui.cardTitle}>
              주문 상품
            </Text>
          </View>
          <Text style={ui.countMono}>총 {totalQty ?? "—"}개</Text>
        </View>

        {order.items?.length ? (
          <View style={{ gap: 12 }}>
            {order.items.map((item, idx) => {
              const itemKind = item.ticketProductId
                ? "ticket"
                : item.productType === "BOTTLE"
                  ? "bottle"
                  : "item";
              return (
                <View
                  key={item.orderItemId ?? idx}
                  style={[ui.lineItemCardRow, idx > 0 && ui.lineItemBorder]}
                >
                  <CategoryThumb kind={itemKind} size={56} />
                  <View style={ui.lineItemCopy}>
                    <Text selectable style={ui.lineItemTitle}>
                      {item.itemName}
                    </Text>
                    <Text style={ui.lineItemUnitMono}>
                      단가 {money(item.unitPrice)} · {item.quantity}개
                    </Text>
                    <Text style={ui.lineItemPriceMono}>
                      {money(item.lineTotalPrice)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={ui.lineItemCardRow}>
            <CategoryThumb kind={orderThumbKind(order)} size={56} />
            <View style={ui.lineItemCopy}>
              <Text selectable style={ui.lineItemTitle}>
                {fallbackHeadline}
              </Text>
              <Text style={ui.lineItemUnitMono}>
                {fulfillmentSummary(order, false)}
              </Text>
              <Text style={ui.lineItemPriceMono}>
                {money(order.itemsTotalPrice ?? order.totalPrice)}
              </Text>
            </View>
          </View>
        )}
      </SurfaceCard>

      {/* 3. Pickup / Delivery / Ticket Info Cards */}
      {pickupLocation ? (
        <SectionCard
          title="픽업 매장"
          icon={
            <MapPin
              size={17}
              color={amberCellar.colors.primary}
              {...decorativeIconAccessibility(Platform.OS)}
            />
          }
        >
          <View style={{ gap: 10 }}>
            <Text selectable style={ui.detailHeadline}>
              {pickupLocation.businessName}
            </Text>
            {pickupLocation.pickupAddress ? (
              <DetailRow
                label="매장 주소"
                value={pickupLocation.pickupAddress}
              />
            ) : null}
            {pickupLocation.contact ? (
              <DetailRow label="연락처" value={pickupLocation.contact} mono />
            ) : null}
          </View>
        </SectionCard>
      ) : null}

      {order.delivery ? (
        <SectionCard
          title="배송·수령 정보"
          icon={
            <Truck
              size={17}
              color={amberCellar.colors.secondary}
              {...decorativeIconAccessibility(Platform.OS)}
            />
          }
        >
          <View style={{ gap: 10 }}>
            <DetailRow label="받는 분" value={order.delivery.receiverName} />
            <DetailRow
              label="연락처"
              value={order.delivery.receiverPhone}
              mono
            />
            <DetailRow label="주소" value={order.delivery.address} />
            {order.delivery.deliveryMemo ? (
              <DetailRow
                label="배송 메모"
                value={order.delivery.deliveryMemo}
              />
            ) : null}
            {order.delivery.trackingNumber ||
            order.delivery.shippedAt ||
            order.delivery.deliveredAt ? (
              <View style={ui.hairline} />
            ) : null}
            {order.delivery.trackingNumber ? (
              <DetailRow
                label={order.delivery.carrierName ?? "운송장"}
                value={order.delivery.trackingNumber}
                mono
                accentColor={amberCellar.colors.secondary}
              />
            ) : null}
            {order.delivery.shippedAt ? (
              <DetailRow
                label="발송일"
                value={date(order.delivery.shippedAt)}
                mono
              />
            ) : null}
            {order.delivery.deliveredAt ? (
              <DetailRow
                label="배송 완료"
                value={date(order.delivery.deliveredAt)}
                mono
              />
            ) : null}
          </View>
        </SectionCard>
      ) : null}

      {/* Ticket Entitlements */}
      <Entitlements order={order} guestToken={guestToken} />

      {/* 4. Payment & Refund Breakdown Card */}
      <SectionCard
        title="결제 정보"
        icon={
          <CreditCard
            size={17}
            color={amberCellar.colors.secondary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
        }
        badge={
          order.payment?.paymentStatus ? (
            <Badge
              label={statusLabel(order.payment.paymentStatus)}
              tone={paymentBadgeTone(order.payment.paymentStatus)}
            />
          ) : null
        }
      >
        <View style={{ gap: 10 }}>
          {order.payment ? (
            <>
              <DetailRow
                label="결제 수단"
                value={statusLabel(order.payment.paymentMethod)}
              />
              <DetailRow
                label="결제 상태"
                value={statusLabel(order.payment.paymentStatus)}
              />
            </>
          ) : null}
          <DetailRow
            label="상품 금액"
            value={money(order.itemsTotalPrice)}
            mono
          />
          <DetailRow label="배송비" value={money(order.shippingFee)} mono />
          {order.payment ? (
            <DetailRow
              label="누적 환불액"
              value={money(order.payment.refundedAmount)}
              mono
              accentColor={
                order.payment.refundedAmount && order.payment.refundedAmount > 0
                  ? amberCellar.colors.error
                  : undefined
              }
            />
          ) : null}
        </View>

        <View style={ui.hairline} />

        <View style={ui.totalRow}>
          <Text style={ui.totalLabel}>총 결제 금액</Text>
          <Text style={ui.totalAmountHighlight}>
            {money(order.payment?.paidAmount ?? order.totalPrice)}
          </Text>
        </View>

        {order.payment?.bankAccountNumber ? (
          <View style={ui.insetPanel}>
            <Text style={ui.insetTitle}>입금 안내</Text>
            <DetailRow
              label={order.payment.bankName ?? "입금 계좌"}
              value={order.payment.bankAccountNumber}
              mono
            />
            <DetailRow
              label="예금주"
              value={order.payment.bankAccountHolderName}
            />
            <DetailRow
              label="입금 기한"
              value={date(order.payment.depositDeadlineAt)}
              mono
            />
            {order.payment.bankTransferGuideMessage ? (
              <Text style={ui.insetCaption}>
                {order.payment.bankTransferGuideMessage}
              </Text>
            ) : null}
            {order.payment.depositOverdue ? (
              <Text style={ui.overdueNotice}>
                입금 기한이 지났습니다. 주문 상태를 확인해 주세요.
              </Text>
            ) : null}
          </View>
        ) : null}
      </SectionCard>

      {/* After-sale Notice */}
      {order.afterSaleManaged ? (
        <View style={ui.noticeBanner}>
          <Text style={ui.noticeBannerText}>
            반품·환불 상담이 진행 중인 주문입니다. 문의를 통해 처리 상황을
            확인해 주세요.
          </Text>
        </View>
      ) : null}

      {/* Cancel Reason Input (when cancelable) */}
      {hasCancel ? (
        <SurfaceCard style={ui.card}>
          <Field
            label="취소 요청 사유"
            placeholder="취소 사유를 입력해 주세요"
            multiline
            value={reason}
            onChangeText={setReason}
            maxLength={500}
          />
        </SurfaceCard>
      ) : null}

      <Message error={task.error} />

      {/* 5. Bottom Action Bar (side-by-side buttons) */}
      {hasReceipt && hasCancel ? (
        <Action
          size="compact"
          leading={
            <CircleCheck
              size={18}
              color={amberCellar.colors.onPrimaryContainer}
            />
          }
          title="수령 완료"
          disabled={task.pending}
          onPress={handleReceipt}
        />
      ) : null}

      <View
        style={[
          ui.bottomActionRow,
          stackBottomActions && ui.bottomActionRowStacked,
        ]}
      >
        {hasCancel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="주문 취소 요청"
            accessibilityState={{ disabled: cancelDisabled }}
            disabled={cancelDisabled}
            onPress={handleCancel}
            style={({ pressed }) => [
              ui.cancelActionBtn,
              !stackBottomActions && ui.bottomActionFlex,
              cancelDisabled && ui.actionDisabled,
              pressed && !cancelDisabled && ui.pressed,
            ]}
          >
            <CircleX
              size={16}
              color={amberCellar.colors.error}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={ui.cancelActionText}>주문 취소 요청</Text>
          </Pressable>
        ) : hasReceipt ? (
          <Action
            size="compact"
            singleLine={!stackBottomActions}
            leading={
              <CircleCheck
                size={17}
                color={amberCellar.colors.onPrimaryContainer}
              />
            }
            title="수령 완료"
            disabled={task.pending}
            onPress={handleReceipt}
            style={stackBottomActions ? undefined : ui.bottomActionFlex}
          />
        ) : null}

        <SurfaceLink
          href="/my-page/inquiries/new"
          accessibilityLabel="주문 관련 문의"
          style={[
            ui.inquiryActionBtn,
            !stackBottomActions && ui.bottomActionFlex,
          ]}
        >
          <MessageCircle
            size={16}
            color={amberCellar.colors.onSurface}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <Text style={ui.inquiryActionText}>주문 관련 문의</Text>
        </SurfaceLink>
      </View>
    </View>
  );
}

export function OrderDetailScreen({ smart = false }: { smart?: boolean }) {
  return (
    <RequireAuth>
      <OrderDetail smart={smart} />
    </RequireAuth>
  );
}

function OrderDetail({ smart }: { smart: boolean }) {
  const { id: idParam, orderId } = useLocalSearchParams<{
    id?: string;
    orderId?: string;
  }>();
  const id = Number(idParam ?? orderId);
  const valid = Number.isSafeInteger(id) && id > 0;
  const query = useQuery({
    queryKey: ["order", smart, id],
    queryFn: async () =>
      smart
        ? (await getApiV2SmartOrdersOrderId(id)).data
        : { order: (await getApiOrdersOrderid(id)).data },
    enabled: valid,
  });
  const data = query.data;
  const pickupLocation =
    data && "pickupLocation" in data ? data.pickupLocation : undefined;

  return (
    <Screen refresh={() => void query.refetch()} refreshing={query.isFetching}>
      <View style={ui.pageHeader}>
        <EditorialEyebrow>
          {smart ? "SMART ORDER DETAIL" : "ORDER DETAIL"}
        </EditorialEyebrow>
        <Text accessibilityRole="header" style={styles.title}>
          주문 상세
        </Text>
      </View>

      <Message
        error={!valid ? "주문 번호가 올바르지 않습니다." : query.error}
      />
      {query.isLoading ? <Loading variant="article" /> : null}

      {data?.order ? (
        <OrderSummary
          order={data.order}
          pickupLocation={pickupLocation}
          refresh={() => void query.refetch()}
        />
      ) : null}

      <SurfaceLink
        href="/my-page/orders"
        dismissTo
        accessibilityLabel="내 주문 목록"
        style={ui.bottomListLink}
      >
        <Text style={ui.bottomListLinkText}>내 주문 목록</Text>
        <ChevronRight
          size={16}
          color={amberCellar.colors.onSurfaceVariant}
          {...decorativeIconAccessibility(Platform.OS)}
        />
      </SurfaceLink>
    </Screen>
  );
}

export function GuestOrderScreen() {
  const params = useLocalSearchParams<{
    orderNumber?: string;
    guestOrderToken?: string;
  }>();
  const [number, setNumber] = useState(params.orderNumber ?? "");
  const [token, setToken] = useState(params.guestOrderToken ?? "");
  const [lookup, setLookup] = useState(
    params.orderNumber && params.guestOrderToken
      ? {
          orderNumber: params.orderNumber,
          guestOrderToken: params.guestOrderToken,
        }
      : null,
  );
  const query = useQuery({
    queryKey: ["guest-order", lookup?.orderNumber, lookup?.guestOrderToken],
    queryFn: () => getApiOrdersGuest(lookup!),
    enabled: Boolean(lookup),
  });

  return (
    <Screen>
      {/* Editorial Intro */}
      <View style={ui.pageHeader}>
        <EditorialEyebrow>GUEST ORDER LOOKUP</EditorialEyebrow>
        <Text accessibilityRole="header" style={styles.title}>
          비회원 주문 조회
        </Text>
        <Text style={ui.pageDescription}>
          주문 완료 시 안내받은 주문번호와 비회원 주문 조회 코드를 입력하시면
          배송 및 결제 상태를 바로 확인할 수 있습니다.
        </Text>
      </View>

      {/* Lookup Form Card */}
      <SurfaceCard style={ui.guestFormCard}>
        <Field
          label="주문번호"
          placeholder="예: WN-20261219-08421"
          value={number}
          onChangeText={setNumber}
          style={ui.monoInput}
        />
        <Field
          label="비회원 주문 조회 코드"
          placeholder="비회원 주문 조회 코드를 입력해 주세요"
          value={token}
          onChangeText={setToken}
          style={ui.monoInput}
        />
        <Message error={query.error} />
        <Action
          title="주문 조회"
          disabled={!number.trim() || !token.trim() || query.isFetching}
          onPress={() =>
            setLookup({
              orderNumber: number.trim(),
              guestOrderToken: token.trim(),
            })
          }
        />
      </SurfaceCard>

      {query.isLoading ? <Loading variant="article" /> : null}

      {query.data && lookup ? (
        <OrderSummary
          order={query.data.data}
          guestToken={lookup.guestOrderToken}
          refresh={() => void query.refetch()}
        />
      ) : null}

      {/* Sleek Divider */}
      <View style={ui.orDivider}>
        <View style={ui.orDividerLine} />
        <Text style={ui.orDividerText}>또는</Text>
        <View style={ui.orDividerLine} />
      </View>

      {/* Member Sign-in Convenience Card */}
      <SurfaceCard elevated style={ui.memberCard}>
        <View style={{ gap: 6 }}>
          <Text style={ui.helperTitle}>위스키내비 회원이신가요?</Text>
          <Text style={ui.helperDescription}>
            로그인하시면 일반상품·이용권·스마트오더 및 사전예약 내역을 한눈에
            확인하실 수 있습니다.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="로그인하고 내 주문 보기"
          onPress={() => go("/sign-in?callbackUrl=%2Fmy-page%2Forders")}
          style={({ pressed }) => [ui.memberOutlineBtn, pressed && ui.pressed]}
        >
          <Text style={ui.memberOutlineBtnText}>로그인하고 내 주문 보기</Text>
        </Pressable>
      </SurfaceCard>

      {/* Bottom Help Tips Card */}
      <View style={ui.helpTipsCard}>
        <Text style={ui.helpTipText}>
          · 조회 코드는 주문 완료 화면 및 발송된 알림톡/이메일에서 확인할 수
          있습니다.
        </Text>
        <Text style={ui.helpTipText}>
          · 비회원 주문번호를 분실하신 경우 1:1 문의 또는 고객센터로 문의해
          주세요.
        </Text>
      </View>
    </Screen>
  );
}

const flights = new Map<
  string,
  Promise<UserGeneralItemDeliveryOrderResponse>
>();

export function PaymentResultScreen({
  success,
  channel,
}: {
  success: boolean;
  channel: PaymentChannel;
}) {
  const params = useLocalSearchParams<{
    orderId?: string;
    amount?: string;
    paymentKey?: string;
    message?: string;
    code?: string;
  }>();
  const { fontScale } = useWindowDimensions();
  const stackDetailRows = isLargeFontScale(fontScale);
  const [result, setResult] = useState<UserGeneralItemDeliveryOrderResponse>();
  const task = useTask();
  const client = useQueryClient();

  const retryHref =
    channel === "smart"
      ? "/smart-order"
      : channel === "ticket"
        ? "/ticket-products"
        : "/general-items/cart";

  const orderDetailHref = result?.order?.id
    ? result.order.smartOrder
      ? `/smart-orders/${result.order.id}`
      : channel === "ticket"
        ? `/my-page/ticket-orders/${result.order.id}`
        : `/my-page/order/${result.order.id}`
    : "/my-page/orders";

  const parsedAmount =
    params.amount != null && params.amount !== ""
      ? Number(params.amount)
      : undefined;
  const hasValidAmount = parsedAmount != null && Number.isFinite(parsedAmount);
  const formattedParamAmount = hasValidAmount ? money(parsedAmount) : "—";

  const confirm = () =>
    void task.run(async () => {
      const flow = providerFlow.get();
      if (
        !flow ||
        flow.kind !== "payment" ||
        flow.ticket.pgOrderId !== params.orderId ||
        flow.ticket.amount !== Number(params.amount) ||
        !params.paymentKey ||
        (flow.channel !== channel &&
          !(flow.channel === "direct" && channel === "cart"))
      )
        throw new Error(
          "진행 중인 결제 요청과 결과가 일치하지 않습니다. 주문 내역을 확인해 주세요.",
        );
      const body = {
        pgOrderId: params.orderId!,
        paymentKey: params.paymentKey,
        amount: Number(params.amount),
      };
      let flight = flights.get(body.pgOrderId);
      if (!flight) {
        const options = {
          headers: { "Idempotency-Key": `confirm-${body.pgOrderId}` },
        };
        flight = (
          channel === "smart"
            ? postApiV2SmartOrdersTossConfirm(body, options)
            : channel === "ticket"
              ? postApiV2TicketProductOrdersTossConfirm(body, options)
              : flow.channel === "direct"
                ? postApiOrdersGeneralItemsDeliveryTossConfirm(body, options)
                : postApiOrdersGeneralItemsDeliveryCartTossConfirm(
                    body,
                    options,
                  )
        ).then((response) => response.data);
        flights.set(body.pgOrderId, flight);
        void flight.catch(() => flights.delete(body.pgOrderId));
      }
      const data = await flight;
      setResult(data);
      if (flow.channel === "cart") await storage.remove("wn.cart");
      providerFlow.set(null);
      await client.invalidateQueries();
    });

  const confirmedItemSummary =
    result?.order?.itemName ??
    result?.order?.itemsSummary ??
    result?.order?.saleTitle;
  const confirmedPaymentStatus =
    result?.paymentStatus ?? result?.order?.payment?.paymentStatus;

  return (
    <Screen contentStyle={ui.resultContent}>
      {result ? (
        <>
          <View style={ui.resultHero}>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={ui.successRing}
            >
              <CircleCheck
                size={34}
                strokeWidth={2}
                color={amberCellar.colors.tertiary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <EditorialEyebrow color={amberCellar.colors.tertiary}>
              PAYMENT COMPLETE
            </EditorialEyebrow>
            <Text accessibilityRole="header" style={ui.resultTitle}>
              주문이 정상적으로 완료되었습니다
            </Text>
            <Text style={ui.resultSubtitle}>
              주문 내역과 배송 진행 상황은 마이페이지에서 확인할 수 있습니다.
            </Text>
          </View>

          {/* Receipt Summary Card */}
          <SurfaceCard style={ui.receiptCard}>
            <View style={{ gap: 12 }}>
              <DetailRow
                label="주문번호"
                value={result.order?.orderNumber ?? "—"}
                mono
              />
              {confirmedItemSummary ? (
                <DetailRow label="주문 상품" value={confirmedItemSummary} />
              ) : null}
              <DetailRow
                label="결제 수단"
                value={statusLabel(
                  result.paymentMethod ?? result.order?.payment?.paymentMethod,
                )}
              />
              <View
                style={[
                  ui.detailRow,
                  stackDetailRows && ui.detailRowBadgeStacked,
                ]}
              >
                <Text
                  style={[
                    ui.detailLabel,
                    stackDetailRows && ui.detailLabelStacked,
                  ]}
                >
                  결제 상태
                </Text>
                <Badge
                  label={
                    confirmedPaymentStatus
                      ? statusLabel(confirmedPaymentStatus)
                      : "결제 완료"
                  }
                  tone="tertiary"
                />
              </View>
              {result.paidAt ? (
                <DetailRow
                  label="결제 일시"
                  value={formatCompactDateTime(result.paidAt)}
                  mono
                />
              ) : null}
            </View>

            <View style={ui.hairline} />

            <View style={ui.totalRow}>
              <Text style={ui.totalLabel}>결제 금액</Text>
              <Text style={ui.resultTotalAmount}>
                {money(result.paidAmount ?? result.order?.totalPrice)}
              </Text>
            </View>
          </SurfaceCard>

          {/* Guest Order Code Callout Card */}
          {result.guestOrderToken ? (
            <SurfaceCard style={ui.guestTokenCard}>
              <View style={ui.guestTokenHeader}>
                <View style={ui.guestTokenTitleWrap}>
                  <View style={ui.cardHeaderLeft}>
                    <KeyRound
                      size={16}
                      color={amberCellar.colors.secondary}
                      {...decorativeIconAccessibility(Platform.OS)}
                    />
                    <Text accessibilityRole="header" style={ui.guestTokenTitle}>
                      비회원 주문 조회 코드
                    </Text>
                  </View>
                  <Text style={ui.guestTokenCaption}>
                    비회원 주문 조회 시 필요하니 안전한 곳에 보관해 주세요.
                  </Text>
                </View>
              </View>
              <View style={ui.guestTokenPillRow}>
                <Text selectable style={ui.guestTokenMono}>
                  {result.guestOrderToken}
                </Text>
                <CopyPillButton
                  value={result.guestOrderToken}
                  accessibilityLabel="주문 조회 코드 복사"
                />
              </View>
            </SurfaceCard>
          ) : null}

          <View style={ui.resultActions}>
            {result.guestOrderToken ? (
              <Action
                title="비회원 주문 확인"
                onPress={() =>
                  router.replace({
                    pathname: "/orders/guest",
                    params: {
                      orderNumber: result.order?.orderNumber,
                      guestOrderToken: result.guestOrderToken,
                    },
                  })
                }
              />
            ) : (
              <Action
                title="주문 상세 보기"
                onPress={() => go(orderDetailHref)}
              />
            )}
            <Action
              secondary
              title="스토어로 돌아가기"
              onPress={() => go("/shop")}
            />
          </View>
        </>
      ) : success ? (
        <>
          <View style={ui.resultHero}>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={ui.successRing}
            >
              <CircleCheck
                size={34}
                strokeWidth={2}
                color={amberCellar.colors.tertiary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <EditorialEyebrow color={amberCellar.colors.tertiary}>
              PAYMENT COMPLETE
            </EditorialEyebrow>
            <Text accessibilityRole="header" style={ui.resultTitle}>
              결제 결과 확인
            </Text>
            <Text style={ui.resultSubtitle}>
              카드 인증이 완료되었습니다. 아래 버튼을 눌러 서버에서 최종 결제
              승인을 완료해 주세요.
            </Text>
          </View>

          <SurfaceCard style={ui.receiptCard}>
            <View style={{ gap: 12 }}>
              <DetailRow label="주문번호" value={params.orderId ?? "—"} mono />
              <DetailRow
                label="결제 수단"
                value={params.paymentKey ? "토스페이먼츠" : "—"}
              />
              <View
                style={[
                  ui.detailRow,
                  stackDetailRows && ui.detailRowBadgeStacked,
                ]}
              >
                <Text
                  style={[
                    ui.detailLabel,
                    stackDetailRows && ui.detailLabelStacked,
                  ]}
                >
                  결제 상태
                </Text>
                <Badge label="승인 대기" tone="secondary" />
              </View>
            </View>

            <View style={ui.hairline} />

            <View style={ui.totalRow}>
              <Text style={ui.totalLabel}>결제 금액</Text>
              <Text style={ui.resultTotalAmount}>{formattedParamAmount}</Text>
            </View>
          </SurfaceCard>

          <Message error={task.error} />

          <View style={ui.resultActions}>
            <Action
              title={task.pending ? "승인 확인 중…" : "결제 승인 확인"}
              disabled={task.pending}
              onPress={confirm}
            />
            <Action
              secondary
              title="스토어로 돌아가기"
              onPress={() => go("/shop")}
            />
          </View>
        </>
      ) : (
        <>
          <View style={ui.resultHero}>
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={ui.failRing}
            >
              <AlertCircle
                size={34}
                strokeWidth={2}
                color={amberCellar.colors.error}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <EditorialEyebrow color={amberCellar.colors.error}>
              PAYMENT FAILED
            </EditorialEyebrow>
            <Text accessibilityRole="header" style={ui.resultTitle}>
              결제를 완료하지 못했습니다
            </Text>
            <Text style={ui.resultSubtitle}>
              결제 승인 과정에서 문제가 발생해 주문이 완료되지 않았습니다. 아래
              사유를 확인한 뒤 다시 시도해 주세요.
            </Text>
          </View>

          {/* Error Details Card */}
          <SurfaceCard style={[ui.receiptCard, ui.failDetailCard]}>
            <Badge label="오류 안내" tone="error" />
            <View style={{ gap: 12 }}>
              <DetailRow label="오류 코드" value={params.code ?? "—"} mono />
              <View style={ui.hairline} />
              <DetailRow
                label="오류 사유"
                value={
                  params.message ?? "결제가 취소되었거나 인증에 실패했습니다."
                }
              />
              {params.orderId ? (
                <>
                  <View style={ui.hairline} />
                  <DetailRow label="주문 번호" value={params.orderId} mono />
                </>
              ) : null}
              {hasValidAmount ? (
                <>
                  <View style={ui.hairline} />
                  <DetailRow
                    label="결제 시도 금액"
                    value={formattedParamAmount}
                    mono
                  />
                </>
              ) : null}
            </View>
          </SurfaceCard>

          {/* Reassurance Helper Note */}
          <SurfaceCard elevated style={ui.reassuranceCard}>
            <ShieldCheck
              size={18}
              color={amberCellar.colors.onSurfaceVariant}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={ui.reassuranceText}>
              실제 결제는 승인되지 않았으므로 카드나 계좌에서 금액이 청구되지
              않습니다. 문제가 계속되면 1:1 문의로 문의해 주세요.
            </Text>
          </SurfaceCard>

          <View style={ui.resultActions}>
            <Action title="다시 결제 시도" onPress={() => go(retryHref)} />
            <Action
              secondary
              title="스토어로 돌아가기"
              onPress={() => go("/shop")}
            />
          </View>
        </>
      )}

      <View style={ui.footerLinksRow}>
        {!result && !success ? (
          <NavLink href="/my-page/inquiries/new">1:1 문의하기</NavLink>
        ) : !result && success ? (
          <NavLink href="/my-page/orders">주문 내역 보기</NavLink>
        ) : null}
        <NavLink href="/">홈으로</NavLink>
      </View>
    </Screen>
  );
}

const ui = StyleSheet.create({
  listIntro: {
    paddingTop: 12,
    gap: 4,
  },
  listIntroRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  listIntroTitle: {
    flex: 1,
    minWidth: 0,
  },
  pageHeader: {
    gap: 6,
  },
  pageDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  card: {
    padding: 16,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    rowGap: 4,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    minWidth: 0,
  },
  sectionIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  countMono: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  hairline: {
    height: 1,
    backgroundColor: "#53443840",
  },
  statusSummaryRow: {
    gap: 8,
  },
  detailHeadline: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 23,
    color: amberCellar.colors.onSurface,
  },
  orderMetaMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  orderNumberBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  orderNumberBarText: {
    flex: 1,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  copyPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.surfaceHigh,
  },
  copyPillText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: amberCellar.colors.secondary,
  },
  stepperWrap: {
    paddingTop: 6,
    paddingBottom: 2,
    position: "relative",
  },
  stepperVertical: {
    paddingTop: 4,
    gap: 0,
  },
  stepperVerticalStep: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  stepperVerticalRail: {
    alignItems: "center",
    width: 16,
    paddingTop: 2,
  },
  stepperVerticalLine: {
    width: 2,
    height: 16,
    marginVertical: 2,
    borderRadius: 1,
    backgroundColor: amberCellar.colors.surfaceHigh,
  },
  stepperVerticalLineCompleted: {
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  stepperTrack: {
    position: "absolute",
    left: 24,
    right: 24,
    top: 13,
    height: 2,
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderRadius: 1,
    overflow: "hidden",
  },
  stepperTrackFill: {
    height: "100%",
    backgroundColor: amberCellar.colors.primaryContainer,
    borderRadius: 1,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  stepperStep: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    gap: 6,
  },
  stepperDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderWidth: 1,
    borderColor: "#53443880",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperDotCompleted: {
    backgroundColor: amberCellar.colors.primaryContainer,
    borderColor: amberCellar.colors.primaryContainer,
  },
  stepperDotCurrent: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 2,
    borderColor: amberCellar.colors.primaryContainer,
  },
  stepperInnerDark: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: amberCellar.colors.onPrimaryContainer,
  },
  stepperInnerAmber: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  stepperLabel: {
    paddingHorizontal: 2,
    fontFamily: amberCellar.fonts.body,
    fontSize: 11,
    lineHeight: 15,
    color: amberCellar.colors.outline,
    textAlign: "center",
  },
  stepperLabelVertical: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingBottom: 6,
    textAlign: "left",
  },
  stepperLabelCompleted: {
    fontFamily: amberCellar.fonts.medium,
    color: amberCellar.colors.primaryContainer,
  },
  stepperLabelCurrent: {
    fontFamily: amberCellar.fonts.bold,
    color: amberCellar.colors.onSurface,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
  },
  detailRowStacked: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 4,
  },
  detailRowBadgeStacked: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 4,
  },
  detailLabel: {
    flexShrink: 0,
    minWidth: 76,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.outline,
  },
  detailLabelStacked: {
    minWidth: 0,
  },
  detailValue: {
    flex: 1,
    minWidth: 0,
    textAlign: "right",
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  detailValueStacked: {
    flex: 0,
    textAlign: "left",
  },
  monoValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 20,
    ...tabularNums,
  },
  lineItemCardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  lineItemBorder: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#2a2a2a",
  },
  lineItemCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  lineItemTitle: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  lineItemUnitMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 17,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  lineItemPriceMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: amberCellar.colors.onSurface,
    marginTop: 2,
    ...tabularNums,
  },
  totalRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    rowGap: 4,
  },
  totalLabel: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  totalAmountHighlight: {
    flexShrink: 1,
    marginLeft: "auto",
    textAlign: "right",
    fontFamily: amberCellar.fonts.mono,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  resultTotalAmount: {
    flexShrink: 1,
    marginLeft: "auto",
    textAlign: "right",
    fontFamily: amberCellar.fonts.mono,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
    color: amberCellar.colors.primary,
    ...tabularNums,
  },
  insetPanel: {
    padding: 14,
    gap: 10,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  insetTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  insetCaption: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  overdueNotice: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.error,
  },
  noticeBanner: {
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#ffb87744",
  },
  noticeBannerText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.primary,
  },
  entitlementCard: {
    padding: 14,
    gap: 10,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
  },
  entitlementHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  entitlementTitle: {
    flex: 1,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  entitlementDateMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  orderCard: {
    padding: 16,
    gap: 14,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443840",
    marginBottom: 12,
  },
  orderCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  orderCardMetaRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  orderDateMono: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  orderMetaDot: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outlineVariant,
  },
  orderNumberMono: {
    flexShrink: 1,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  orderCardBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  orderThumb: {
    borderRadius: 10,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443838",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  orderCardCopy: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  orderCardTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  orderSubMeta: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: amberCellar.colors.onSurfaceVariant,
  },
  orderPriceMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: amberCellar.colors.onSurface,
    marginTop: 2,
    ...tabularNums,
  },
  orderCardFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#53443833",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  orderDetailCtaText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
  },
  bottomActionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  bottomActionRowStacked: {
    flexDirection: "column",
  },
  bottomActionFlex: {
    flex: 1,
  },
  cancelActionBtn: {
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#ffb4ab4d",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  cancelActionText: {
    flexShrink: 1,
    textAlign: "center",
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.error,
  },
  inquiryActionBtn: {
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderWidth: 1,
    borderColor: "#53443844",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  inquiryActionText: {
    flexShrink: 1,
    textAlign: "center",
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  actionDisabled: {
    opacity: 0.42,
  },
  bottomListLink: {
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  bottomListLinkText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  guestFormCard: {
    padding: 20,
    gap: 16,
  },
  monoInput: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    ...tabularNums,
  },
  orDivider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  orDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#53443866",
  },
  orDividerText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
  },
  memberCard: {
    padding: 20,
    gap: 16,
    borderRadius: 14,
  },
  helperTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  helperDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  memberOutlineBtn: {
    minHeight: 44,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#e0c29159",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  memberOutlineBtnText: {
    flexShrink: 1,
    textAlign: "center",
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13.5,
    lineHeight: 19,
    color: amberCellar.colors.secondary,
  },
  helpTipsCard: {
    backgroundColor: amberCellar.colors.surfaceLowest,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443833",
    padding: 16,
    gap: 6,
  },
  helpTipText: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  resultContent: {
    paddingTop: 24,
    gap: 18,
  },
  resultHero: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingTop: 4,
  },
  successRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1.5,
    borderColor: "#62d5f080",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  failRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#93000a44",
    borderWidth: 1.5,
    borderColor: "#ffb4ab55",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  resultTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 22,
    lineHeight: 30,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  resultSubtitle: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
    maxWidth: 300,
  },
  receiptCard: {
    padding: 20,
    gap: 14,
  },
  failDetailCard: {
    borderColor: "#ffb4ab38",
  },
  reassuranceCard: {
    padding: 16,
    borderRadius: amberCellar.radii.md,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  reassuranceText: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 12.5,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  guestTokenCard: {
    padding: 16,
    gap: 12,
    borderColor: "#e0c2914d",
  },
  guestTokenHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  guestTokenTitleWrap: {
    flex: 1,
    gap: 4,
  },
  guestTokenTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
  },
  guestTokenCaption: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 17,
    color: amberCellar.colors.onSurfaceVariant,
  },
  guestTokenPillRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  guestTokenMono: {
    flex: 1,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: amberCellar.colors.onSurface,
    letterSpacing: 0.4,
    ...tabularNums,
  },
  resultActions: {
    gap: 10,
  },
  footerLinksRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    paddingTop: 2,
  },
  pressed: {
    opacity: 0.72,
  },
});
