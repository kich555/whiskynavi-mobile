import { AccountSection, accountUI } from "@/components/native/account";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { EmptyState } from "@/components/native/empty-state";
import { statusLabel } from "@/lib/status-label";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Pencil,
  ShieldCheck,
  Store,
  Trash2,
} from "lucide-react-native";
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
  Badge,
  EditorialEyebrow,
  Sheet,
  SurfaceCard,
  SurfaceLink,
  Gallery,
  Photo,
  Heading,
  Label,
  Loading,
  Message,
  NavLink,
  InfiniteList,
  Quantity,
  RequireAuth,
  LoginNotice,
  Screen,
  confirmAction,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import { RichContent } from "@/components/native/rich-content";
import { useSession } from "@/lib/providers";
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
  return (
    <InfiniteList
      skeleton={<Loading variant="cards" columns={fontScale > 1.3 ? 1 : 2} />}
      hideTitle
      rowGap={0}
      endText=""
      title="위스키 예약"
      emptyContent={
        <EmptyState
          kind="reservation"
          title="진행 중인 예약이 없어요"
          description="현재 신청할 수 있는 예약 상품이 없습니다."
        />
      }
      {...query.feed}
      columns={fontScale > 1.3 ? 1 : 2}
      columnGap={14}
      header={
        <View style={reservationStyles.listHeader}>
          <EditorialEyebrow>BOTTLE RESERVATIONS</EditorialEyebrow>
          <Text
            accessibilityRole="header"
            style={[styles.heading, { fontSize: 22, lineHeight: 30 }]}
          >
            현재 진행 중인 예약
          </Text>
        </View>
      }
      footer={
        <View style={{ gap: 16, marginTop: 24 }}>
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
          {recent.data?.data.length ? (
            <View style={{ gap: 14 }}>
              <View style={{ gap: 4 }}>
                <EditorialEyebrow color={amberCellar.colors.outline}>
                  PAST RELEASES
                </EditorialEyebrow>
                <Heading>종료된 예약</Heading>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
                {recent.data.data.map((item) => (
                  <View
                    key={item.id}
                    style={{ width: fontScale > 1.3 ? "100%" : "47.5%" }}
                  >
                    <ReservationCard notice={item} ended />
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
    paddingTop: 12,
    paddingBottom: 10,
    gap: 4,
  },
  card: {
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  endedCard: {
    backgroundColor: "#171616",
    borderColor: "#53443830",
    opacity: 0.85,
  },
  thumbnail: {
    aspectRatio: 1,
    padding: 10,
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  endedThumbnail: {
    backgroundColor: amberCellar.colors.surfaceLow,
  },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  brand: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.outline,
  },
  name: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  bottleName: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
  },
  priceText: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  qtyText: {
    fontFamily: amberCellar.fonts.mono,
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
    fontSize: 11,
    lineHeight: 15,
  },
  detailWrap: {
    gap: 16,
  },
  heroFrame: {
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  detailCard: {
    padding: 20,
    gap: 16,
  },
  info: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: amberCellar.colors.hairline,
  },
  infoLabel: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.outline,
  },
  infoValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    textAlign: "right",
    ...tabularNums,
  },
  eligibilityBox: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    padding: 14,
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
    padding: 16,
    borderWidth: 1,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    gap: 8,
  },
  timerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  timerCountdown: {
    fontFamily: amberCellar.fonts.mono,
    fontWeight: "700",
    fontSize: 18,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
    textAlign: "right",
    ...tabularNums,
  },
  formCard: {
    padding: 20,
    gap: 14,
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
  appliedCard: {
    padding: 20,
    gap: 14,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: "#62d5f012",
    borderWidth: 1,
    borderColor: "#62d5f048",
  },
  appliedHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  appliedSummaryInset: {
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
    gap: 8,
  },
  appliedQtyText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  cancelButton: {
    minHeight: 50,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#ffb4ab14",
    borderWidth: 1,
    borderColor: "#ffb4ab55",
  },
  cancelButtonText: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.error,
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
        <Photo
          uri={notice.bottleImgUrl}
          label={notice.bottleName ?? "예약 보틀"}
          backgroundColor="transparent"
        />
      </View>
      <View style={reservationStyles.cardBody}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          <Text style={reservationStyles.brand} numberOfLines={1}>
            {notice.bottleBrand ?? "-"}
          </Text>
          <StatusBadge status={status} />
        </View>
        <Text style={reservationStyles.name} numberOfLines={2}>
          {notice.noticeName ?? "-"}
        </Text>
        <Text style={reservationStyles.bottleName} numberOfLines={1}>
          {notice.bottleName ?? "-"}
        </Text>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            marginTop: 2,
          }}
        >
          {notice.price != null ? (
            <Text style={reservationStyles.priceText}>
              {money(notice.price)}
            </Text>
          ) : null}
          {!ended && notice.availableQuantity != null ? (
            <Text style={reservationStyles.qtyText}>
              {notice.availableQuantity}병
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            reservationStyles.scheduleText,
            {
              color: ended
                ? amberCellar.colors.outline
                : amberCellar.colors.primary,
            },
          ]}
        >
          {ended ? "종료" : "마감"}: {reservationDate(notice.reservationEndAt)}
        </Text>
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View {...decorativeIconAccessibility(Platform.OS)}>
            <CalendarClock size={16} color={color.tint} />
          </View>
          <Text
            style={[
              styles.text,
              { color: color.tint, fontFamily: amberCellar.fonts.bold },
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
  return (
    <RequireAuth>
      <ReservationContent related={related} />
    </RequireAuth>
  );
}
function ReservationContent({ related }: { related: boolean }) {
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
  const { signedIn } = useSession();
  const query = useQuery({
    queryKey: ["reservation-notice", related, id],
    queryFn: async () =>
      related
        ? (await getApiBottlesReservationsApplicationsApplicationidNotice(id))
            .data
        : (await getApiBottlesReservationsNoticesNoticeid(id)).data,
    enabled: valid && signedIn,
  });
  const businesses = useQuery({
    queryKey: ["businesses"],
    queryFn: () => getApiUsersBusinessesMe(),
    enabled: signedIn && !related,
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
    enabled: signedIn && !related,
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
    enabled: signedIn && !related,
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
        <View style={{ gap: 10 }}>
          <Heading>신청 유형</Heading>
          {businesses.data.data.map((business) => (
            <Action
              key={business.businessId}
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
        <View style={{ gap: 10 }}>
          <Heading>픽업 업장</Heading>
          <Action
            secondary
            leading={<MapPin size={16} color={amberCellar.colors.secondary} />}
            title={selectedPickupLocation?.businessName ?? "픽업 업장 선택"}
            onPress={() => setPickupOpen(true)}
          />
          {selectedPickupLocation ? (
            <View style={reservationStyles.pickupAddressBox}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <MapPin size={15} color={amberCellar.colors.outline} />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontFamily: amberCellar.fonts.body,
                  fontSize: 13,
                  lineHeight: 19,
                  color: amberCellar.colors.onSurfaceVariant,
                }}
              >
                {selectedPickupLocation.pickupAddress}
              </Text>
            </View>
          ) : null}
          <Sheet
            visible={pickupOpen}
            title="픽업 업장 선택"
            onDismiss={() => setPickupOpen(false)}
          >
            <Message error={locations.error} />
            {locations.isPending ? <Loading variant="rows" /> : null}
            {locations.data?.map((location) => (
              <Action
                key={location.id}
                secondary={pickup !== location.id}
                title={`${location.businessName} · ${location.pickupAddress}`}
                onPress={() => {
                  setPickup(location.id);
                  setPickupOpen(false);
                }}
              />
            ))}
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
        <Label muted>신청 수량</Label>
        <Quantity value={quantity} onChange={setQuantity} max={max} />
      </View>
    </>
  );
  return (
    <Screen refresh={() => void query.refetch()} refreshing={query.isFetching}>
      <Message
        error={
          !valid
            ? "예약 번호가 올바르지 않습니다."
            : (query.error ?? task.error)
        }
      />
      {query.isLoading ? <Loading variant="detail" /> : null}
      {notice ? (
        <SurfaceLink
          href={related ? "/my-page/reservations" : "/reservation"}
          dismissTo
          style={[styles.row, { marginTop: 4, gap: 8 }]}
        >
          <ArrowLeft size={18} color={amberCellar.colors.outline} />
          <Text
            style={[
              styles.text,
              {
                color: amberCellar.colors.outline,
                fontFamily: amberCellar.fonts.bold,
              },
            ]}
          >
            {related ? "내 예약 목록으로" : "목록으로 돌아가기"}
          </Text>
        </SurfaceLink>
      ) : null}
      {notice ? (
        <View
          testID="reservation-detail"
          style={[
            reservationStyles.detailWrap,
            related ? accountUI.panel : null,
          ]}
        >
          <View style={reservationStyles.heroFrame}>
            <Gallery
              images={[notice.bottleImgUrl, ...(notice.imageUrls ?? [])]}
              label={notice.bottleName ?? "예약 위스키"}
              empty={
                <LinearGradient
                  colors={[
                    amberCellar.colors.surfaceHigh,
                    amberCellar.colors.surfaceLow,
                  ]}
                  style={{ aspectRatio: 1 }}
                />
              }
              surface={amberCellar.colors.surfaceContainer}
              imagePadding={24}
            />
            <View style={{ position: "absolute", top: 12, right: 12 }}>
              <StatusBadge status={existing ? "applied" : status} />
            </View>
          </View>

          <SurfaceCard style={reservationStyles.detailCard}>
            <View style={{ gap: 6 }}>
              <EditorialEyebrow>RESERVATION RELEASE</EditorialEyebrow>
              <Text
                accessibilityRole="header"
                style={[styles.heading, { fontSize: 22, lineHeight: 30 }]}
              >
                {notice.noticeName ?? "예약 상세"}
              </Text>
              <Label muted>{notice.bottleName}</Label>
            </View>

            <View>
              {buildInfoItems(notice, {
                hideAvailableQuantity: status === "closed",
                hasBusinessRole: Boolean(businessId),
              }).map((item) => (
                <View key={item.label} style={reservationStyles.info}>
                  <Text style={reservationStyles.infoLabel}>{item.label}</Text>
                  <Text
                    style={[
                      reservationStyles.infoValue,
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
                  style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
                >
                  <View {...decorativeIconAccessibility(Platform.OS)}>
                    <ShieldCheck
                      size={15}
                      color={amberCellar.colors.secondary}
                    />
                  </View>
                  <Text style={reservationStyles.infoLabel}>예약 조건</Text>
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

            <ReservationTimer
              notice={notice}
              status={existing ? "applied" : status}
              now={now}
            />
          </SurfaceCard>

          {related ? (
            <AccountSection title="예약 공고 확인">
              <Label muted>
                신청 이력에 연결된 공고입니다. 신청 수량·상태·픽업 정보는 내
                예약 목록에서 확인할 수 있어요.
              </Label>
              <NavLink href="/my-page/reservations" dismissTo>
                내 예약 목록으로
              </NavLink>
            </AccountSection>
          ) : businesses.isLoading || locations.isLoading || mine.isLoading ? (
            <Loading variant="form" label="예약 신청 정보 불러오는 중" />
          ) : (
            <>
              <Message
                error={businesses.error ?? locations.error ?? mine.error}
              />
              {existing ? (
                <View style={reservationStyles.appliedCard}>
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
                          size={20}
                          color={amberCellar.colors.tertiary}
                        />
                      </View>
                      <EditorialEyebrow color={amberCellar.colors.tertiary}>
                        APPLICATION CONFIRMED
                      </EditorialEyebrow>
                    </View>
                    <Badge label="예약신청완료" tone="tertiary" />
                  </View>

                  <View style={reservationStyles.appliedSummaryInset}>
                    <Text style={reservationStyles.appliedQtyText}>
                      신청 수량 {existing.quantity}병 ·{" "}
                      {statusLabel(existing.status)}
                    </Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "flex-start",
                        gap: 6,
                      }}
                    >
                      <View {...decorativeIconAccessibility(Platform.OS)}>
                        <MapPin size={15} color={amberCellar.colors.outline} />
                      </View>
                      <Text
                        style={{
                          flex: 1,
                          fontFamily: amberCellar.fonts.body,
                          fontSize: 13,
                          lineHeight: 19,
                          color: amberCellar.colors.onSurfaceVariant,
                        }}
                      >
                        {existing.pickupBusinessName} · {existing.pickupAddress}
                      </Text>
                    </View>
                  </View>

                  {editing && active ? (
                    <SurfaceCard style={reservationStyles.formCard}>
                      <EditorialEyebrow>EDIT APPLICATION</EditorialEyebrow>
                      {renderApplicationFields()}
                    </SurfaceCard>
                  ) : null}

                  {editing ? (
                    <View style={{ gap: 10 }}>
                      <Action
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
                      <Action
                        secondary
                        title="수정 닫기"
                        onPress={() => setEditing(false)}
                      />
                    </View>
                  ) : (
                    <Action
                      secondary
                      leading={
                        <Pencil
                          size={16}
                          color={amberCellar.colors.onSurface}
                        />
                      }
                      title="예약 정보 수정"
                      disabled={task.pending || !active}
                      onPress={() => {
                        setQuantity(existing.quantity ?? 1);
                        setPickup(existing.pickupUserBusinessId);
                        setEditing(true);
                      }}
                    />
                  )}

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
                </View>
              ) : (
                <SurfaceCard style={reservationStyles.formCard}>
                  <View style={{ gap: 4 }}>
                    <EditorialEyebrow>PRE-APPLICATION</EditorialEyebrow>
                    <Heading>예약 신청 정보</Heading>
                  </View>
                  {active ? renderApplicationFields() : null}
                  <Action
                    title={
                      active ? "예약 신청" : "현재는 예약 신청 기간이 아닙니다"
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
              )}
            </>
          )}

          {notice.description ? (
            <SurfaceCard style={reservationStyles.detailCard}>
              <EditorialEyebrow>RELEASE NOTES</EditorialEyebrow>
              <Heading>상세 안내</Heading>
              <RichContent html={notice.description} />
            </SurfaceCard>
          ) : null}
        </View>
      ) : null}
      <NavLink href="/reservation">예약 목록</NavLink>
    </Screen>
  );
}
