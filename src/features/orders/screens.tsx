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
import { Platform, StyleSheet, Text, View } from "react-native";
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
import {
  AlertCircle,
  Check,
  ChevronRight,
  CircleCheck,
  CircleX,
  CreditCard,
  KeyRound,
  LogIn,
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
  TonalPillButton,
  confirmAction,
  date,
  go,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import { useSession } from "@/lib/providers";
import { providerFlow, type PaymentChannel } from "@/lib/provider-flow";
import { storage } from "@/lib/storage";
import {
  isOrderCancellationAllowed,
  isReceiptCompletionAllowed,
  ORDER_STATUS_MAP,
} from "@/features/account/constants";

type BadgeTone = "primary" | "secondary" | "tertiary" | "error" | "neutral";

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
  return (
    <View style={ui.detailRow}>
      <Text style={ui.detailLabel}>{label}</Text>
      <Text
        selectable
        style={[
          ui.detailValue,
          mono && ui.monoValue,
          accentColor ? { color: accentColor } : null,
        ]}
      >
        {value ?? "—"}
      </Text>
    </View>
  );
}

function OrderCategoryThumb({
  order,
  isTicket,
}: {
  order: UserOrderResponse;
  isTicket: boolean;
}) {
  const Icon =
    isTicket || order.fulfillmentMethod === "TICKET" || order.ticketProductId
      ? Ticket
      : order.productType === "BOTTLE"
        ? Wine
        : Package;
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={ui.orderThumb}
    >
      <Icon
        size={22}
        strokeWidth={1.7}
        color={amberCellar.colors.secondary}
        {...decorativeIconAccessibility(Platform.OS)}
      />
    </View>
  );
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
            <Text accessibilityRole="header" style={styles.title}>
              {titleText}
            </Text>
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
                <Text style={ui.orderDateMono}>{date(order.createdAt)}</Text>
                <Badge
                  label={statusText}
                  tone={orderBadgeTone(order.orderStatus)}
                />
              </View>

              <View style={ui.orderCardBody}>
                <OrderCategoryThumb order={order} isTicket={isTicket} />
                <View style={ui.orderCardCopy}>
                  <Text numberOfLines={2} style={ui.orderCardTitle}>
                    {orderTitle}
                  </Text>
                  <Text style={ui.orderNumberMono}>
                    주문번호 {order.orderNumber ?? "—"}
                  </Text>
                  <View style={ui.orderPriceRow}>
                    <Text style={ui.orderPriceMono}>
                      {money(order.totalPrice)}
                    </Text>
                    <Text style={ui.orderQtyMono}>
                      {order.totalQuantity ?? order.requestedQuantity ?? "—"}개
                    </Text>
                  </View>
                </View>
              </View>

              <View style={ui.hairline} />

              <View style={ui.orderCardFooter}>
                <Text style={ui.orderDetailCtaText}>주문 상세 보기</Text>
                <ChevronRight
                  size={16}
                  color={amberCellar.colors.primary}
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
  refresh,
}: {
  order: UserOrderResponse;
  guestToken?: string;
  refresh: () => void;
}) {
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

  return (
    <View style={{ gap: 16 }}>
      {/* Status Header Card */}
      <SectionCard
        title="주문 정보"
        icon={
          <Package
            size={17}
            color={amberCellar.colors.secondary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
        }
        badge={
          <Badge label={statusText} tone={orderBadgeTone(order.orderStatus)} />
        }
      >
        <View style={{ gap: 6 }}>
          <Text selectable style={ui.detailHeadline}>
            {order.itemName ?? order.itemsSummary ?? order.saleTitle}
          </Text>
          <Text selectable style={ui.orderMetaMono}>
            주문번호 {order.orderNumber} · {date(order.createdAt)}
          </Text>
        </View>
      </SectionCard>

      {/* Ordered Items & Price Breakdown Card */}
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
            <Text style={ui.cardTitle}>주문 상품</Text>
          </View>
          <Text style={ui.countMono}>
            총 {order.totalQuantity ?? order.requestedQuantity ?? "—"}개
          </Text>
        </View>

        {order.items?.length ? (
          <View style={{ gap: 12 }}>
            {order.items.map((item, idx) => (
              <View
                key={item.orderItemId ?? idx}
                style={[ui.lineItemRow, idx > 0 && ui.lineItemBorder]}
              >
                <Text selectable style={ui.lineItemTitle}>
                  {item.itemName}
                </Text>
                <View style={ui.lineItemMetaRow}>
                  <Text style={ui.lineItemUnitMono}>
                    {item.quantity}개 · 단가 {money(item.unitPrice)}
                  </Text>
                  <Text style={ui.lineItemPriceMono}>
                    {money(item.lineTotalPrice)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={ui.hairline} />

        <View style={{ gap: 10 }}>
          <DetailRow
            label="총 수량"
            value={`${order.totalQuantity ?? order.requestedQuantity ?? "—"}개`}
            mono
          />
          <DetailRow
            label="상품 금액"
            value={money(order.itemsTotalPrice)}
            mono
          />
          <DetailRow label="배송비" value={money(order.shippingFee)} mono />
        </View>

        <View style={ui.hairline} />

        <View style={ui.totalRow}>
          <Text style={ui.totalLabel}>총 주문 금액</Text>
          <Text style={ui.totalAmountHighlight}>{money(order.totalPrice)}</Text>
        </View>
      </SurfaceCard>

      {/* Payment & Cumulative Refund Breakdown Card */}
      {order.payment ? (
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
            order.payment.paymentStatus ? (
              <Badge
                label={statusLabel(order.payment.paymentStatus)}
                tone={paymentBadgeTone(order.payment.paymentStatus)}
              />
            ) : null
          }
        >
          <View style={{ gap: 10 }}>
            <DetailRow
              label="결제 수단"
              value={statusLabel(order.payment.paymentMethod)}
            />
            <DetailRow
              label="결제 상태"
              value={statusLabel(order.payment.paymentStatus)}
            />
            <DetailRow
              label="결제 금액"
              value={money(order.payment.paidAmount)}
              mono
            />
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
          </View>

          <View style={ui.hairline} />

          <View style={ui.totalRow}>
            <Text style={ui.totalLabel}>최종 결제 금액</Text>
            <Text style={ui.totalAmountHighlight}>
              {money(order.payment.paidAmount ?? order.totalPrice)}
            </Text>
          </View>

          {order.payment.bankAccountNumber ? (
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
      ) : null}

      {/* Delivery / Pickup Info Card */}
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
            {order.delivery.trackingNumber ? (
              <DetailRow
                label={order.delivery.carrierName ?? "운송장"}
                value={order.delivery.trackingNumber}
                mono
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

      {/* After-sale Notice */}
      {order.afterSaleManaged ? (
        <View style={ui.noticeBanner}>
          <Text style={ui.noticeBannerText}>
            반품·환불 상담이 진행 중인 주문입니다. 문의를 통해 처리 상황을
            확인해 주세요.
          </Text>
        </View>
      ) : null}

      {/* Ticket Entitlements */}
      <Entitlements order={order} guestToken={guestToken} />

      {/* Bottom Order Management & Support Card */}
      <SectionCard
        title="주문 관리"
        icon={
          <MessageCircle
            size={17}
            color={amberCellar.colors.secondary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
        }
      >
        {hasReceipt ? (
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
            onPress={() =>
              confirmAction(
                "수령 완료 확인",
                "실제로 상품을 수령했나요? 처리 후에는 이전 상태로 되돌릴 수 없습니다.",
                () =>
                  void task.run(async () => {
                    await patchApiV2OrdersOrderidReceipt(order.id!);
                    refresh();
                  }),
              )
            }
          />
        ) : null}

        {hasCancel ? (
          <View style={{ gap: 12 }}>
            <Field
              label="취소 요청 사유"
              placeholder="취소 사유를 입력해 주세요"
              multiline
              value={reason}
              onChangeText={setReason}
              maxLength={500}
            />
            <Action
              secondary
              size="compact"
              leading={<CircleX size={18} color={amberCellar.colors.error} />}
              title="주문 취소 요청"
              disabled={task.pending || !reason.trim()}
              onPress={() =>
                confirmAction(
                  "주문 취소 요청",
                  "결제 완료 건은 관리자 승인 후 취소됩니다. 취소를 요청하시겠습니까?",
                  () =>
                    void task.run(async () => {
                      if (guestToken)
                        await patchApiOrdersGuestOrdernumberCancel(
                          order.orderNumber!,
                          { guestOrderToken: guestToken, reason },
                        );
                      else
                        await patchApiOrdersOrderidCancel(order.id!, {
                          reason,
                        });
                      refresh();
                    }),
                )
              }
            />
          </View>
        ) : null}

        <Message error={task.error} />

        <SurfaceLink
          href="/my-page/inquiries/new"
          accessibilityLabel="주문 관련 문의"
          style={ui.supportLinkRow}
        >
          <View style={ui.supportLinkLeft}>
            <MessageCircle
              size={16}
              color={amberCellar.colors.primary}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={ui.supportLinkText}>주문 관련 문의</Text>
          </View>
          <ChevronRight
            size={16}
            color={amberCellar.colors.outline}
            {...decorativeIconAccessibility(Platform.OS)}
          />
        </SurfaceLink>
      </SectionCard>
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

      {data && "pickupLocation" in data && data.pickupLocation ? (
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
          <View style={{ gap: 8 }}>
            <Text selectable style={ui.detailHeadline}>
              {data.pickupLocation.businessName}
            </Text>
            {data.pickupLocation.pickupAddress ? (
              <DetailRow
                label="매장 주소"
                value={data.pickupLocation.pickupAddress}
              />
            ) : null}
            {data.pickupLocation.contact ? (
              <DetailRow
                label="연락처"
                value={data.pickupLocation.contact}
                mono
              />
            ) : null}
          </View>
        </SectionCard>
      ) : null}

      {data?.order ? (
        <OrderSummary order={data.order} refresh={() => void query.refetch()} />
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
      <View style={ui.pageHeader}>
        <EditorialEyebrow>GUEST ORDER LOOKUP</EditorialEyebrow>
        <Text accessibilityRole="header" style={styles.title}>
          비회원 주문 조회
        </Text>
        <Text style={ui.pageDescription}>
          주문 완료 시 발급된 주문번호와 비회원 주문 조회 코드를 입력하면 주문과
          배송 상태를 확인할 수 있어요.
        </Text>
      </View>

      <SurfaceCard style={ui.card}>
        <Field
          label="주문번호"
          placeholder="주문번호를 입력해 주세요"
          value={number}
          onChangeText={setNumber}
        />
        <Field
          label="비회원 주문 조회 코드"
          placeholder="비회원 주문 조회 코드를 입력해 주세요"
          value={token}
          onChangeText={setToken}
          secureTextEntry
        />
        <Action
          title="주문 조회"
          disabled={!number || !token || query.isFetching}
          onPress={() =>
            setLookup({
              orderNumber: number.trim(),
              guestOrderToken: token.trim(),
            })
          }
        />
        <Message error={query.error} />
      </SurfaceCard>

      {query.isLoading ? <Loading variant="article" /> : null}

      {query.data && lookup ? (
        <OrderSummary
          order={query.data.data}
          guestToken={lookup.guestOrderToken}
          refresh={() => void query.refetch()}
        />
      ) : null}

      <SurfaceCard elevated style={ui.helperCard}>
        <View style={ui.helperHeader}>
          <View
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={ui.helperIconRing}
          >
            <LogIn
              size={18}
              color={amberCellar.colors.secondary}
              {...decorativeIconAccessibility(Platform.OS)}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={ui.helperTitle}>회원으로 주문하셨나요?</Text>
            <Text style={ui.helperDescription}>
              로그인하면 주문 조회 코드 없이도 마이페이지에서 모든 주문 내역을
              바로 확인할 수 있습니다.
            </Text>
          </View>
        </View>
        <TonalPillButton
          title="로그인하고 주문 확인"
          onPress={() => go("/sign-in?callbackUrl=%2Fmy-page%2Forders")}
          trailing={
            <ChevronRight
              size={15}
              color={amberCellar.colors.onSurfaceVariant}
              {...decorativeIconAccessibility(Platform.OS)}
            />
          }
        />
      </SurfaceCard>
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
  const formattedParamAmount =
    parsedAmount != null && Number.isFinite(parsedAmount)
      ? money(parsedAmount)
      : "—";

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
              <Check
                size={32}
                strokeWidth={2.4}
                color={amberCellar.colors.tertiary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <EditorialEyebrow color={amberCellar.colors.tertiary}>
              PAYMENT COMPLETE
            </EditorialEyebrow>
            <Text accessibilityRole="header" style={ui.resultTitle}>
              주문이 완료되었습니다
            </Text>
            <Text style={ui.resultSubtitle}>
              결제가 정상적으로 승인되었습니다. 아래에서 주문 및 결제 내역을
              확인해 주세요.
            </Text>
          </View>

          <SurfaceCard style={ui.card}>
            <DetailRow
              label="주문번호"
              value={result.order?.orderNumber ?? "—"}
              mono
            />
            <DetailRow
              label="결제 금액"
              value={money(result.paidAmount)}
              mono
              accentColor={amberCellar.colors.secondary}
            />
            <DetailRow
              label="결제 수단"
              value={statusLabel(
                result.paymentMethod ?? result.order?.payment?.paymentMethod,
              )}
              mono
            />
            {result.paidAt ? (
              <DetailRow label="결제 일시" value={date(result.paidAt)} mono />
            ) : null}
          </SurfaceCard>

          {result.guestOrderToken ? (
            <SurfaceCard elevated style={ui.guestTokenCard}>
              <View style={ui.cardHeaderLeft}>
                <KeyRound
                  size={17}
                  color={amberCellar.colors.primary}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
                <Heading>비회원 주문 조회 코드</Heading>
              </View>
              <View style={ui.guestTokenBox}>
                <Text selectable style={ui.guestTokenMono}>
                  {result.guestOrderToken}
                </Text>
              </View>
              <Text style={ui.insetCaption}>
                이 코드는 다시 표시되지 않을 수 있습니다. 안전한 곳에 보관해
                주세요.
              </Text>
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
              <Check
                size={32}
                strokeWidth={2.4}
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
              카드 인증이 완료되었습니다. 서버에서 최종 승인 결과를 확인해
              주세요.
            </Text>
          </View>

          <SurfaceCard style={ui.card}>
            <DetailRow label="주문번호" value={params.orderId ?? "—"} mono />
            <DetailRow
              label="결제 금액"
              value={formattedParamAmount}
              mono
              accentColor={amberCellar.colors.secondary}
            />
            <DetailRow
              label="결제 수단"
              value={params.paymentKey ? "토스페이먼츠" : "—"}
              mono
            />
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
              title="주문 상세 보기"
              onPress={() => go("/my-page/orders")}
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
                size={32}
                strokeWidth={2}
                color={amberCellar.colors.error}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <EditorialEyebrow color={amberCellar.colors.error}>
              PAYMENT FAILED
            </EditorialEyebrow>
            <Text accessibilityRole="header" style={ui.resultTitle}>
              결제가 완료되지 않았습니다
            </Text>
            <Text style={ui.resultSubtitle}>
              결제 과정에서 취소되었거나 승인이 정상적으로 처리되지 않았습니다.
            </Text>
          </View>

          <SurfaceCard style={[ui.card, ui.failDetailCard]}>
            <DetailRow label="오류 코드" value={params.code ?? "—"} mono />
            <DetailRow
              label="오류 사유"
              value={
                params.message ?? "결제가 취소되었거나 인증에 실패했습니다."
              }
              mono
            />
          </SurfaceCard>

          <SurfaceCard elevated style={ui.reassuranceCard}>
            <ShieldCheck
              size={18}
              color={amberCellar.colors.outline}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={ui.reassuranceText}>
              결제가 승인되지 않았으므로 카드나 계좌에서 금액이 청구되지
              않습니다. 다시 결제를 진행하거나 스토어로 돌아가 확인해 주세요.
            </Text>
          </SurfaceCard>

          <View style={ui.resultActions}>
            <Action title="다시 시도" onPress={() => go(retryHref)} />
            <Action
              secondary
              title="스토어로 돌아가기"
              onPress={() => go("/shop")}
            />
          </View>
        </>
      )}

      <View style={ui.homeLinkWrap}>
        <NavLink href="/">홈으로</NavLink>
      </View>
    </Screen>
  );
}

const ui = StyleSheet.create({
  listIntro: {
    paddingTop: 16,
    gap: 4,
  },
  pageHeader: {
    gap: 6,
  },
  pageDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: amberCellar.colors.onSurfaceVariant,
  },
  card: {
    padding: 18,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  sectionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  countMono: {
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
  detailHeadline: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
  },
  orderMetaMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
  },
  detailLabel: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.outline,
  },
  detailValue: {
    flex: 2,
    textAlign: "right",
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  monoValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 20,
    ...tabularNums,
  },
  lineItemRow: {
    gap: 6,
  },
  lineItemBorder: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#53443840",
  },
  lineItemTitle: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  lineItemMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  lineItemUnitMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  lineItemPriceMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  totalLabel: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  totalAmountHighlight: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: "700",
    color: amberCellar.colors.secondary,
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
    gap: 12,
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
    flexWrap: "wrap",
  },
  orderDateMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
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
    width: 52,
    height: 52,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    alignItems: "center",
    justifyContent: "center",
  },
  orderCardCopy: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  orderCardTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  orderNumberMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  orderPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },
  orderPriceMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  orderQtyMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  orderCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  orderDetailCtaText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.primary,
  },
  supportLinkRow: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  supportLinkLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  supportLinkText: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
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
  helperCard: {
    padding: 18,
    gap: 14,
  },
  helperHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  helperIconRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#e0c29138",
    alignItems: "center",
    justifyContent: "center",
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
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  resultContent: {
    paddingTop: 28,
    gap: 18,
  },
  resultHero: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 8,
  },
  successRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#112a30",
    borderWidth: 1.5,
    borderColor: "#62d5f055",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  failRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2a1817",
    borderWidth: 1.5,
    borderColor: "#ffb4ab44",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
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
    fontSize: 14,
    lineHeight: 21,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  failDetailCard: {
    borderColor: "#ffb4ab33",
  },
  reassuranceCard: {
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  reassuranceText: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  guestTokenCard: {
    padding: 18,
    gap: 12,
    borderColor: "#ffb87744",
  },
  guestTokenBox: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surface,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  guestTokenMono: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
    color: amberCellar.colors.primary,
    ...tabularNums,
  },
  resultActions: {
    gap: 10,
  },
  homeLinkWrap: {
    alignItems: "center",
    paddingTop: 4,
  },
});
