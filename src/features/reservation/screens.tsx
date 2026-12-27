import { AccountSection } from "@/components/native/account";
import { AnimatedDisclosure } from "@/components/native/disclosure";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { findCachedReservationNotice } from "@/lib/detail-cache";
import { useAfterTransition } from "@/lib/use-after-transition";
import { statusLabel } from "@/lib/status-label";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createURL } from "expo-linking";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Pencil,
  Share2,
  ShieldCheck,
  Store,
  Trash2,
} from "lucide-react-native";
import {
  FLOATING_HEADER_BAR_HEIGHT,
  FloatingGlassHeader,
  GlassHeaderButton,
} from "@/components/native/detail-header";
import {
  getApiBottlesReservationsNotices,
  getApiBottlesReservationsNoticesRecentEnded,
  getApiBottlesReservationsNoticesNoticeid,
  getApiBottlesReservationsApplicationsMe,
  getApiBottlesReservationsApplicationsApplicationidNotice,
  getApiBusinessesBusinessidBottlesReservationsApplications,
  getApiUsersBusinessesMe,
  getApiUsersBusinessesPickupLocations,
  type UserBottleReservationNoticePublicResponse,
  postApiBottlesReservationsNoticesNoticeidApplications,
  putApiBottlesReservationsApplicationsApplicationid,
  deleteApiBottlesReservationsApplicationsApplicationid,
  postApiBusinessesBusinessidBottlesReservationsNoticesNoticeidApplications,
  putApiBusinessesBusinessidBottlesReservationsApplicationsApplicationid,
  deleteApiBusinessesBusinessidBottlesReservationsApplicationsApplicationid,
} from "@/apis/generated/api";
import {
  Action,
  ActionRow,
  Badge,
  EditorialEyebrow,
  Sheet,
  SheetOptionRow,
  SurfaceCard,
  SurfaceLink,
  Gallery,
  Photo,
  Heading,
  Label,
  Loading,
  LoginNotice,
  Message,
  NavLink,
  InfiniteList,
  Quantity,
  Screen,
  confirmAction,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import { RichContent } from "@/components/native/rich-content";
import { useSession } from "@/lib/providers";
import { isLargeFontScale } from "@/lib/responsive";
import {
  buildInfoItems,
  calculateTimeRemaining,
  formatReservationRole,
  getNoticeStatus,
  type NoticeStatus,
} from "./policy";

export function ReservationsScreen() {
  const { signedIn, ready } = useSession();
  const { fontScale } = useWindowDimensions();
  const query = useInfiniteFeed({
    queryKey: ["reservation-notices"],
    enabled: signedIn,
    queryFn: async (page) =>
      (await getApiBottlesReservationsNotices({ page, size: 20 })).data,
  });
  const recent = useQuery({
    queryKey: ["reservation-ended"],
    enabled: signedIn,
    queryFn: () => getApiBottlesReservationsNoticesRecentEnded(),
  });
  if (!ready)
    return (
      <Screen>
        <Loading variant="cards" label="예약 정보 준비 중" />
      </Screen>
    );
  if (!signedIn)
    return (
      <Screen contentStyle={{ paddingTop: 0 }}>
        <LoginNotice description="예약 서비스를 이용하시려면 로그인해 주세요." />
      </Screen>
    );
  const endedItems = recent.data?.data ?? [];
  const endedRows =
    fontScale > 1.3
      ? endedItems.map((item) => [item])
      : Array.from({ length: Math.ceil(endedItems.length / 2) }, (_, i) =>
          endedItems.slice(i * 2, i * 2 + 2),
        );
  return (
    <InfiniteList
      skeleton={<Loading variant="cards" columns={fontScale > 1.3 ? 1 : 2} />}
      hideTitle
      rowGap={0}
      endText=""
      title="위스키 예약"
      emptyContent={
        <SurfaceCard style={reservationStyles.emptyCard}>
          <View
            style={reservationStyles.emptyIconRing}
            {...decorativeIconAccessibility(Platform.OS)}
          >
            <CalendarClock
              size={26}
              strokeWidth={1.6}
              color={amberCellar.colors.secondary}
            />
          </View>
          <View style={reservationStyles.emptyCopy}>
            <Text style={reservationStyles.emptyTitle}>
              진행 중인 예약이 없어요
            </Text>
            <Text style={reservationStyles.emptyDescription}>
              {
                "현재 신청할 수 있는 예약 상품이 없습니다.\n새 예약 일정은 소식 게시판에서 가장 먼저 안내됩니다."
              }
            </Text>
          </View>
          <Action
            size="compact"
            secondary
            title="최신 소식 확인하기"
            onPress={() => router.push("/board/news")}
          />
        </SurfaceCard>
      }
      {...query.feed}
      columns={fontScale > 1.3 ? 1 : 2}
      columnGap={12}
      header={
        <View style={reservationStyles.listHeader}>
          <Text
            accessibilityRole="header"
            style={reservationStyles.sectionTitle}
          >
            현재 진행 중인 예약
          </Text>
          <Text style={[reservationStyles.sectionCount, { flexShrink: 0 }]}>
            {query.isLoading ? "…" : `${query.total}건`}
          </Text>
        </View>
      }
      footer={
        <View style={{ gap: 16, marginTop: 12 }}>
          <Message error={recent.error} />
          {recent.isLoading ? (
            <Loading
              variant="cards"
              columns={fontScale > 1.3 ? 1 : 2}
              count={2}
              label="종료된 예약 불러오는 중"
            />
          ) : null}
          {recent.error ? (
            <Action
              secondary
              title="종료된 예약 다시 불러오기"
              onPress={() => {
                void recent.refetch();
              }}
            />
          ) : null}
          {endedItems.length ? (
            <View style={reservationStyles.endedSection}>
              <View style={reservationStyles.listHeader}>
                <Text
                  accessibilityRole="header"
                  style={[
                    reservationStyles.sectionTitle,
                    { color: amberCellar.colors.onSurfaceVariant },
                  ]}
                >
                  종료된 예약
                </Text>
                <Text
                  style={[reservationStyles.sectionCount, { flexShrink: 0 }]}
                >
                  {endedItems.length}건
                </Text>
              </View>
              <View style={{ gap: 12 }}>
                {endedRows.map((row, rowIndex) => (
                  <View key={rowIndex} style={reservationStyles.endedGridRow}>
                    {row.map((item) => (
                      <View key={item.id} style={{ flex: 1 }}>
                        <ReservationCard notice={item} ended />
                      </View>
                    ))}
                    {fontScale <= 1.3 && row.length === 1 ? (
                      <View style={{ flex: 1 }} />
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      }
      renderItem={(notice) => <ReservationCard notice={notice} />}
    />
  );
}
const reservationStyles = StyleSheet.create({
  listHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  sectionTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.bold,
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
  },
  sectionCount: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  emptyCard: {
    paddingHorizontal: 24,
    paddingVertical: 36,
    alignItems: "center",
    gap: 16,
  },
  emptyIconRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29138",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCopy: {
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 23,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  emptyDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  endedSection: {
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 12,
    gap: 4,
  },
  endedGridRow: {
    flexDirection: "row",
    gap: 12,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#53443838",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  endedCard: {
    backgroundColor: "#171616",
    borderColor: "#53443828",
    opacity: 0.78,
  },
  thumbnail: {
    position: "relative",
    aspectRatio: 4 / 5,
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
  endedThumbnail: {
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  cardBadgeOverlay: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 2,
  },
  cardBody: {
    flex: 1,
    padding: 10,
    gap: 4,
  },
  brand: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
  },
  name: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
  },
  bottleName: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.onSurfaceVariant,
  },
  cardPriceFooter: {
    marginTop: "auto",
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    gap: 2,
  },
  priceText: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  qtyText: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "400",
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  scheduleText: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    ...tabularNums,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: amberCellar.radii.pill,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 10,
    lineHeight: 14,
  },
  detailScreenContent: {
    padding: 0,
    paddingBottom: 40,
    gap: 14,
  },
  detailBody: {
    paddingHorizontal: 16,
    gap: 14,
  },
  detailWrap: {
    gap: 14,
  },
  heroFrame: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surface,
  },
  detailCard: {
    padding: 18,
    gap: 14,
  },
  detailPriceLine: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  detailAllocationText: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "400",
    fontSize: 14,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  info: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.hairline,
  },
  infoStacked: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 4,
  },
  infoLabel: {
    flexShrink: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.outline,
  },
  infoValue: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    textAlign: "right",
    ...tabularNums,
  },
  infoValueStacked: {
    flex: 0,
    textAlign: "left",
  },
  eligibilityBox: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 12,
    gap: 8,
  },
  eligibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  eligibilityRole: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
  },
  eligibilityDate: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  timer: {
    padding: 14,
    borderWidth: 1,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    gap: 6,
  },
  timerHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    rowGap: 4,
  },
  timerCountdown: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
    textAlign: "right",
    ...tabularNums,
  },
  formCard: {
    padding: 18,
    gap: 14,
  },
  fieldLabel: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  pickupSelectorBtn: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.subtleBorder,
  },
  pickupSelectorText: {
    flex: 1,
    fontFamily: amberCellar.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  pickupAddressBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  totalStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    rowGap: 4,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 12,
  },
  totalStripValue: {
    flexShrink: 1,
    marginLeft: "auto",
    textAlign: "right",
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  appliedHeroCard: {
    padding: 16,
    gap: 14,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#62d5f055",
  },
  appliedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  appliedIdText: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    ...tabularNums,
  },
  appliedBottleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  appliedThumb: {
    width: 68,
    height: 86,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    padding: 4,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  appliedBottleTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  appliedBottleMeta: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.primary,
    marginTop: 4,
    ...tabularNums,
  },
  editModeCard: {
    padding: 16,
    gap: 14,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#d98a3c66",
  },
  editHeaderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    rowGap: 4,
  },
  cancelButton: {
    minHeight: 48,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    paddingVertical: 11,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#ffb4ab12",
    borderWidth: 1,
    borderColor: "#ffb4ab55",
  },
  cancelButtonText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.error,
  },
  cancelHint: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
    textAlign: "center",
  },
});
const statusAppearance: Record<
  NoticeStatus,
  {
    label: string;
    pillBg: string;
    pillInk: string;
    timerBg: string;
    timerBorder: string;
    tint: string;
  }
> = {
  pending: {
    label: "예약 대기 중",
    pillBg: amberCellar.colors.secondary,
    pillInk: amberCellar.colors.onSecondary,
    timerBg: "#e0c29118",
    timerBorder: "#e0c29155",
    tint: amberCellar.colors.secondary,
  },
  active: {
    label: "진행 중",
    pillBg: amberCellar.colors.primaryContainer,
    pillInk: amberCellar.colors.onPrimaryContainer,
    timerBg: "#d98a3c1f",
    timerBorder: "#d98a3c66",
    tint: amberCellar.colors.primary,
  },
  applied: {
    label: "예약신청완료",
    pillBg: "#12363e",
    pillInk: amberCellar.colors.tertiary,
    timerBg: "#62d5f018",
    timerBorder: "#62d5f055",
    tint: amberCellar.colors.tertiary,
  },
  closed: {
    label: "종료",
    pillBg: amberCellar.colors.surfaceHigh,
    pillInk: amberCellar.colors.outline,
    timerBg: amberCellar.colors.surfaceContainer,
    timerBorder: amberCellar.colors.hairline,
    tint: amberCellar.colors.outline,
  },
};
function StatusBadge({ status }: { status: NoticeStatus }) {
  const appearance = statusAppearance[status];
  return (
    <View
      style={[reservationStyles.badge, { backgroundColor: appearance.pillBg }]}
    >
      <Text
        style={[reservationStyles.badgeText, { color: appearance.pillInk }]}
      >
        {appearance.label}
      </Text>
    </View>
  );
}
function reservationDate(value?: string) {
  return value?.slice(0, 16).replace("T", " ") ?? "-";
}
function ReservationCard({
  notice,
  ended = false,
}: {
  notice: UserBottleReservationNoticePublicResponse;
  ended?: boolean;
}) {
  const status = ended
    ? "closed"
    : getNoticeStatus({
        ...notice,
        reservationStartAt:
          notice.earliestReservableAt ?? notice.reservationStartAt,
      });
  return (
    <SurfaceLink
      href={`/reservation/${notice.id}`}
      testID={`reservation-card-${notice.id}`}
      style={[
        reservationStyles.card,
        ended ? reservationStyles.endedCard : null,
      ]}
    >
      <View
        style={[
          reservationStyles.thumbnail,
          ended ? reservationStyles.endedThumbnail : null,
        ]}
      >
        <View style={reservationStyles.thumbnailFrame}>
          <Photo
            uri={notice.bottleImgUrl}
            label={notice.bottleName ?? "예약 보틀"}
            backgroundColor="transparent"
            fill
          />
        </View>
        <View style={reservationStyles.cardBadgeOverlay}>
          <StatusBadge status={status} />
        </View>
      </View>
      <View style={reservationStyles.cardBody}>
        <Text
          style={[
            reservationStyles.brand,
            ended ? { color: amberCellar.colors.outline } : null,
          ]}
          numberOfLines={1}
        >
          {notice.bottleBrand ?? "-"}
        </Text>
        <Text style={reservationStyles.name} numberOfLines={2}>
          {notice.noticeName ?? "-"}
        </Text>
        {!ended ? (
          <Text style={reservationStyles.bottleName} numberOfLines={1}>
            {notice.bottleName ?? "-"}
          </Text>
        ) : null}
        <View style={reservationStyles.cardPriceFooter}>
          {notice.price != null ? (
            <Text style={reservationStyles.priceText}>
              {money(notice.price)}
              {!ended && notice.availableQuantity != null ? (
                <Text style={reservationStyles.qtyText}>
                  {" "}
                  · {notice.availableQuantity}병
                </Text>
              ) : null}
            </Text>
          ) : null}
          <Text
            style={[
              reservationStyles.scheduleText,
              {
                color: ended
                  ? amberCellar.colors.outline
                  : statusAppearance[status].tint,
              },
            ]}
          >
            {ended ? "종료" : "마감"} {reservationDate(notice.reservationEndAt)}
          </Text>
        </View>
      </View>
    </SurfaceLink>
  );
}
function useReservationClock() {
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), 1000);
      return () => clearInterval(timer);
    }, []),
  );
  return now;
}
function ReservationTimer({
  notice,
  status,
  now,
}: {
  notice: UserBottleReservationNoticePublicResponse;
  status: NoticeStatus;
  now: number;
}) {
  const target =
    status === "pending"
      ? (notice.earliestReservableAt ?? notice.reservationStartAt)
      : notice.reservationEndAt;
  const color = statusAppearance[status];
  const targetDate = target
    ? new Date(
        /(Z|[+-]\d{2}:?\d{2})$/.test(target) ? target : `${target}+09:00`,
      )
    : null;
  return (
    <View
      testID="reservation-timer"
      style={[
        reservationStyles.timer,
        {
          backgroundColor: color.timerBg,
          borderColor: color.timerBorder,
        },
      ]}
    >
      <View style={reservationStyles.timerHeader}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            flexShrink: 1,
          }}
        >
          <View {...decorativeIconAccessibility(Platform.OS)}>
            <CalendarClock size={16} color={color.tint} />
          </View>
          <Text
            style={[
              styles.text,
              {
                color: color.tint,
                fontFamily: amberCellar.fonts.bold,
                flexShrink: 1,
              },
            ]}
          >
            {status === "active"
              ? "예약 마감"
              : status === "pending"
                ? "예약 시작"
                : color.label}
          </Text>
        </View>
        <Text style={[reservationStyles.scheduleText, { color: color.tint }]}>
          {reservationDate(target)}
        </Text>
      </View>
      {(status === "active" || status === "pending") && targetDate ? (
        <Text style={reservationStyles.timerCountdown}>
          {calculateTimeRemaining(targetDate, now)}
        </Text>
      ) : null}
    </View>
  );
}
export function ReservationScreen({ related = false }: { related?: boolean }) {
  const { ready, signedIn } = useSession();
  const insets = useSafeAreaInsets();
  if (!ready || !signedIn) {
    return (
      <Screen
        contentStyle={{
          paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 12,
        }}
        overlay={
          <FloatingGlassHeader
            solid
            title={related ? "예약 신청 상세" : "예약 상세"}
            backLabel={related ? "내 예약 목록으로" : "목록으로 돌아가기"}
            fallbackHref={related ? "/my-page/reservations" : "/reservation"}
          />
        }
      >
        {!ready ? (
          <Loading variant="form" label="로그인 정보 확인 중" />
        ) : (
          <LoginNotice />
        )}
      </Screen>
    );
  }
  return <ReservationContent related={related} />;
}
function ReservationContent({ related }: { related: boolean }) {
  const { fontScale } = useWindowDimensions();
  const largeFont = isLargeFontScale(fontScale);
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const { noticeId, applicationId } = useLocalSearchParams<{
    noticeId?: string;
    applicationId?: string;
  }>();
  const id = Number(related ? applicationId : noticeId);
  const valid = Number.isSafeInteger(id) && id > 0;
  const [quantity, setQuantity] = useState(1);
  const [pickup, setPickup] = useState<number>();
  const [pickupOpen, setPickupOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [selectedBusiness, setBusinessId] = useState<number>();
  const task = useTask();
  const client = useQueryClient();
  const settled = useAfterTransition();
  const { signedIn } = useSession();
  const query = useQuery({
    queryKey: ["reservation-notice", related, id],
    queryFn: async () =>
      related
        ? (await getApiBottlesReservationsApplicationsApplicationidNotice(id))
            .data
        : (await getApiBottlesReservationsNoticesNoticeid(id)).data,
    placeholderData: () =>
      related ? undefined : findCachedReservationNotice(client, id),
    enabled: valid && signedIn,
  });
  const businesses = useQuery({
    queryKey: ["businesses"],
    queryFn: () => getApiUsersBusinessesMe(),
    enabled: signedIn && !related && settled,
  });
  const businessId =
    selectedBusiness ??
    businesses.data?.data.find((item) => item.primaryBusiness)?.businessId ??
    businesses.data?.data[0]?.businessId;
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
    enabled: signedIn && !related && settled,
  });
  const mine = useQuery({
    queryKey: ["my-reservations", businessId],
    queryFn: async () =>
      businessId
        ? ((
            await getApiBusinessesBusinessidBottlesReservationsApplications(
              businessId,
              { noticeId: id, page: 0, size: 100 },
            )
          ).data.content ?? [])
        : ((
            await getApiBottlesReservationsApplicationsMe({
              noticeId: id,
              page: 0,
              size: 100,
            })
          ).data.content ?? []),
    enabled: signedIn && !related && settled,
  });
  const notice = query.data;
  const existing = mine.data?.find(
    (application) =>
      application.noticeId === notice?.id &&
      application.status !== "CANCELLED" &&
      application.status !== "REJECTED",
  );
  const max = notice?.maxOrderQuantity ?? 100;
  const now = useReservationClock();
  const status = notice
    ? getNoticeStatus(
        {
          ...notice,
          reservationStartAt:
            ("earliestReservableAt" in notice
              ? notice.earliestReservableAt
              : undefined) ?? notice.reservationStartAt,
        },
        now,
      )
    : "pending";
  const active = status === "active";
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["my-reservations"] }),
      query.refetch(),
    ]);
  };
  const checkWindow = async () => {
    const response = await getApiBottlesReservationsNoticesNoticeid(
      notice!.id!,
    );
    const data = response.data;
    const now = Date.parse(response.headers.get("date") ?? "") || Date.now();
    if (getNoticeStatus(data, now) !== "active")
      throw new Error("지금은 예약 신청·수정·취소 기간이 아닙니다.");
    if (quantity > (data.maxOrderQuantity ?? 100))
      throw new Error("최대 신청 수량을 초과했습니다.");
  };
  const selectedPickupLocation = locations.data?.find(
    (location) => location.id === pickup,
  );
  const renderApplicationFields = () => (
    <>
      {businesses.data?.data.length ? (
        <View style={{ gap: 8 }}>
          <Text style={reservationStyles.fieldLabel}>신청 유형</Text>
          {businesses.data.data.map((business) => (
            <Action
              key={business.businessId}
              size="compact"
              secondary={businessId !== business.businessId}
              leading={
                <Store
                  size={16}
                  color={
                    businessId === business.businessId
                      ? amberCellar.colors.onPrimaryContainer
                      : amberCellar.colors.secondary
                  }
                />
              }
              title={`${business.businessName} 사업장으로 신청`}
              onPress={() => {
                setBusinessId(business.businessId);
                setPickup(undefined);
              }}
            />
          ))}
        </View>
      ) : null}
      {!businessId ? (
        <View style={{ gap: 8 }}>
          <Text style={reservationStyles.fieldLabel}>픽업 업장 선택</Text>
          <Pressable
            testID="select-pickup-location"
            accessibilityRole="button"
            accessibilityLabel={
              selectedPickupLocation?.businessName ?? "픽업 업장 선택"
            }
            onPress={() => setPickupOpen(true)}
            style={({ pressed }) => [
              reservationStyles.pickupSelectorBtn,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <MapPin size={16} color={amberCellar.colors.secondary} />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  reservationStyles.pickupSelectorText,
                  !selectedPickupLocation && {
                    color: amberCellar.colors.onSurfaceVariant,
                  },
                ]}
              >
                {selectedPickupLocation?.businessName ?? "픽업 업장 선택"}
              </Text>
            </View>
            <View {...decorativeIconAccessibility(Platform.OS)}>
              <ChevronRight size={18} color={amberCellar.colors.outline} />
            </View>
          </Pressable>
          {selectedPickupLocation ? (
            <View style={reservationStyles.pickupAddressBox}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <MapPin size={15} color={amberCellar.colors.outline} />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontFamily: amberCellar.fonts.body,
                  fontSize: 12,
                  lineHeight: 18,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                {selectedPickupLocation.pickupAddress}
              </Text>
            </View>
          ) : null}
          <Sheet
            visible={pickupOpen}
            eyebrow="PICKUP LOCATION"
            title="픽업 업장 선택"
            badge={
              locations.data?.length ? String(locations.data.length) : undefined
            }
            onDismiss={() => setPickupOpen(false)}
          >
            <Message error={locations.error} />
            {locations.isPending ? <Loading variant="rows" /> : null}
            <View style={{ gap: 10 }}>
              {locations.data?.map((location) => {
                const isSelected = pickup === location.id;
                return (
                  <SheetOptionRow
                    key={location.id}
                    variant="card"
                    selected={isSelected}
                    title={location.businessName ?? "픽업 업장"}
                    subtitle={location.pickupAddress ?? undefined}
                    icon={
                      <MapPin
                        size={18}
                        color={
                          isSelected
                            ? amberCellar.colors.primaryContainer
                            : amberCellar.colors.outline
                        }
                        {...decorativeIconAccessibility(Platform.OS)}
                      />
                    }
                    onPress={() => {
                      setPickup(location.id);
                      setPickupOpen(false);
                    }}
                  />
                );
              })}
            </View>
            {!locations.isPending && !locations.data?.length ? (
              <Label muted>선택 가능한 픽업 업장이 없습니다.</Label>
            ) : null}
          </Sheet>
        </View>
      ) : (
        <View style={reservationStyles.pickupAddressBox}>
          <Label muted>
            픽업 업장은 관리자 배정 또는 신청 사업장 기준으로 적용됩니다.
          </Label>
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          paddingTop: 4,
        }}
      >
        <Text style={reservationStyles.fieldLabel}>신청 수량</Text>
        <Quantity value={quantity} onChange={setQuantity} max={max} />
      </View>
    </>
  );
  const hasFullBleedHero = Boolean(notice && !(existing && !related));
  const fallbackHref = related ? "/my-page/reservations" : "/reservation";
  const backLabel = related ? "내 예약 목록으로" : "목록으로 돌아가기";
  const handleShare = () => {
    const shareTitle = notice?.noticeName ?? "예약 상세";
    const sharePath = related
      ? `/my-page/reservations/${id}`
      : `/reservation/${id}`;
    const shareUrl = createURL(sharePath);
    void Share.share({
      title: shareTitle,
      message: `${shareTitle}\n${shareUrl}`,
      url: shareUrl,
    }).catch(() => undefined);
  };
  return (
    <Screen
      scrollY={scrollY}
      contentStyle={reservationStyles.detailScreenContent}
      refresh={() => void query.refetch()}
      refreshing={query.isFetching}
      overlay={
        <FloatingGlassHeader
          title={
            notice?.noticeName ?? (related ? "예약 신청 상세" : "예약 상세")
          }
          fallbackHref={fallbackHref}
          backLabel={backLabel}
          scrollY={scrollY}
          solid={!hasFullBleedHero}
          rightActions={
            notice ? (
              <GlassHeaderButton
                accessibilityLabel="예약 공유"
                onPress={handleShare}
                icon={<Share2 size={18} color={amberCellar.colors.onSurface} />}
              />
            ) : null
          }
        />
      }
    >
      {!notice ? (
        <View
          style={[
            reservationStyles.detailBody,
            { paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 12 },
          ]}
        >
          <Message
            error={
              !valid
                ? "예약 번호가 올바르지 않습니다."
                : (query.error ?? task.error)
            }
          />
          {query.isPending ? <Loading variant="detail" /> : null}
          {!query.isPending ? (
            <NavLink href={fallbackHref}>
              {related ? "내 예약 목록으로" : "예약 목록"}
            </NavLink>
          ) : null}
        </View>
      ) : null}
      {notice ? (
        <View testID="reservation-detail" style={reservationStyles.detailWrap}>
          {existing && !related ? (
            <View
              style={[
                reservationStyles.detailBody,
                { paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 12 },
              ]}
            >
              <Message
                error={
                  !valid
                    ? "예약 번호가 올바르지 않습니다."
                    : (query.error ?? task.error)
                }
              />
              <View style={reservationStyles.appliedHeroCard}>
                <View style={reservationStyles.appliedHeader}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <View {...decorativeIconAccessibility(Platform.OS)}>
                      <CheckCircle2
                        size={18}
                        color={amberCellar.colors.tertiary}
                      />
                    </View>
                    <Badge label="예약신청완료" tone="tertiary" />
                  </View>
                  {existing.id != null ? (
                    <Text style={reservationStyles.appliedIdText}>
                      예약 #{existing.id}
                    </Text>
                  ) : null}
                </View>

                <View style={reservationStyles.appliedBottleRow}>
                  <View style={reservationStyles.appliedThumb}>
                    <Photo
                      uri={notice.bottleImgUrl}
                      label={notice.bottleName ?? "예약 위스키"}
                      backgroundColor="transparent"
                      fill
                    />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={reservationStyles.brand} numberOfLines={1}>
                      {notice.bottleBrand ?? "WHISKYNAVI"}
                    </Text>
                    <Text
                      accessibilityRole="header"
                      numberOfLines={2}
                      style={reservationStyles.appliedBottleTitle}
                    >
                      {notice.noticeName ?? "예약 상세"}
                    </Text>
                    <Text style={reservationStyles.appliedBottleMeta}>
                      {notice.price != null ? `${money(notice.price)} · ` : ""}
                      {existing.quantity}병 신청
                    </Text>
                  </View>
                </View>
              </View>

              <SurfaceCard style={reservationStyles.detailCard}>
                <Heading>신청 정보</Heading>
                <View>
                  <View
                    style={[
                      reservationStyles.info,
                      largeFont && reservationStyles.infoStacked,
                    ]}
                  >
                    <Text style={reservationStyles.infoLabel}>신청 상태</Text>
                    <Text
                      style={[
                        reservationStyles.infoValue,
                        largeFont && reservationStyles.infoValueStacked,
                      ]}
                    >
                      신청 수량 {existing.quantity}병 ·{" "}
                      {statusLabel(existing.status)}
                    </Text>
                  </View>
                  <View
                    style={[
                      reservationStyles.info,
                      largeFont && reservationStyles.infoStacked,
                    ]}
                  >
                    <Text style={reservationStyles.infoLabel}>픽업 업장</Text>
                    <Text
                      style={[
                        reservationStyles.infoValue,
                        largeFont && reservationStyles.infoValueStacked,
                      ]}
                    >
                      {existing.pickupBusinessName}
                      {existing.pickupAddress
                        ? ` · ${existing.pickupAddress}`
                        : ""}
                    </Text>
                  </View>
                  <View
                    style={[
                      reservationStyles.info,
                      largeFont && reservationStyles.infoStacked,
                      { borderBottomWidth: 0, paddingBottom: 0 },
                    ]}
                  >
                    <Text style={reservationStyles.infoLabel}>마감 기한</Text>
                    <Text
                      style={[
                        reservationStyles.infoValue,
                        largeFont && reservationStyles.infoValueStacked,
                        { color: amberCellar.colors.secondary },
                      ]}
                    >
                      {reservationDate(notice.reservationEndAt)}
                    </Text>
                  </View>
                </View>
              </SurfaceCard>

              <Message
                error={businesses.error ?? locations.error ?? mine.error}
              />

              <AnimatedDisclosure expanded={Boolean(editing && active)}>
                <View style={reservationStyles.editModeCard}>
                  <View style={reservationStyles.editHeaderRow}>
                    <Text
                      style={[
                        styles.heading,
                        {
                          fontSize: 15,
                          color: amberCellar.colors.primary,
                          flexShrink: 1,
                        },
                      ]}
                    >
                      예약 정보 수정
                    </Text>
                    <Text
                      style={[
                        reservationStyles.sectionCount,
                        { flexShrink: 1 },
                      ]}
                    >
                      마감 전까지 변경 가능
                    </Text>
                  </View>
                  {renderApplicationFields()}
                  <ActionRow
                    compact
                    maxLabelChars={6.5}
                    containerPadding={66}
                    gap={10}
                  >
                    <Action
                      size="compact"
                      secondary
                      title="수정 닫기"
                      onPress={() => setEditing(false)}
                    />
                    <Action
                      size="compact"
                      title="변경사항 저장"
                      disabled={
                        task.pending || !active || (!businessId && !pickup)
                      }
                      onPress={() =>
                        void task.run(async () => {
                          await checkWindow();
                          if (businessId)
                            await putApiBusinessesBusinessidBottlesReservationsApplicationsApplicationid(
                              businessId,
                              existing.id!,
                              { quantity },
                            );
                          else
                            await putApiBottlesReservationsApplicationsApplicationid(
                              existing.id!,
                              { quantity, userBusinessId: pickup! },
                            );
                          await refresh();
                          setEditing(false);
                        })
                      }
                    />
                  </ActionRow>
                </View>
              </AnimatedDisclosure>
              {!(editing && active) ? (
                <Action
                  secondary
                  leading={
                    <Pencil size={16} color={amberCellar.colors.onSurface} />
                  }
                  title="예약 정보 수정"
                  disabled={task.pending || !active}
                  onPress={() => {
                    setQuantity(existing.quantity ?? 1);
                    setPickup(existing.pickupUserBusinessId);
                    setEditing(true);
                  }}
                />
              ) : null}

              <View style={{ gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="예약 취소"
                  accessibilityState={{ disabled: task.pending || !active }}
                  disabled={task.pending || !active}
                  onPress={() =>
                    confirmAction(
                      "예약 취소",
                      "예약 신청을 취소하시겠습니까?",
                      () =>
                        void task.run(async () => {
                          await checkWindow();
                          if (businessId)
                            await deleteApiBusinessesBusinessidBottlesReservationsApplicationsApplicationid(
                              businessId,
                              existing.id!,
                            );
                          else
                            await deleteApiBottlesReservationsApplicationsApplicationid(
                              existing.id!,
                            );
                          await refresh();
                        }),
                    )
                  }
                  style={({ pressed }) => [
                    reservationStyles.cancelButton,
                    {
                      opacity:
                        task.pending || !active ? 0.42 : pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View {...decorativeIconAccessibility(Platform.OS)}>
                    <Trash2 size={16} color={amberCellar.colors.error} />
                  </View>
                  <Text style={reservationStyles.cancelButtonText}>
                    예약 취소
                  </Text>
                </Pressable>
                <Text style={reservationStyles.cancelHint}>
                  마감 전까지 신청 내역 수정 및 취소가 가능합니다.
                </Text>
              </View>

              <ReservationTimer notice={notice} status="applied" now={now} />
            </View>
          ) : (
            <>
              <View style={reservationStyles.heroFrame}>
                <Gallery
                  fullBleed
                  topInset={insets.top + FLOATING_HEADER_BAR_HEIGHT}
                  images={[notice.bottleImgUrl, ...(notice.imageUrls ?? [])]}
                  label={notice.bottleName ?? "예약 위스키"}
                  bottomLeftOverlay={<StatusBadge status={status} />}
                  empty={
                    <LinearGradient
                      colors={[
                        amberCellar.colors.surfaceHigh,
                        amberCellar.colors.surfaceLow,
                      ]}
                      style={{ aspectRatio: 1 }}
                    />
                  }
                  surface={amberCellar.colors.surfaceLow}
                  imagePadding={24}
                />
              </View>

              <View style={reservationStyles.detailBody}>
                <Message
                  error={
                    !valid
                      ? "예약 번호가 올바르지 않습니다."
                      : (query.error ?? task.error)
                  }
                />
                <SurfaceCard style={reservationStyles.detailCard}>
                  <View style={{ gap: 6 }}>
                    <EditorialEyebrow>
                      {notice.bottleBrand ?? "RESERVATION RELEASE"}
                    </EditorialEyebrow>
                    <Text
                      accessibilityRole="header"
                      style={[styles.heading, { fontSize: 20, lineHeight: 28 }]}
                    >
                      {notice.noticeName ?? "예약 상세"}
                    </Text>
                    {notice.bottleName ? (
                      <Label muted>{notice.bottleName}</Label>
                    ) : null}
                    {notice.price != null ? (
                      <Text style={reservationStyles.detailPriceLine}>
                        {money(notice.price)}
                        {status !== "closed" &&
                        notice.availableQuantity != null ? (
                          <Text style={reservationStyles.detailAllocationText}>
                            {" "}
                            · 배정 {notice.availableQuantity}병
                          </Text>
                        ) : null}
                      </Text>
                    ) : null}
                  </View>

                  <ReservationTimer notice={notice} status={status} now={now} />
                </SurfaceCard>

                <SurfaceCard style={reservationStyles.detailCard}>
                  <Heading>예약 조건</Heading>
                  <View>
                    {buildInfoItems(notice, {
                      hideAvailableQuantity: status === "closed",
                      hasBusinessRole: Boolean(businessId),
                    }).map((item) => (
                      <View
                        key={item.label}
                        style={[
                          reservationStyles.info,
                          largeFont && reservationStyles.infoStacked,
                        ]}
                      >
                        <Text style={reservationStyles.infoLabel}>
                          {item.label}
                        </Text>
                        <Text
                          style={[
                            reservationStyles.infoValue,
                            largeFont && reservationStyles.infoValueStacked,
                            item.label === "소매가" || item.label === "공급가"
                              ? { color: amberCellar.colors.secondary }
                              : null,
                          ]}
                        >
                          {item.value}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {notice.gradeConditions?.length ? (
                    <View style={reservationStyles.eligibilityBox}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <View {...decorativeIconAccessibility(Platform.OS)}>
                          <ShieldCheck
                            size={15}
                            color={amberCellar.colors.secondary}
                          />
                        </View>
                        <Text style={reservationStyles.infoLabel}>
                          등급 조건
                        </Text>
                      </View>
                      {notice.gradeConditions.map((condition, i) => (
                        <View key={i} style={reservationStyles.eligibilityRow}>
                          <Text style={reservationStyles.eligibilityRole}>
                            {formatReservationRole(condition.requiredRole)}
                          </Text>
                          <Text style={reservationStyles.eligibilityDate}>
                            {reservationDate(condition.applicableFrom)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </SurfaceCard>

                {related ? (
                  <AccountSection title="예약 공고 확인">
                    <Label muted>
                      신청 이력에 연결된 공고입니다. 신청 수량·상태·픽업 정보는
                      내 예약 목록에서 확인할 수 있어요.
                    </Label>
                    <NavLink href="/my-page/reservations" dismissTo>
                      내 예약 목록으로
                    </NavLink>
                  </AccountSection>
                ) : businesses.isLoading ||
                  locations.isLoading ||
                  mine.isLoading ? (
                  <Loading variant="form" label="예약 신청 정보 불러오는 중" />
                ) : (
                  <>
                    <Message
                      error={businesses.error ?? locations.error ?? mine.error}
                    />
                    <SurfaceCard style={reservationStyles.formCard}>
                      <Heading>예약 신청 정보</Heading>
                      {active ? renderApplicationFields() : null}
                      {active && notice.price != null ? (
                        <View style={reservationStyles.totalStrip}>
                          <Text style={reservationStyles.infoLabel}>
                            총 신청 금액
                          </Text>
                          <Text style={reservationStyles.totalStripValue}>
                            {quantity}병 · {money(notice.price * quantity)}
                          </Text>
                        </View>
                      ) : null}
                      <Action
                        size={active ? "regular" : "compact"}
                        title={
                          active
                            ? "예약 신청"
                            : "현재는 예약 신청 기간이 아닙니다"
                        }
                        disabled={
                          task.pending || !active || (!businessId && !pickup)
                        }
                        onPress={() =>
                          void task.run(async () => {
                            await checkWindow();
                            if (businessId)
                              await postApiBusinessesBusinessidBottlesReservationsNoticesNoticeidApplications(
                                businessId,
                                notice.id!,
                                { quantity },
                              );
                            else
                              await postApiBottlesReservationsNoticesNoticeidApplications(
                                notice.id!,
                                { quantity, userBusinessId: pickup! },
                              );
                            await refresh();
                          })
                        }
                      />
                    </SurfaceCard>
                  </>
                )}
              </View>
            </>
          )}

          {notice.description ? (
            <View style={reservationStyles.detailBody}>
              <SurfaceCard style={reservationStyles.detailCard}>
                <EditorialEyebrow>RELEASE NOTES</EditorialEyebrow>
                <Heading>상세 안내</Heading>
                <RichContent html={notice.description} />
              </SurfaceCard>
            </View>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}
