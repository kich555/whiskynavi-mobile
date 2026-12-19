import {
  AnimatedDisclosure,
  DisclosureIndicator,
} from "@/components/native/disclosure";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { EmptyState } from "@/components/native/empty-state";
import { useInfiniteFeed } from "@/lib/infinite-feed";
import { statusLabel } from "@/lib/status-label";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  getApiUsersMe,
  putApiUsersMeNickname,
  putApiUsersMeEmail,
  postApiUsersMeEmailVerificationSend,
  postApiUsersMeEmailVerificationVerify,
  putApiUsersMeAgreements,
  putApiAuthChangePassword,
  getApiUsersBusinessesApplicationsMeOverview,
  postApiUsersBusinessesApplicationsApplicationidCancel,
  getPostApiUsersBusinessesApplicationsUrl,
  getApiInquiries,
  getApiInquiriesInquiryid,
  postApiInquiries,
  postApiInquiriesInquiryidMessages,
  deleteApiInquiriesInquiryid,
  getApiBottlesReservationsApplicationsMe,
  type AuthResponse,
  type UserSelfResponse,
} from "@/apis/generated/api";
import { customFetch } from "@/apis/mutator";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import {
  Action,
  Badge,
  EditorialEyebrow,
  Field,
  FilterChip,
  Heading,
  InfiniteList,
  Label,
  Loading,
  LoginNotice,
  Message,
  NavLink,
  Photo,
  RequireAuth,
  Screen,
  SurfaceCard,
  SurfaceLink,
  Toggle,
  confirmAction,
  date,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Crown,
  FileCheck2,
  FileText,
  Info,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  PackageSearch,
  Pencil,
  Send,
  ShieldCheck,
  Ticket,
  Upload,
  UserRound,
} from "lucide-react-native";
import {
  AccountSection,
  HistoryCard,
  StatusPill,
  type StatusTone,
  accountUI,
} from "@/components/native/account";

import { Editor } from "@/components/native/editor";
import { RichContent } from "@/components/native/rich-content";
import { useSession } from "@/lib/providers";
import { session } from "@/lib/session";
import { storage } from "@/lib/storage";
import { OrdersList } from "@/features/orders/screens";
import { FAQ_DATA, MEMBERSHIP_INFO, MEMBERSHIP_ROLE } from "./constants";

export const accountSections = {
  profile: "내 정보 관리",
  orders: "주문 내역",
  reservations: "내 예약 신청",
  membership: "나의 멤버십",
  business: "사업자 등록",
  faq: "고객 지원",
} as const;
export type AccountSectionName = keyof typeof accountSections;

function isAccountSection(value?: string): value is AccountSectionName {
  return value !== undefined && Object.hasOwn(accountSections, value);
}

const BUSINESS_ROLES = new Set([
  "ROLE_BUSINESS",
  "ROLE_PICK_UP_BUSINESS",
  "ROLE_TRAILNTALE_BUSINESS",
  "ROLE_COMMUNITY_BUSINESS",
]);

function reservationTone(status?: string): StatusTone {
  switch (status) {
    case "CONFIRMED":
    case "PAYMENT_COMPLETED":
    case "RECEIVED":
      return "positive";
    case "APPLIED":
    case "WAITING_PICKUP":
      return "warning";
    case "CANCELLED":
    case "CANCELED":
    case "REJECTED":
      return "danger";
    default:
      return "neutral";
  }
}

function businessStatusTone(status?: string): StatusTone {
  switch (status) {
    case "APPROVED":
      return "positive";
    case "PENDING":
      return "warning";
    case "REJECTED":
    case "CANCELED":
    case "CANCELLED":
      return "danger";
    default:
      return "neutral";
  }
}

function inquiryStatusMeta(status?: string): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case "WAITING":
    case "OPEN":
      return { label: "답변 대기", tone: "warning" };
    case "ANSWERED":
      return { label: "답변 완료", tone: "positive" };
    case "CLOSED":
      return { label: "종료", tone: "neutral" };
    default:
      return { label: statusLabel(status), tone: "neutral" };
  }
}

export function MyPageScreen() {
  const { ready, signedIn } = useSession();
  if (!ready) {
    return (
      <Screen>
        <Loading variant="account" label="로그인 정보 확인 중" />
      </Screen>
    );
  }
  if (!signedIn) {
    return (
      <Screen>
        <LoginNotice description="주문·예약 내역과 멤버십 혜택을 확인하려면 로그인해 주세요." />
        <View
          style={{ width: "100%", maxWidth: 480, alignSelf: "center", gap: 12 }}
        >
          <EditorialEyebrow>GUEST UTILITIES</EditorialEyebrow>
          <View style={accountStyles.group}>
            <SurfaceLink
              href="/orders/guest"
              style={accountStyles.row}
              accessibilityLabel="비회원 주문 조회"
            >
              <View
                style={accountStyles.rowIconBox}
                aria-hidden
                accessibilityElementsHidden
              >
                <PackageSearch size={17} color={amberCellar.colors.secondary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={accountStyles.rowLabel}>비회원 주문 조회</Text>
                <Text style={accountStyles.meta}>
                  주문번호와 조회 코드로 확인
                </Text>
              </View>
              <ChevronRight
                size={17}
                color={amberCellar.colors.outline}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </SurfaceLink>
            <SurfaceLink
              href="/about"
              style={accountStyles.row}
              accessibilityLabel="위스키내비 브랜드 소개"
            >
              <View
                style={accountStyles.rowIconBox}
                aria-hidden
                accessibilityElementsHidden
              >
                <Info size={17} color={amberCellar.colors.outline} />
              </View>
              <Text style={[accountStyles.rowLabel, { flex: 1 }]}>
                브랜드 소개
              </Text>
              <ChevronRight
                size={17}
                color={amberCellar.colors.outline}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </SurfaceLink>
            <SurfaceLink
              href="/terms"
              style={[accountStyles.row, accountStyles.rowLast]}
              accessibilityLabel="이용약관"
            >
              <View
                style={accountStyles.rowIconBox}
                aria-hidden
                accessibilityElementsHidden
              >
                <FileText size={17} color={amberCellar.colors.outline} />
              </View>
              <Text style={[accountStyles.rowLabel, { flex: 1 }]}>
                이용약관
              </Text>
              <ChevronRight
                size={17}
                color={amberCellar.colors.outline}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </SurfaceLink>
          </View>
        </View>
      </Screen>
    );
  }
  return <MyPageEntry />;
}

function MyPageEntry() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  useEffect(() => {
    if (!isAccountSection(tab)) return;
    // Preserve legacy links while keeping the overview underneath the child.
    router.setParams({ tab: undefined });
    router.push(`/my-page/${tab}`);
  }, [tab]);
  return <MyPage selected="overview" />;
}

export function AccountDetailScreen({
  section,
}: {
  section: AccountSectionName;
}) {
  return (
    <RequireAuth>
      <MyPage selected={section} />
    </RequireAuth>
  );
}

function MyPage({ selected }: { selected: AccountSectionName | "overview" }) {
  const openSection = (value: AccountSectionName) =>
    router.push(`/my-page/${value}`);
  const query = useQuery({
    queryKey: ["me"],
    queryFn: () => getApiUsersMe(),
    enabled: ["overview", "profile", "membership"].includes(selected),
  });
  if (selected === "orders" || selected === "reservations")
    return (
      <View style={{ flex: 1, backgroundColor: amberCellar.colors.surface }}>
        {Platform.OS === "web" ? <AccountBack /> : null}
        {selected === "orders" ? <OrdersList /> : <MyReservations />}
      </View>
    );
  return (
    <Screen
      title={selected === "overview" ? "마이페이지" : undefined}
      refresh={() => void query.refetch()}
      refreshing={query.isFetching}
    >
      {selected !== "overview" && Platform.OS === "web" ? (
        <AccountBack />
      ) : null}
      {selected !== "overview" ? (
        <View style={{ gap: 6 }}>
          {selected === "profile" ? (
            <EditorialEyebrow>ACCOUNT PROFILE</EditorialEyebrow>
          ) : selected === "membership" ? (
            <EditorialEyebrow>CELLAR MEMBERSHIP</EditorialEyebrow>
          ) : selected === "business" ? (
            <EditorialEyebrow>BUSINESS PARTNER</EditorialEyebrow>
          ) : selected === "faq" ? (
            <EditorialEyebrow>SUPPORT & FAQ</EditorialEyebrow>
          ) : null}
          <Text accessibilityRole="header" style={styles.title}>
            {accountSections[selected as AccountSectionName]}
          </Text>
        </View>
      ) : null}
      <Message error={query.error} />
      {query.isLoading ? (
        <Loading variant={selected === "profile" ? "form" : "account"} />
      ) : null}
      {query.data ? (
        <>
          {selected === "overview" ? (
            <MemberIdentityCard user={query.data.data} />
          ) : null}
          {selected === "overview" ? (
            <AccountOverview onChange={openSection} />
          ) : null}
          {selected === "profile" ? (
            <ProfileForm key={query.data.data.id} user={query.data.data} />
          ) : selected === "membership" ? (
            <MembershipCards user={query.data.data} />
          ) : null}
        </>
      ) : null}
      {selected === "business" ? <BusinessSection /> : null}
      {selected === "faq" ? <FaqSection /> : null}
      {selected === "overview" ? (
        <View style={{ paddingTop: 4 }}>
          <Action
            secondary
            size="compact"
            leading={<LogOut size={16} color={amberCellar.colors.outline} />}
            title="로그아웃"
            onPress={() =>
              confirmAction(
                "로그아웃",
                "이 기기에서 로그아웃하시겠습니까?",
                () => {
                  void storage
                    .remove("wn.cart")
                    .then(() => session.set(null))
                    .then(() => router.replace("/"));
                },
              )
            }
          />
        </View>
      ) : null}
    </Screen>
  );
}

function MemberIdentityCard({ user }: { user: UserSelfResponse }) {
  const roles = user.roles ?? [];
  const hasNavi = roles.includes(MEMBERSHIP_ROLE.NAVI);
  const hasTales = roles.includes(MEMBERSHIP_ROLE.TALES);
  const hasBusiness = roles.some((role) => BUSINESS_ROLES.has(role));

  return (
    <View style={accountStyles.identity}>
      <LinearGradient
        pointerEvents="none"
        colors={["#e0c29112", "#1c1b1b00"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ gap: 14 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <EditorialEyebrow>CELLAR MEMBER</EditorialEyebrow>
          {hasBusiness ? <Badge label="사업자 회원" tone="tertiary" /> : null}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={accountStyles.avatar}
            accessibilityElementsHidden
            aria-hidden
          >
            <UserRound
              size={24}
              color={amberCellar.colors.secondary}
              strokeWidth={1.75}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Heading>{user.username ?? user.name}님</Heading>
            <Text style={accountStyles.emailMeta}>{user.email}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {hasNavi ? (
            <Badge label={MEMBERSHIP_INFO.navi.name} tone="secondary" />
          ) : null}
          {hasTales ? (
            <Badge label={MEMBERSHIP_INFO.tales.name} tone="primary" />
          ) : null}
          {!hasNavi && !hasTales && !hasBusiness ? (
            <Badge label="일반 회원" tone="neutral" />
          ) : null}
        </View>
      </View>
    </View>
  );
}

function AccountBack() {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="마이페이지로 돌아가기"
      onPress={() => router.dismissTo("/my-page")}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: 12,
        flexDirection: "row",
        gap: 8,
        alignItems: "center",
        alignSelf: "flex-start",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: focused ? amberCellar.colors.primary : "transparent",
        backgroundColor: pressed
          ? amberCellar.colors.surfaceHigh
          : "transparent",
      })}
    >
      <ArrowLeft
        size={18}
        color={amberCellar.colors.secondary}
        {...decorativeIconAccessibility(Platform.OS)}
      />
      <Text style={accountStyles.rowLabel}>마이페이지</Text>
    </Pressable>
  );
}

function MembershipCards({ user }: { user: UserSelfResponse }) {
  return (
    <View style={{ gap: 20 }}>
      <Label muted>가입 상태와 멤버십별 혜택을 확인하세요.</Label>
      {(["navi", "tales"] as const).map((key) => {
        const info = MEMBERSHIP_INFO[key];
        const joined = Boolean(
          user.roles?.includes(
            key === "navi" ? MEMBERSHIP_ROLE.NAVI : MEMBERSHIP_ROLE.TALES,
          ),
        );
        return (
          <View
            key={key}
            style={[
              accountStyles.membershipCard,
              joined ? accountStyles.membershipCardJoined : null,
            ]}
          >
            {joined ? (
              <LinearGradient
                pointerEvents="none"
                colors={["#e0c29118", "#1c1b1b00"]}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  flex: 1,
                }}
              >
                <View
                  style={[
                    accountStyles.membershipIconRing,
                    joined ? accountStyles.membershipIconRingJoined : null,
                  ]}
                  aria-hidden
                  accessibilityElementsHidden
                >
                  <Crown
                    size={20}
                    color={
                      joined
                        ? amberCellar.colors.secondary
                        : amberCellar.colors.outline
                    }
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <EditorialEyebrow
                    color={
                      joined
                        ? amberCellar.colors.secondary
                        : amberCellar.colors.outline
                    }
                  >
                    {info.subtitle}
                  </EditorialEyebrow>
                  <Text
                    accessibilityRole="header"
                    style={accountStyles.membershipTitle}
                  >
                    {info.name}
                  </Text>
                </View>
              </View>
              <StatusPill
                label={joined ? "가입됨" : "미가입"}
                tone={joined ? "positive" : "neutral"}
              />
            </View>

            <View style={accountUI.divider} />

            <View style={{ gap: 10 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text style={accountUI.caption}>멤버십 혜택</Text>
                <Text
                  style={[
                    accountUI.monoMeta,
                    {
                      color: joined
                        ? amberCellar.colors.secondary
                        : amberCellar.colors.outline,
                    },
                  ]}
                >
                  {info.badgeLabel}
                </Text>
              </View>
              {info.benefits.map((benefit) => (
                <View
                  key={benefit}
                  style={{
                    flexDirection: "row",
                    gap: 10,
                    alignItems: "flex-start",
                  }}
                >
                  <Check
                    size={16}
                    color={
                      joined
                        ? amberCellar.colors.secondary
                        : amberCellar.colors.outline
                    }
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                  <Text
                    style={[
                      accountUI.body,
                      {
                        flex: 1,
                        color: joined
                          ? amberCellar.colors.onSurface
                          : amberCellar.colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {benefit}
                  </Text>
                </View>
              ))}
            </View>

            {!joined ? (
              <View style={accountStyles.membershipJoinHint}>
                <Text style={accountStyles.membershipJoinHintText}>
                  {info.joinMessage.replace(/\n/g, " ")}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}

      <SurfaceCard elevated style={{ padding: 16, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Info
            size={15}
            color={amberCellar.colors.secondary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <Text style={accountStyles.noticeHeading}>멤버십 안내</Text>
        </View>
        {MEMBERSHIP_INFO.notice.map((line) => (
          <Text key={line} style={accountUI.caption}>
            • {line}
          </Text>
        ))}
      </SurfaceCard>

      <SurfaceLink
        href="/my-page/inquiries/new"
        accessibilityLabel="멤버십 관련 문의"
        style={accountStyles.supportBanner}
      >
        <View
          style={accountStyles.rowIconBox}
          aria-hidden
          accessibilityElementsHidden
        >
          <MessageCircle size={18} color={amberCellar.colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={accountStyles.rowLabel}>멤버십 관련 문의</Text>
          <Text style={accountStyles.meta}>
            가입 조건 및 혜택에 대해 1:1 문의하기
          </Text>
        </View>
        <ChevronRight
          size={18}
          color={amberCellar.colors.outline}
          {...decorativeIconAccessibility(Platform.OS)}
        />
      </SurfaceLink>
    </View>
  );
}

const FAQ_CATEGORIES = [
  { key: "ALL", label: "전체" },
  { key: "ORDER", label: "주문 · 예약", keyword: "주문" },
  { key: "DELIVERY", label: "배송", keyword: "배송" },
  { key: "MEMBERSHIP", label: "멤버십", keyword: "멤버십" },
  { key: "EXCHANGE", label: "교환", keyword: "교환" },
] as const;

function FaqSection() {
  const [category, setCategory] =
    useState<(typeof FAQ_CATEGORIES)[number]["key"]>("ALL");
  const filtered =
    category === "ALL"
      ? FAQ_DATA
      : FAQ_DATA.filter((item) => {
          const matched = FAQ_CATEGORIES.find((c) => c.key === category);
          return matched && "keyword" in matched
            ? item.question.includes(matched.keyword) ||
                item.answer.includes(matched.keyword)
            : true;
        });

  return (
    <View style={{ gap: 16 }}>
      <Label muted>궁금한 내용을 선택하면 답변을 확인할 수 있어요.</Label>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {FAQ_CATEGORIES.map((item) => (
          <FilterChip
            key={item.key}
            label={item.label}
            selected={category === item.key}
            onPress={() => setCategory(item.key)}
          />
        ))}
      </ScrollView>
      <View style={{ gap: 12 }}>
        {filtered.map((faq) => (
          <FaqItem
            key={faq.question}
            question={faq.question}
            answer={faq.answer}
          />
        ))}
      </View>
      <SurfaceLink
        href="/my-page/inquiries/new"
        accessibilityLabel="1:1 문의하기"
        style={accountStyles.supportBanner}
      >
        <View
          style={accountStyles.supportIconRing}
          aria-hidden
          accessibilityElementsHidden
        >
          <MessageCircle size={19} color={amberCellar.colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={accountStyles.rowLabel}>
            원하시는 답변을 찾지 못하셨나요?
          </Text>
          <Text style={accountStyles.meta}>
            1:1 문의를 남겨주시면 위스키내비 팀이 빠르게 답변해 드립니다.
          </Text>
        </View>
        <View style={accountStyles.supportPill}>
          <Text style={accountStyles.supportPillText}>1:1 문의하기</Text>
        </View>
      </SurfaceLink>
    </View>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View
      style={[
        accountUI.panel,
        {
          padding: 0,
          gap: 0,
          overflow: "hidden",
          borderColor: open ? "#d98a3c55" : "#53443848",
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={question}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 62,
          paddingHorizontal: 16,
          paddingVertical: 14,
          flexDirection: "row",
          gap: 12,
          alignItems: "center",
          backgroundColor: pressed
            ? amberCellar.colors.surfaceHigh
            : "transparent",
        })}
      >
        <View
          style={accountStyles.faqQBadge}
          aria-hidden
          accessibilityElementsHidden
        >
          <Text style={accountStyles.faqQText}>Q</Text>
        </View>
        <Text style={[accountUI.body, { flex: 1 }]}>{question}</Text>
        <DisclosureIndicator expanded={open}>
          <ChevronDown
            size={18}
            color={
              open ? amberCellar.colors.primary : amberCellar.colors.outline
            }
            {...decorativeIconAccessibility(Platform.OS)}
          />
        </DisclosureIndicator>
      </Pressable>
      <AnimatedDisclosure expanded={open}>
        <View style={accountStyles.faqAnswerBox}>
          <Text style={accountStyles.faqAnswerText}>{answer}</Text>
        </View>
      </AnimatedDisclosure>
    </View>
  );
}

function AccountOverview({
  onChange,
}: {
  onChange: (value: AccountSectionName) => void;
}) {
  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <EditorialEyebrow>SHOPPING & RESERVATIONS</EditorialEyebrow>
          <Heading>쇼핑 · 예약</Heading>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <AccountShortcut
            label="주문 내역"
            icon={<Package size={21} color={amberCellar.colors.primary} />}
            onPress={() => onChange("orders")}
          />
          <AccountShortcut
            label="예약 내역"
            icon={
              <CalendarDays size={21} color={amberCellar.colors.secondary} />
            }
            onPress={() => onChange("reservations")}
          />
          <SurfaceLink
            href="/my-page/ticket-orders"
            style={accountStyles.shortcut}
            accessibilityLabel="내 이용권 주문"
          >
            <View
              style={accountStyles.shortcutIconRing}
              aria-hidden
              accessibilityElementsHidden
            >
              <Ticket
                size={21}
                color={amberCellar.colors.tertiary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <Text style={accountStyles.shortcutLabel}>이용권 주문</Text>
          </SurfaceLink>
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <EditorialEyebrow>ACCOUNT & BUSINESS</EditorialEyebrow>
          <Heading>계정 · 사업자</Heading>
        </View>
        <View style={accountStyles.group}>
          <AccountRow
            label="내 정보 수정"
            detail="닉네임 · 이메일 · 비밀번호"
            icon={<Pencil size={17} color={amberCellar.colors.primary} />}
            onPress={() => onChange("profile")}
          />
          <AccountRow
            label="나의 멤버십"
            detail="NAVI · TALES"
            icon={<Crown size={17} color={amberCellar.colors.secondary} />}
            onPress={() => onChange("membership")}
          />
          <AccountRow
            label="사업자 등록"
            detail="신청 및 진행 현황"
            icon={<Building2 size={17} color={amberCellar.colors.tertiary} />}
            onPress={() => onChange("business")}
            last
          />
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <EditorialEyebrow>CONCIERGE & SUPPORT</EditorialEyebrow>
          <Heading>고객 지원</Heading>
        </View>
        <View style={accountStyles.group}>
          <AccountRow
            label="자주 묻는 질문"
            icon={<CircleHelp size={17} color={amberCellar.colors.secondary} />}
            onPress={() => onChange("faq")}
          />
          <SurfaceLink
            href="/my-page/inquiries"
            style={[accountStyles.row, accountStyles.rowLast]}
            accessibilityLabel="1:1 문의"
          >
            <View
              style={accountStyles.rowIconBox}
              aria-hidden
              accessibilityElementsHidden
            >
              <MessageCircle
                size={17}
                color={amberCellar.colors.primary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </View>
            <Text style={[accountStyles.rowLabel, { flex: 1 }]}>1:1 문의</Text>
            <ChevronRight
              size={17}
              color={amberCellar.colors.outline}
              {...decorativeIconAccessibility(Platform.OS)}
            />
          </SurfaceLink>
        </View>
      </View>
    </View>
  );
}

function AccountShortcut({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        accountStyles.shortcut,
        {
          backgroundColor: pressed
            ? amberCellar.colors.surfaceHigh
            : amberCellar.colors.surfaceLow,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View
        style={accountStyles.shortcutIconRing}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      <Text style={accountStyles.shortcutLabel}>{label}</Text>
    </Pressable>
  );
}

function AccountRow({
  label,
  detail,
  icon,
  onPress,
  last = false,
}: {
  label: string;
  detail?: string;
  icon: ReactNode;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        accountStyles.row,
        last ? accountStyles.rowLast : null,
        {
          backgroundColor: pressed
            ? amberCellar.colors.surfaceHigh
            : "transparent",
        },
      ]}
    >
      <View
        style={accountStyles.rowIconBox}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={accountStyles.rowLabel}>{label}</Text>
        {detail ? <Text style={accountStyles.meta}>{detail}</Text> : null}
      </View>
      <ChevronRight
        size={17}
        color={amberCellar.colors.outline}
        {...decorativeIconAccessibility(Platform.OS)}
      />
    </Pressable>
  );
}

function ProfileForm({ user }: { user: UserSelfResponse }) {
  const [nickname, setNickname] = useState(user.username ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState("");
  const [verified, setVerified] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [agreements, setAgreements] = useState({
    marketingAgree: Boolean(user.marketingAgree),
    emailAgree: Boolean(user.emailAgree),
    smsAgree: Boolean(user.smsAgree),
    snsAgree: Boolean(user.snsAgree),
  });
  const task = useTask();
  const client = useQueryClient();
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["me"] });
    setNotice("변경사항을 저장했습니다.");
  };
  const updateTokens = async (data: AuthResponse) => {
    if (data.accessToken && data.refreshToken)
      await session.set(
        { accessToken: data.accessToken, refreshToken: data.refreshToken },
        "refresh",
      );
  };
  const emailVerified = Boolean(verified && verified === email);

  return (
    <View style={{ gap: 20 }}>
      {notice ? (
        <View style={accountStyles.tealNoticeBanner}>
          <CheckCircle2
            size={18}
            color={amberCellar.colors.tertiary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <Text style={accountStyles.tealNoticeText}>{notice}</Text>
        </View>
      ) : null}

      <AccountSection
        title="닉네임"
        subtitle="커뮤니티에 표시되는 이름입니다."
        icon={<Pencil size={17} color={amberCellar.colors.primary} />}
      >
        <Field label="닉네임" value={nickname} onChangeText={setNickname} />
        <Action
          size="compact"
          secondary
          title="닉네임 저장"
          disabled={task.pending || !/^[가-힣A-Za-z0-9]{2,16}$/.test(nickname)}
          onPress={() =>
            void task.run(async () => {
              await updateTokens(
                (await putApiUsersMeNickname({ nickname })).data,
              );
              await refresh();
            })
          }
        />
      </AccountSection>

      <AccountSection
        title="이메일"
        subtitle="인증을 완료한 이메일로 변경할 수 있어요."
        icon={<Mail size={17} color={amberCellar.colors.primary} />}
        trailing={
          <Badge
            label={emailVerified ? "새 이메일 인증됨" : "인증됨"}
            tone="tertiary"
          />
        }
      >
        <Field
          label="변경할 이메일"
          keyboardType="email-address"
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            setSent("");
            setVerified("");
          }}
        />
        <Action
          size="compact"
          secondary
          title="이메일 인증코드 발송"
          disabled={task.pending || !email || email === user.email}
          onPress={() =>
            void task.run(async () => {
              await postApiUsersMeEmailVerificationSend({ email });
              setSent(email);
            })
          }
        />
        {sent === email && sent ? (
          <View style={accountStyles.insetBox}>
            <Field label="인증코드" value={code} onChangeText={setCode} />
            <Action
              size="compact"
              secondary
              title="인증코드 확인"
              disabled={task.pending || !code}
              onPress={() =>
                void task.run(async () => {
                  await postApiUsersMeEmailVerificationVerify({ email, code });
                  setVerified(email);
                })
              }
            />
          </View>
        ) : null}
        <Action
          size="compact"
          secondary
          title="이메일 변경 저장"
          disabled={task.pending || !verified || verified !== email}
          onPress={() =>
            void task.run(async () => {
              await updateTokens(
                (await putApiUsersMeEmail({ newEmail: email })).data,
              );
              await refresh();
            })
          }
        />
      </AccountSection>

      <AccountSection
        title="비밀번호 변경"
        subtitle="6자 이상의 안전한 비밀번호를 설정해 주세요."
        icon={<LockKeyhole size={17} color={amberCellar.colors.primary} />}
      >
        <Field
          label="현재 비밀번호"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
        />
        <Field
          label="새 비밀번호"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
        />
        <Field
          label="새 비밀번호 확인"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
        />
        <Action
          secondary
          title="비밀번호 변경"
          disabled={
            task.pending ||
            !currentPassword ||
            newPassword.length < 6 ||
            newPassword !== confirm
          }
          onPress={() =>
            void task.run(async () => {
              await putApiAuthChangePassword({ currentPassword, newPassword });
              setCurrentPassword("");
              setNewPassword("");
              setConfirm("");
              setNotice("비밀번호를 변경했습니다.");
            })
          }
        />
      </AccountSection>

      <AccountSection
        title="수신 동의 설정"
        subtitle="신제품 예약 오픈 및 이벤트 안내를 받아보세요."
        icon={<Bell size={17} color={amberCellar.colors.primary} />}
      >
        {Object.entries({
          marketingAgree: "마케팅 정보",
          emailAgree: "이메일",
          smsAgree: "SMS",
          snsAgree: "SNS",
        }).map(([key, label]) => (
          <Toggle
            key={key}
            label={label}
            value={agreements[key as keyof typeof agreements]}
            onChange={(value) => setAgreements({ ...agreements, [key]: value })}
          />
        ))}
        <Action
          secondary
          title="수신 동의 저장"
          disabled={task.pending}
          onPress={() =>
            void task.run(async () => {
              await putApiUsersMeAgreements(agreements);
              await refresh();
            })
          }
        />
      </AccountSection>

      <Message error={task.error} />
    </View>
  );
}

function MyReservations() {
  const query = useInfiniteFeed({
    queryKey: ["my-reservations", "history"],
    queryFn: async (page) =>
      (await getApiBottlesReservationsApplicationsMe({ page, size: 20 })).data,
  });

  const items = query.feed.items;
  const confirmedCount = items.filter((item) =>
    ["CONFIRMED", "PAYMENT_COMPLETED", "RECEIVED"].includes(item.status ?? ""),
  ).length;
  const appliedCount = items.filter((item) =>
    ["APPLIED", "WAITING_PICKUP"].includes(item.status ?? ""),
  ).length;

  return (
    <InfiniteList
      title="내 예약 신청"
      {...query.feed}
      compact
      header={
        <View style={{ gap: 14 }}>
          <View style={{ gap: 4 }}>
            <EditorialEyebrow>CELLAR RESERVATIONS</EditorialEyebrow>
            <Label muted>신청한 예약과 픽업 정보를 확인하세요.</Label>
          </View>
          {items.length > 0 ? (
            <View style={accountStyles.summaryStrip}>
              <View style={accountStyles.summaryCell}>
                <Text style={accountStyles.summaryLabel}>신청 내역</Text>
                <Text style={accountStyles.summaryValue}>{items.length}건</Text>
              </View>
              <View style={accountStyles.summaryDivider} />
              <View style={accountStyles.summaryCell}>
                <Text style={accountStyles.summaryLabel}>진행 중</Text>
                <Text
                  style={[
                    accountStyles.summaryValue,
                    { color: amberCellar.colors.primary },
                  ]}
                >
                  {appliedCount}건
                </Text>
              </View>
              <View style={accountStyles.summaryDivider} />
              <View style={accountStyles.summaryCell}>
                <Text style={accountStyles.summaryLabel}>확정 · 완료</Text>
                <Text
                  style={[
                    accountStyles.summaryValue,
                    { color: amberCellar.colors.tertiary },
                  ]}
                >
                  {confirmedCount}건
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      }
      emptyContent={
        <EmptyState
          kind="reservation"
          title="아직 예약 신청 내역이 없어요"
          description="진행 중인 보틀 예약 공고에서 원하는 보틀을 신청해 보세요."
        />
      }
      renderItem={(item) => (
        <HistoryCard
          href={`/my-page/reservations/${item.id}`}
          title={item.noticeName ?? item.bottleName ?? "예약 내역"}
          eyebrow={
            item.createdAt
              ? `예약 #${item.id} · ${date(item.createdAt)}`
              : `예약 #${item.id}`
          }
          badge={
            <StatusPill
              label={statusLabel(item.status)}
              tone={reservationTone(item.status)}
            />
          }
          thumbnail={
            <View style={accountStyles.bottleThumb}>
              {item.bottleImgUrl ? (
                <Photo
                  uri={item.bottleImgUrl}
                  label={item.bottleName ?? item.noticeName ?? "예약 보틀"}
                  backgroundColor="transparent"
                  fill
                />
              ) : (
                <CalendarDays
                  size={20}
                  color={amberCellar.colors.outline}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              )}
            </View>
          }
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <Text style={accountUI.body}>
              {item.quantity}병 신청
              {item.confirmedQuantity != null
                ? ` · 확정 ${item.confirmedQuantity}병`
                : ""}
            </Text>
            {item.totalPrice != null ? (
              <Text style={accountStyles.reservationPrice}>
                {money(item.totalPrice)}
              </Text>
            ) : null}
          </View>
          <View style={accountUI.divider} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <MapPin
              size={14}
              color={amberCellar.colors.secondary}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={[accountUI.caption, { flex: 1 }]}>
              {[item.pickupBusinessName, item.pickupAddress]
                .filter(Boolean)
                .join(" · ") || "픽업 정보 확인"}
            </Text>
          </View>
        </HistoryCard>
      )}
    />
  );
}

function BusinessSection() {
  const query = useQuery({
    queryKey: ["business-applications"],
    queryFn: () => getApiUsersBusinessesApplicationsMeOverview(),
  });
  const task = useTask();
  const [form, setForm] = useState({
    businessName: "",
    pickupAddress: "",
    contact: "",
    taxInvoiceEmail: "",
    businessRegistrationNumber: "",
    openingDate: "",
    representativeName: "",
  });
  const [document, setDocument] =
    useState<DocumentPicker.DocumentPickerAsset>();
  if (query.isLoading)
    return <Loading variant="form" label="사업자 신청 정보 불러오는 중" />;

  const applications = query.data?.data.recentApplications ?? [];

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <Heading>사업자 등록 신청</Heading>
        <Label muted>신청 현황을 확인하고 사업자 정보를 등록하세요.</Label>
      </View>

      <Message error={query.error ?? task.error} />

      {applications.length > 0 ? (
        <View style={{ gap: 12 }}>
          <EditorialEyebrow>APPLICATION STATUS</EditorialEyebrow>
          {applications.map((item) => (
            <SurfaceCard
              key={item.id}
              elevated
              style={{ padding: 16, gap: 12 }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={accountUI.sectionTitle}>
                    {item.businessName}
                  </Text>
                  <Text style={accountUI.monoMeta}>
                    {[
                      item.businessRegistrationNumber,
                      item.createdAt ? date(item.createdAt) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
                <StatusPill
                  label={statusLabel(item.status)}
                  tone={businessStatusTone(item.status)}
                />
              </View>
              {item.rejectReason ? (
                <View style={accountStyles.rejectBanner}>
                  <AlertCircle
                    size={16}
                    color={amberCellar.colors.error}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                  <Text style={accountStyles.rejectText}>
                    {item.rejectReason}
                  </Text>
                </View>
              ) : null}
              {item.status === "PENDING" ? (
                <Action
                  secondary
                  size="compact"
                  title="신청 취소"
                  disabled={task.pending}
                  onPress={() =>
                    confirmAction(
                      "신청 취소",
                      "사업자 등록 신청을 취소하시겠습니까?",
                      () =>
                        void task.run(async () => {
                          await postApiUsersBusinessesApplicationsApplicationidCancel(
                            item.id!,
                            { cancelReason: "사용자 신청 취소" },
                          );
                          await query.refetch();
                        }),
                    )
                  }
                />
              ) : null}
            </SurfaceCard>
          ))}
        </View>
      ) : null}

      <AccountSection
        title="사업자 정보"
        subtitle="사업자등록증과 일치하는 정보를 입력해 주세요."
        icon={<Building2 size={17} color={amberCellar.colors.primary} />}
      >
        {Object.entries({
          businessName: "사업장명",
          pickupAddress: "사업장 주소",
          contact: "연락처",
          taxInvoiceEmail: "세금계산서 이메일 (선택)",
          businessRegistrationNumber: "사업자등록번호 (숫자 10자리)",
          openingDate: "개업일자 (YYYYMMDD)",
          representativeName: "대표자명",
        }).map(([key, label]) => (
          <Field
            key={key}
            label={label}
            value={form[key as keyof typeof form]}
            onChangeText={(value) => setForm({ ...form, [key]: value })}
          />
        ))}
      </AccountSection>

      <AccountSection
        title="증빙 서류"
        subtitle="PDF·이미지, 최대 10MB"
        icon={<Upload size={17} color={amberCellar.colors.primary} />}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            document?.name ?? "사업자등록증 선택 (PDF·이미지)"
          }
          onPress={() =>
            void task.run(async () => {
              const picked = await DocumentPicker.getDocumentAsync({
                type: ["application/pdf", "image/jpeg", "image/png"],
                copyToCacheDirectory: true,
              });
              if (!picked.canceled) setDocument(picked.assets[0]);
            })
          }
          style={({ pressed }) => [
            accountStyles.uploadBox,
            document ? accountStyles.uploadBoxSelected : null,
            { opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <View
            style={[
              accountStyles.uploadIconRing,
              document ? accountStyles.uploadIconRingSelected : null,
            ]}
            aria-hidden
            accessibilityElementsHidden
          >
            {document ? (
              <FileCheck2 size={22} color={amberCellar.colors.tertiary} />
            ) : (
              <Upload size={22} color={amberCellar.colors.primary} />
            )}
          </View>
          <Text style={accountStyles.uploadTitle}>
            {document?.name ?? "사업자등록증 선택 (PDF·이미지)"}
          </Text>
          <Text style={accountUI.caption}>
            {document
              ? "파일이 선택되었습니다. 변경하려면 다시 눌러주세요."
              : "PDF, JPG, PNG 파일 · 최대 10MB"}
          </Text>
        </Pressable>
      </AccountSection>

      <Action
        leading={
          <Send size={17} color={amberCellar.colors.onPrimaryContainer} />
        }
        title="사업자 등록 신청"
        disabled={
          task.pending ||
          !document ||
          !form.businessName ||
          !form.pickupAddress ||
          !form.contact ||
          !/^\d{10}$/.test(form.businessRegistrationNumber) ||
          !/^\d{8}$/.test(form.openingDate) ||
          !form.representativeName
        }
        onPress={() =>
          void task.run(async () => {
            if (!document || (document.size ?? 0) > 10 * 1024 * 1024)
              throw new Error("10MB 이하의 증빙서류를 선택해 주세요.");
            const body = new FormData();
            const file =
              Platform.OS === "web"
                ? await (await fetch(document.uri)).blob()
                : {
                    uri: document.uri,
                    type: document.mimeType ?? "application/pdf",
                    name: document.name,
                  };
            body.append("document", file as Blob);
            await customFetch(
              getPostApiUsersBusinessesApplicationsUrl({
                ...form,
                taxInvoiceEmail: form.taxInvoiceEmail || undefined,
              }),
              { method: "POST", body },
            );
            await query.refetch();
            setDocument(undefined);
          })
        }
      />
    </View>
  );
}

const INQUIRY_FILTERS = [
  { key: "ALL", label: "전체" },
  { key: "WAITING", label: "답변 대기" },
  { key: "ANSWERED", label: "답변 완료" },
  { key: "CLOSED", label: "종료" },
] as const;

export function InquiriesScreen() {
  const { signedIn } = useSession();
  const [filter, setFilter] =
    useState<(typeof INQUIRY_FILTERS)[number]["key"]>("ALL");
  const query = useInfiniteFeed({
    queryKey: ["inquiries"],
    queryFn: async (page) => (await getApiInquiries({ page, size: 20 })).data,
    enabled: signedIn,
  });

  const filteredItems =
    filter === "ALL"
      ? query.feed.items
      : query.feed.items.filter((item) => {
          if (filter === "WAITING") {
            return item.status === "WAITING" || String(item.status) === "OPEN";
          }
          return item.status === filter;
        });

  return (
    <RequireAuth>
      <InfiniteList
        title="1:1 문의"
        {...query.feed}
        items={filteredItems}
        header={
          <View style={{ gap: 14 }}>
            <EditorialEyebrow>1:1 CONCIERGE</EditorialEyebrow>
            <SurfaceLink
              href="/my-page/inquiries/new"
              accessibilityLabel="문의 작성"
              style={accountStyles.inquiryCreate}
            >
              <Pencil
                {...decorativeIconAccessibility(Platform.OS)}
                size={17}
                color={amberCellar.colors.onPrimaryContainer}
              />
              <Text style={accountStyles.inquiryCreateLabel}>문의 작성</Text>
            </SurfaceLink>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
            >
              {INQUIRY_FILTERS.map((item) => (
                <FilterChip
                  key={item.key}
                  label={item.label}
                  selected={filter === item.key}
                  onPress={() => setFilter(item.key)}
                />
              ))}
            </ScrollView>
          </View>
        }
        emptyContent={
          <EmptyState
            kind="inquiry"
            title="아직 문의 내역이 없어요"
            description="궁금한 점이 있다면 문의를 남겨주세요."
          />
        }
        compact
        renderItem={(item) => {
          const badgeMeta = inquiryStatusMeta(item.status);
          return (
            <HistoryCard
              href={`/my-page/inquiries/${item.id}`}
              title={item.title ?? "문의 내역"}
              eyebrow={date(item.createdAt)}
              badge={
                <StatusPill label={badgeMeta.label} tone={badgeMeta.tone} />
              }
            >
              <View style={accountUI.divider} />
              <Text style={accountUI.monoMeta}>
                문의 #{item.id} · 대화 및 답변 확인
              </Text>
            </HistoryCard>
          );
        }}
      />
    </RequireAuth>
  );
}

export function InquiryCreateScreen() {
  return (
    <RequireAuth>
      <InquiryForm />
    </RequireAuth>
  );
}

function InquiryForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const task = useTask();
  const client = useQueryClient();
  return (
    <Screen title="문의 작성" contentStyle={{ gap: 18 }}>
      <View style={{ gap: 4 }}>
        <EditorialEyebrow>NEW INQUIRY</EditorialEyebrow>
        <Label muted>
          주문·예약·멤버십 등 궁금한 점을 남겨주시면 순차적으로 답변해 드립니다.
        </Label>
      </View>
      <SurfaceCard style={{ padding: 18, gap: 16 }}>
        <Field
          label="제목"
          value={title}
          onChangeText={setTitle}
          maxLength={200}
          placeholder="문의 제목을 입력해 주세요"
        />
        <Editor onChange={setContent} />
      </SurfaceCard>
      <Message error={task.error} />
      <Action
        title="문의 등록"
        disabled={task.pending || !title.trim() || !content.trim()}
        onPress={() =>
          void task.run(async () => {
            const { data } = await postApiInquiries({
              title,
              content,
              hasImage: /<img\b/i.test(content),
            });
            await client.invalidateQueries({ queryKey: ["inquiries"] });
            router.replace(`/my-page/inquiries/${data.inquiry?.id}` as never);
          })
        }
      />
    </Screen>
  );
}

export function InquiryDetailScreen() {
  return (
    <RequireAuth>
      <InquiryDetail />
    </RequireAuth>
  );
}

function InquiryDetail() {
  const { inquiryId } = useLocalSearchParams<{ inquiryId: string }>();
  const id = Number(inquiryId);
  const [content, setContent] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const task = useTask();
  const query = useQuery({
    queryKey: ["inquiry", id],
    queryFn: () => getApiInquiriesInquiryid(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });

  const inquiry = query.data?.data.inquiry;
  const badgeMeta = inquiryStatusMeta(inquiry?.status);

  return (
    <Screen title={inquiry?.title ?? "문의 상세"} contentStyle={{ gap: 16 }}>
      <Message error={query.error ?? task.error} />
      {query.isLoading ? <Loading variant="article" /> : null}

      {inquiry ? (
        <SurfaceCard elevated style={accountStyles.inquiryMetaCard}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <EditorialEyebrow>INQUIRY THREAD</EditorialEyebrow>
            <StatusPill label={badgeMeta.label} tone={badgeMeta.tone} />
          </View>
          <Text style={accountUI.monoMeta}>
            문의 #{inquiry.id} · {date(inquiry.createdAt)}
          </Text>
        </SurfaceCard>
      ) : null}

      {query.data?.data.messages?.map((message) => {
        const isAdmin = message.authorType === "ADMIN";
        return (
          <View
            key={message.id}
            style={[
              accountStyles.messageCard,
              isAdmin ? accountStyles.adminMessageCard : null,
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                {isAdmin ? (
                  <>
                    <ShieldCheck
                      size={15}
                      color={amberCellar.colors.tertiary}
                      {...decorativeIconAccessibility(Platform.OS)}
                    />
                    <Badge label="WHISKYNAVI 공식 답변" tone="tertiary" />
                  </>
                ) : (
                  <Text style={accountStyles.authorLabel}>
                    {message.authorNickname}
                  </Text>
                )}
              </View>
              <Text style={accountUI.monoMeta}>{date(message.createdAt)}</Text>
            </View>
            {isAdmin && message.authorNickname ? (
              <Text style={accountUI.caption}>{message.authorNickname}</Text>
            ) : null}
            <View style={accountUI.divider} />
            <RichContent html={message.content} />
          </View>
        );
      })}

      {query.data && inquiry?.status !== "CLOSED" ? (
        <SurfaceCard style={{ padding: 18, gap: 14 }}>
          <Text style={accountUI.sectionTitle}>추가 메시지 작성</Text>
          <Editor key={editorKey} onChange={setContent} />
          <Action
            title="추가 메시지 보내기"
            disabled={task.pending || !content.trim() || !query.data}
            onPress={() =>
              void task.run(async () => {
                await postApiInquiriesInquiryidMessages(id, {
                  content,
                  hasImage: /<img\b/i.test(content),
                });
                setContent("");
                setEditorKey(editorKey + 1);
                await query.refetch();
              })
            }
          />
        </SurfaceCard>
      ) : query.data ? (
        <SurfaceCard elevated style={{ padding: 16 }}>
          <Label muted>종료된 문의입니다.</Label>
        </SurfaceCard>
      ) : null}

      <View style={{ gap: 8, paddingTop: 4 }}>
        <Action
          secondary
          size="compact"
          title="문의 삭제"
          disabled={task.pending || !query.data}
          onPress={() =>
            confirmAction(
              "문의 삭제",
              "문의 내용을 삭제하시겠습니까?",
              () =>
                void task.run(async () => {
                  await deleteApiInquiriesInquiryid(id);
                  router.replace("/my-page/inquiries");
                }),
            )
          }
        />
        <View style={{ alignItems: "center" }}>
          <NavLink href="/my-page/inquiries">문의 목록</NavLink>
        </View>
      </View>
    </Screen>
  );
}

const accountStyles = StyleSheet.create({
  inquiryCreate: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
    borderWidth: 1,
    borderColor: "#ffb87740",
  },
  inquiryCreateLabel: {
    fontFamily: "NaviSansBold",
    fontSize: 15,
    lineHeight: 22,
    color: amberCellar.colors.onPrimaryContainer,
  },
  identity: {
    padding: 20,
    borderWidth: 1,
    borderColor: "#53443855",
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    overflow: "hidden",
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29144",
    alignItems: "center",
    justifyContent: "center",
  },
  emailMeta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  meta: {
    fontFamily: "NaviSans",
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  rowLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 14.5,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  shortcutLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  shortcut: {
    flex: 1,
    minHeight: 96,
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443848",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  shortcutIconRing: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
  },
  group: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443848",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#53443838",
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    alignItems: "center",
    justifyContent: "center",
  },
  membershipCard: {
    padding: 20,
    gap: 16,
    borderRadius: amberCellar.radii.xl,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443848",
    overflow: "hidden",
  },
  membershipCardJoined: {
    borderColor: "#e0c29180",
  },
  membershipIconRing: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
  },
  membershipIconRingJoined: {
    backgroundColor: "#e0c2911e",
    borderColor: "#e0c29155",
  },
  membershipTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 18,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
  },
  membershipJoinHint: {
    padding: 12,
    borderRadius: amberCellar.radii.md,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
  },
  membershipJoinHintText: {
    fontFamily: "NaviSans",
    fontSize: 12.5,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  noticeHeading: {
    fontFamily: "NaviSansBold",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  supportBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  supportIconRing: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: "#d98a3c1f",
    borderWidth: 1,
    borderColor: "#d98a3c44",
    alignItems: "center",
    justifyContent: "center",
  },
  supportPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
  },
  supportPillText: {
    fontFamily: "NaviSansBold",
    fontSize: 12,
    lineHeight: 16,
    color: amberCellar.colors.onPrimaryContainer,
  },
  faqQBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#d98a3c24",
    borderWidth: 1,
    borderColor: "#d98a3c48",
    alignItems: "center",
    justifyContent: "center",
  },
  faqQText: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    fontWeight: "700",
    color: amberCellar.colors.primary,
  },
  faqAnswerBox: {
    padding: 16,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderTopWidth: 1,
    borderTopColor: "#53443838",
  },
  faqAnswerText: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 22,
    color: amberCellar.colors.onSurfaceVariant,
  },
  tealNoticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: amberCellar.radii.md,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#62d5f044",
  },
  tealNoticeText: {
    flex: 1,
    fontFamily: "NaviSansMedium",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.tertiary,
  },
  insetBox: {
    padding: 14,
    gap: 12,
    borderRadius: amberCellar.radii.md,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
  },
  summaryStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443848",
  },
  summaryCell: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: "#53443848",
  },
  summaryLabel: {
    fontFamily: "NaviSans",
    fontSize: 11.5,
    lineHeight: 16,
    color: amberCellar.colors.outline,
  },
  summaryValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  bottleThumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443844",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  reservationPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  rejectBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: amberCellar.radii.sm,
    backgroundColor: "#ffb4ab16",
    borderWidth: 1,
    borderColor: "#ffb4ab44",
  },
  rejectText: {
    flex: 1,
    fontFamily: "NaviSans",
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.error,
  },
  uploadBox: {
    minHeight: 112,
    padding: 18,
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#53443899",
    backgroundColor: amberCellar.colors.surfaceContainer,
  },
  uploadBoxSelected: {
    borderColor: "#62d5f066",
    backgroundColor: "#62d5f00d",
  },
  uploadIconRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#d98a3c20",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadIconRingSelected: {
    backgroundColor: "#62d5f022",
  },
  uploadTitle: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  inquiryMetaCard: {
    padding: 16,
    gap: 8,
  },
  messageCard: {
    padding: 16,
    gap: 12,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443848",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  adminMessageCard: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderColor: "#62d5f044",
  },
  authorLabel: {
    fontFamily: "NaviSansBold",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
});
