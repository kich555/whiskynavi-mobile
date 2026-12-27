import {
  AnimatedDisclosure,
  DisclosureIndicator,
} from "@/components/native/disclosure";
import {
  SlidingPillContainer,
  useSlidingSegments,
} from "@/components/native/segmented-pill";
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
  TextInput,
  View,
  useWindowDimensions,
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
  Message,
  Photo,
  RequireAuth,
  Screen,
  SurfaceCard,
  SurfaceLink,
  confirmAction,
  date,
  money,
  styles,
  useTask,
} from "@/components/native/ui";
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Crown,
  FileCheck2,
  FileText,
  Info,
  Lock,
  LockKeyhole,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Package,
  PackageSearch,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  Ticket,
  Upload,
  UserRound,
} from "lucide-react-native";
import {
  AccountSection,
  StatusPill,
  type StatusTone,
  accountUI,
} from "@/components/native/account";

import { Editor } from "@/components/native/editor";
import { RichContent } from "@/components/native/rich-content";
import { useSession } from "@/lib/providers";
import {
  NARROW_WIDTH,
  isLargeFontScale,
  shouldStackCompactRow,
} from "@/lib/responsive";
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
      <Screen contentStyle={{ gap: 20, paddingTop: 12 }}>
        <View style={accountStyles.authGateCard}>
          <View
            style={accountStyles.authGateIconRing}
            aria-hidden
            accessibilityElementsHidden
          >
            <Lock
              size={24}
              color={amberCellar.colors.secondary}
              strokeWidth={1.75}
            />
          </View>
          <EditorialEyebrow>MEMBER CELLAR</EditorialEyebrow>
          <Text accessibilityRole="header" style={accountStyles.authGateTitle}>
            {"이 서비스를 이용하시려면\n로그인해 주세요."}
          </Text>
          <Text style={accountStyles.authGateDescription}>
            로그인하시면 사전예약 신청 내역, 일반상품·스마트오더 주문 조회,
            멤버십 및 1:1 문의를 한곳에서 관리할 수 있습니다.
          </Text>
          <View style={accountStyles.authGateActions}>
            <Action
              title="로그인하고 계속하기"
              leading={
                <LogIn
                  size={18}
                  color={amberCellar.colors.onPrimaryContainer}
                />
              }
              onPress={() =>
                router.push({
                  pathname: "/sign-in",
                  params: { callbackUrl: "/my-page" },
                })
              }
            />
            <SurfaceLink
              href="/sign-up?callbackUrl=%2Fmy-page"
              accessibilityLabel="회원가입"
              style={accountStyles.authGateSecondaryBtn}
            >
              <Text style={accountStyles.authGateSecondaryBtnText}>
                회원가입
              </Text>
            </SurfaceLink>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={accountStyles.sectionLabel}>비회원 이용 가능 메뉴</Text>
          <View style={accountStyles.group}>
            <SurfaceLink
              href="/orders/guest"
              style={accountStyles.row}
              accessibilityLabel="비회원 주문 조회"
            >
              <PackageSearch
                size={19}
                color={amberCellar.colors.secondary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={accountStyles.rowLabel}>비회원 주문 조회</Text>
                <Text style={accountStyles.meta}>
                  주문번호와 조회 코드로 배송 확인
                </Text>
              </View>
              <ChevronRight
                size={18}
                color={amberCellar.colors.outline}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </SurfaceLink>
            <SurfaceLink
              href="/notices"
              style={accountStyles.row}
              accessibilityLabel="공지사항"
            >
              <Megaphone
                size={19}
                color={amberCellar.colors.onSurfaceVariant}
                {...decorativeIconAccessibility(Platform.OS)}
              />
              <Text style={[accountStyles.rowLabel, { flex: 1 }]}>
                공지사항
              </Text>
              <ChevronRight
                size={18}
                color={amberCellar.colors.outline}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </SurfaceLink>
            <SurfaceLink
              href="/about"
              style={accountStyles.row}
              accessibilityLabel="위스키내비 브랜드 소개"
            >
              <Info
                size={19}
                color={amberCellar.colors.onSurfaceVariant}
                {...decorativeIconAccessibility(Platform.OS)}
              />
              <Text style={[accountStyles.rowLabel, { flex: 1 }]}>
                브랜드 소개
              </Text>
              <ChevronRight
                size={18}
                color={amberCellar.colors.outline}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            </SurfaceLink>
            <SurfaceLink
              href="/terms"
              style={[accountStyles.row, accountStyles.rowLast]}
              accessibilityLabel="이용약관"
            >
              <FileText
                size={19}
                color={amberCellar.colors.onSurfaceVariant}
                {...decorativeIconAccessibility(Platform.OS)}
              />
              <Text style={[accountStyles.rowLabel, { flex: 1 }]}>
                이용약관
              </Text>
              <ChevronRight
                size={18}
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
        {selected === "orders" ? <OrdersList /> : <MyReservations />}
      </View>
    );
  return (
    <Screen
      title={selected === "overview" ? "마이페이지" : undefined}
      refresh={() => void query.refetch()}
      refreshing={query.isFetching}
    >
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="로그아웃"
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
            style={({ pressed }) => [
              accountStyles.signOutButton,
              {
                backgroundColor: pressed
                  ? amberCellar.colors.surfaceHigh
                  : amberCellar.colors.surfaceContainer,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <LogOut
              size={16}
              color={amberCellar.colors.onSurfaceVariant}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={accountStyles.signOutLabel}>로그아웃</Text>
          </Pressable>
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
        colors={["#e0c29110", "#1c1b1b00"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14 }}>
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
          <Text numberOfLines={1} style={accountStyles.emailMeta}>
            {user.email}
          </Text>
          <View
            style={{
              flexDirection: "row",
              gap: 6,
              flexWrap: "wrap",
              marginTop: 6,
            }}
          >
            {hasNavi ? <StatusPill label="NAVI 멤버십" tone="warning" /> : null}
            {hasTales ? (
              <View style={accountStyles.goldPill}>
                <Text style={accountStyles.goldPillText}>TALES 멤버십</Text>
              </View>
            ) : null}
            {hasBusiness ? (
              <StatusPill label="사업자 회원" tone="positive" />
            ) : null}
            {!hasNavi && !hasTales && !hasBusiness ? (
              <StatusPill label="일반 회원" tone="neutral" />
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

function MembershipCards({ user }: { user: UserSelfResponse }) {
  return (
    <View style={{ gap: 16 }}>
      <Label muted>
        현재 가입된 멤버십 상태와 우선 예약 혜택을 확인하실 수 있습니다.
      </Label>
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
                colors={["#e0c29116", "#1c1b1b00"]}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                rowGap: 8,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  flex: 1,
                  minWidth: 0,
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
                    size={19}
                    color={
                      joined
                        ? amberCellar.colors.secondary
                        : amberCellar.colors.outline
                    }
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text
                    accessibilityRole="header"
                    style={accountStyles.membershipTitle}
                  >
                    {info.name}
                  </Text>
                  <Text style={accountStyles.membershipSubtitle}>
                    {info.subtitle}
                  </Text>
                </View>
              </View>
              <StatusPill
                label={joined ? "가입됨" : "미가입"}
                tone={joined ? "positive" : "neutral"}
              />
            </View>

            {joined ? (
              <View style={accountStyles.membershipStatusInset}>
                <View style={accountStyles.membershipMetaRow}>
                  <Text style={accountUI.caption}>회원 등급</Text>
                  <Text
                    style={[
                      accountUI.monoMeta,
                      {
                        color: amberCellar.colors.secondary,
                        fontWeight: "700",
                      },
                    ]}
                  >
                    {info.badgeLabel}
                  </Text>
                </View>
                <View style={accountStyles.membershipMetaRow}>
                  <Text style={accountUI.caption}>가입 상태</Text>
                  <Text
                    style={[
                      accountUI.monoMeta,
                      { color: amberCellar.colors.tertiary },
                    ]}
                  >
                    활성
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={accountStyles.membershipJoinLead}>
                {info.joinMessage.replace(/\n/g, " ")}
              </Text>
            )}

            <View style={{ gap: 8 }}>
              {info.benefits.map((benefit) => (
                <View
                  key={benefit}
                  style={{
                    flexDirection: "row",
                    gap: 8,
                    alignItems: "flex-start",
                  }}
                >
                  <Text
                    style={[
                      accountStyles.benefitBullet,
                      {
                        color: joined
                          ? amberCellar.colors.primaryContainer
                          : amberCellar.colors.outline,
                      },
                    ]}
                  >
                    ·
                  </Text>
                  <Text
                    style={[
                      accountUI.body,
                      {
                        flex: 1,
                        fontSize: 13.5,
                        lineHeight: 20,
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
              <SurfaceLink
                href="/my-page/inquiries/new"
                accessibilityLabel={`${info.name} 가입 문의`}
                style={accountStyles.membershipInquiryBtn}
              >
                <Text style={accountStyles.membershipInquiryBtnText}>
                  멤버십 가입 안내 문의하기
                </Text>
              </SurfaceLink>
            ) : null}
          </View>
        );
      })}

      <SurfaceCard style={accountStyles.membershipNoticeCard}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Info
            size={14}
            color={amberCellar.colors.secondary}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <Text style={accountStyles.noticeHeading}>멤버십 안내</Text>
        </View>
        {MEMBERSHIP_INFO.notice.map((line) => (
          <Text key={line} style={accountUI.caption}>
            · {line}
          </Text>
        ))}
      </SurfaceCard>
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
  const categorySeg = useSlidingSegments(category);
  const [keyword, setKeyword] = useState("");
  const normalizedKeyword = keyword.trim().toLowerCase();
  const filtered = FAQ_DATA.filter((item) => {
    if (category !== "ALL") {
      const matched = FAQ_CATEGORIES.find((c) => c.key === category);
      if (
        matched &&
        "keyword" in matched &&
        !item.question.includes(matched.keyword) &&
        !item.answer.includes(matched.keyword)
      ) {
        return false;
      }
    }
    if (!normalizedKeyword) return true;
    return (
      item.question.toLowerCase().includes(normalizedKeyword) ||
      item.answer.toLowerCase().includes(normalizedKeyword)
    );
  });

  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 12 }}>
        <Label muted>궁금한 내용을 검색하거나 카테고리로 찾아보세요.</Label>
        <View style={accountStyles.searchBox}>
          <Search
            size={18}
            color={amberCellar.colors.outline}
            {...decorativeIconAccessibility(Platform.OS)}
          />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            placeholder="주문, 배송, 멤버십, 교환 등 검색"
            placeholderTextColor={amberCellar.colors.outline}
            accessibilityLabel="자주 묻는 질문 검색"
            returnKeyType="search"
            style={[
              accountStyles.searchInput,
              Platform.OS === "web" ? { outlineWidth: 0 } : null,
            ]}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingVertical: 2 }}
      >
        <SlidingPillContainer
          activeRect={categorySeg.activeRect}
          testID="faq-category-sliding-thumb"
          style={{ gap: 8 }}
        >
          {FAQ_CATEGORIES.map((item) => (
            <FilterChip
              key={item.key}
              compact
              label={item.label}
              selected={category === item.key}
              hasSlidingThumb={categorySeg.hasThumb}
              onLayout={categorySeg.onSegmentLayout(item.key)}
              onPress={() => setCategory(item.key)}
            />
          ))}
        </SlidingPillContainer>
      </ScrollView>

      {filtered.length === 0 ? (
        <SurfaceCard style={{ padding: 20, alignItems: "center", gap: 6 }}>
          <Text style={accountUI.body}>일치하는 질문이 없어요.</Text>
          <Text style={accountUI.caption}>
            다른 검색어를 입력하거나 아래 1:1 문의를 이용해 주세요.
          </Text>
        </SurfaceCard>
      ) : (
        <View style={{ gap: 10 }}>
          {filtered.map((faq) => (
            <FaqItem
              key={faq.question}
              question={faq.question}
              answer={faq.answer}
            />
          ))}
        </View>
      )}

      <View style={accountStyles.faqSupportCard}>
        <View style={{ gap: 4 }}>
          <Text style={accountStyles.faqSupportTitle}>
            원하시는 답변을 찾지 못하셨나요?
          </Text>
          <Text style={accountStyles.faqSupportDesc}>
            1:1 문의를 남겨주시면 위스키내비 팀이 빠르게 답변해 드립니다.
          </Text>
        </View>
        <SurfaceLink
          href="/my-page/inquiries/new"
          accessibilityLabel="1:1 문의하기"
          style={accountStyles.faqSupportCta}
        >
          <Text style={accountStyles.faqSupportCtaText}>1:1 문의하기</Text>
        </SurfaceLink>
      </View>
    </View>
  );
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View
      style={[accountStyles.faqCard, open ? accountStyles.faqCardOpen : null]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={question}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 56,
          paddingHorizontal: 16,
          paddingVertical: 14,
          flexDirection: "row",
          gap: 10,
          alignItems: "center",
          backgroundColor: pressed
            ? amberCellar.colors.surfaceHigh
            : "transparent",
        })}
      >
        <Text
          aria-hidden
          accessibilityElementsHidden
          style={accountStyles.faqQPrefix}
        >
          Q
        </Text>
        <Text
          style={[
            accountUI.body,
            {
              flex: 1,
              fontFamily: open ? "NaviSansBold" : "NaviSansMedium",
            },
          ]}
        >
          {question}
        </Text>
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
          <View style={accountStyles.faqAnswerInner}>
            <Text style={accountStyles.faqAnswerText}>{answer}</Text>
          </View>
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
  const { width, fontScale } = useWindowDimensions();
  const stacked = shouldStackCompactRow(width, fontScale);

  return (
    <View style={{ gap: 22 }}>
      <View style={{ gap: 10 }}>
        <Text style={accountStyles.sectionLabel}>쇼핑 · 예약</Text>
        <View
          style={{
            flexDirection: stacked ? "column" : "row",
            gap: 10,
          }}
        >
          <AccountShortcut
            label="주문 내역"
            icon={<Package size={23} color={amberCellar.colors.primary} />}
            onPress={() => onChange("orders")}
            stacked={stacked}
          />
          <AccountShortcut
            label="예약 내역"
            icon={
              <CalendarDays size={23} color={amberCellar.colors.secondary} />
            }
            onPress={() => onChange("reservations")}
            stacked={stacked}
          />
          <SurfaceLink
            href="/my-page/ticket-orders"
            style={[accountStyles.shortcut, stacked ? null : { flex: 1 }]}
            accessibilityLabel="내 이용권 주문"
          >
            <Ticket
              size={23}
              color={amberCellar.colors.secondary}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text
              numberOfLines={stacked ? undefined : 1}
              adjustsFontSizeToFit={!stacked}
              minimumFontScale={stacked ? undefined : 0.85}
              style={accountStyles.shortcutLabel}
            >
              이용권 주문
            </Text>
          </SurfaceLink>
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={accountStyles.sectionLabel}>계정 · 사업자</Text>
        <View style={accountStyles.group}>
          <AccountRow
            label="내 정보 수정"
            detail="닉네임 · 이메일 · 비밀번호"
            icon={
              <Pencil size={19} color={amberCellar.colors.onSurfaceVariant} />
            }
            onPress={() => onChange("profile")}
          />
          <AccountRow
            label="나의 멤버십"
            detail="NAVI · TALES"
            icon={<Crown size={19} color={amberCellar.colors.primary} />}
            onPress={() => onChange("membership")}
          />
          <AccountRow
            label="사업자 등록"
            detail="신청 및 진행 현황"
            icon={
              <Building2
                size={19}
                color={amberCellar.colors.onSurfaceVariant}
              />
            }
            onPress={() => onChange("business")}
            last
          />
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={accountStyles.sectionLabel}>고객 지원</Text>
        <View style={accountStyles.group}>
          <AccountRow
            label="자주 묻는 질문"
            icon={
              <CircleHelp
                size={19}
                color={amberCellar.colors.onSurfaceVariant}
              />
            }
            onPress={() => onChange("faq")}
          />
          <SurfaceLink
            href="/my-page/inquiries"
            style={[accountStyles.row, accountStyles.rowLast]}
            accessibilityLabel="1:1 문의"
          >
            <MessageCircle
              size={19}
              color={amberCellar.colors.onSurfaceVariant}
              {...decorativeIconAccessibility(Platform.OS)}
            />
            <Text style={[accountStyles.rowLabel, { flex: 1 }]}>1:1 문의</Text>
            <ChevronRight
              size={18}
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
  stacked = false,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  stacked?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        accountStyles.shortcut,
        stacked ? null : { flex: 1 },
        {
          backgroundColor: pressed
            ? amberCellar.colors.surfaceContainer
            : amberCellar.colors.surfaceLow,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      <Text
        numberOfLines={stacked ? undefined : 1}
        adjustsFontSizeToFit={!stacked}
        minimumFontScale={stacked ? undefined : 0.85}
        style={accountStyles.shortcutLabel}
      >
        {label}
      </Text>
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
            ? amberCellar.colors.surfaceContainer
            : "transparent",
        },
      ]}
    >
      <View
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
        size={18}
        color={amberCellar.colors.outline}
        {...decorativeIconAccessibility(Platform.OS)}
      />
    </Pressable>
  );
}

function ProfileForm({ user }: { user: UserSelfResponse }) {
  const { width, fontScale } = useWindowDimensions();
  const stackVerifyRow = isLargeFontScale(fontScale) || width < NARROW_WIDTH;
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
        <AnimatedDisclosure expanded={Boolean(sent === email && sent)}>
          <View
            style={[
              accountStyles.inlineVerifyRow,
              stackVerifyRow
                ? { flexDirection: "column", alignItems: "stretch" }
                : null,
            ]}
          >
            <View style={stackVerifyRow ? undefined : { flex: 1, minWidth: 0 }}>
              <Field
                label="인증코드"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                placeholder="인증코드 입력"
              />
            </View>
            <View
              style={stackVerifyRow ? undefined : accountStyles.inlineVerifyBtn}
            >
              <Action
                size="compact"
                secondary
                title="인증코드 확인"
                style={{ minHeight: 54 }}
                disabled={task.pending || !code}
                onPress={() =>
                  void task.run(async () => {
                    await postApiUsersMeEmailVerificationVerify({
                      email,
                      code,
                    });
                    setVerified(email);
                  })
                }
              />
            </View>
          </View>
        </AnimatedDisclosure>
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
        <View style={accountStyles.toggleGroup}>
          {(
            [
              ["marketingAgree", "마케팅 정보"],
              ["emailAgree", "이메일"],
              ["smsAgree", "SMS"],
              ["snsAgree", "SNS"],
            ] as const
          ).map(([key, label], index, list) => (
            <CompactSwitchRow
              key={key}
              label={label}
              value={agreements[key]}
              last={index === list.length - 1}
              onChange={(value) =>
                setAgreements({ ...agreements, [key]: value })
              }
            />
          ))}
        </View>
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

function CompactSwitchRow({
  label,
  value,
  last = false,
  onChange,
}: {
  label: string;
  value: boolean;
  last?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      aria-checked={value}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [
        accountStyles.toggleRow,
        last ? accountStyles.rowLast : null,
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={accountStyles.rowLabel}>{label}</Text>
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          accountStyles.switchTrack,
          value ? accountStyles.switchTrackOn : null,
        ]}
      >
        <View
          style={[
            accountStyles.switchThumb,
            value ? accountStyles.switchThumbOn : null,
          ]}
        />
      </View>
    </Pressable>
  );
}

function reservationActionMeta(status?: string): {
  label: string;
  color: string;
} {
  switch (status) {
    case "APPLIED":
      return {
        label: "신청 정보 수정 / 확인 →",
        color: amberCellar.colors.secondary,
      };
    case "CONFIRMED":
    case "PAYMENT_COMPLETED":
    case "WAITING_PICKUP":
      return {
        label: "픽업 정보 확인 →",
        color: amberCellar.colors.tertiary,
      };
    default:
      return {
        label: "예약 상세 보기 →",
        color: amberCellar.colors.onSurfaceVariant,
      };
  }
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
        items.length > 0 ? (
          <View style={accountStyles.summaryStrip}>
            <View style={accountStyles.summaryCell}>
              <Text style={accountStyles.summaryLabel}>전체</Text>
              <Text style={accountStyles.summaryValue}>{items.length}</Text>
            </View>
            <View style={accountStyles.summaryDivider} />
            <View style={accountStyles.summaryCell}>
              <Text style={accountStyles.summaryLabel}>신청 완료</Text>
              <Text
                style={[
                  accountStyles.summaryValue,
                  { color: amberCellar.colors.primary },
                ]}
              >
                {appliedCount}
              </Text>
            </View>
            <View style={accountStyles.summaryDivider} />
            <View style={accountStyles.summaryCell}>
              <Text style={accountStyles.summaryLabel}>당첨 확정</Text>
              <Text
                style={[
                  accountStyles.summaryValue,
                  { color: amberCellar.colors.tertiary },
                ]}
              >
                {confirmedCount}
              </Text>
            </View>
          </View>
        ) : (
          <Label muted>신청한 예약과 픽업 정보를 확인하세요.</Label>
        )
      }
      emptyContent={
        <EmptyState
          kind="reservation"
          title="아직 예약 신청 내역이 없어요"
          description="진행 중인 보틀 예약 공고에서 원하는 보틀을 신청해 보세요."
        />
      }
      renderItem={(item) => {
        const tone = reservationTone(item.status);
        const actionMeta = reservationActionMeta(item.status);
        const isMuted = tone === "danger";
        const pickupText = [item.pickupBusinessName, item.pickupAddress]
          .filter(Boolean)
          .join(" · ");
        return (
          <SurfaceLink
            href={`/my-page/reservations/${item.id}`}
            style={accountStyles.reservationCard}
          >
            <View style={accountStyles.cardTopRow}>
              <Text style={accountUI.monoMeta}>
                {item.createdAt
                  ? `예약 #${item.id} · ${date(item.createdAt)}`
                  : `예약 #${item.id}`}
              </Text>
              <StatusPill label={statusLabel(item.status)} tone={tone} />
            </View>

            <View style={accountStyles.reservationBodyRow}>
              <View
                style={[
                  accountStyles.bottleThumb,
                  isMuted ? { opacity: 0.7 } : null,
                ]}
              >
                {item.bottleImgUrl ? (
                  <Photo
                    uri={item.bottleImgUrl}
                    label={item.bottleName ?? item.noticeName ?? "예약 보틀"}
                    backgroundColor="transparent"
                    fill
                  />
                ) : (
                  <CalendarDays
                    size={22}
                    color={amberCellar.colors.outline}
                    {...decorativeIconAccessibility(Platform.OS)}
                  />
                )}
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <Text
                  numberOfLines={2}
                  style={[
                    accountStyles.reservationTitle,
                    isMuted
                      ? { color: amberCellar.colors.onSurfaceVariant }
                      : null,
                  ]}
                >
                  {item.noticeName ?? item.bottleName ?? "예약 내역"}
                </Text>
                <Text style={accountUI.monoMeta}>
                  신청 수량 {item.quantity}병
                  {item.confirmedQuantity != null
                    ? ` · 확정 ${item.confirmedQuantity}병`
                    : ""}
                </Text>
                {pickupText ? (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <MapPin
                      size={13}
                      color={
                        tone === "positive"
                          ? amberCellar.colors.tertiary
                          : amberCellar.colors.outline
                      }
                      {...decorativeIconAccessibility(Platform.OS)}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        accountUI.caption,
                        {
                          flex: 1,
                          color:
                            tone === "positive"
                              ? amberCellar.colors.tertiary
                              : amberCellar.colors.onSurfaceVariant,
                        },
                      ]}
                    >
                      픽업 매장: {pickupText}
                    </Text>
                  </View>
                ) : null}
                {item.totalPrice != null ? (
                  <Text
                    style={[
                      accountStyles.reservationPrice,
                      isMuted
                        ? { color: amberCellar.colors.onSurfaceVariant }
                        : null,
                    ]}
                  >
                    {money(item.totalPrice)}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={accountStyles.reservationFooter}>
              <Text
                style={[
                  accountStyles.reservationActionText,
                  { color: actionMeta.color },
                ]}
              >
                {actionMeta.label}
              </Text>
            </View>
          </SurfaceLink>
        );
      }}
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
    <View style={{ gap: 16 }}>
      <Label muted>
        바·바틀샵 등 주류 취급 사업자 회원을 위한 등록 절차입니다.
      </Label>

      <Message error={query.error ?? task.error} />

      {applications.map((item) => {
        const tone = businessStatusTone(item.status);
        const borderColor =
          tone === "warning"
            ? "#d98a3c59"
            : tone === "positive"
              ? "#62d5f044"
              : tone === "danger"
                ? "#ffb4ab44"
                : "#53443855";
        return (
          <SurfaceCard
            key={item.id}
            elevated
            style={[accountStyles.businessStatusCard, { borderColor }]}
          >
            <View style={accountStyles.cardTopRow}>
              <EditorialEyebrow>APPLICATION STATUS</EditorialEyebrow>
              <StatusPill label={statusLabel(item.status)} tone={tone} />
            </View>
            <Text style={accountStyles.businessStatusMeta}>
              {[
                item.createdAt ? `신청일 ${date(item.createdAt)}` : null,
                item.businessName ? `상호명 ${item.businessName}` : null,
                item.businessRegistrationNumber
                  ? `사업자등록번호 ${item.businessRegistrationNumber}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
            {item.status === "PENDING" ? (
              <Text style={accountUI.caption}>
                담당자가 제출하신 사업자등록증을 확인 중입니다.
              </Text>
            ) : null}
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
              <View style={{ alignSelf: "flex-start", paddingTop: 2 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="신청 취소"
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
                  style={({ pressed }) => [
                    accountStyles.dangerCompactBtn,
                    { opacity: task.pending ? 0.45 : pressed ? 0.78 : 1 },
                  ]}
                >
                  <Text style={accountStyles.dangerCompactBtnText}>
                    신청 취소
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </SurfaceCard>
        );
      })}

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

        <View style={{ gap: 8 }}>
          <Text style={accountStyles.fieldSubLabel}>사업자등록증 첨부</Text>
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
            {document ? (
              <FileCheck2
                size={22}
                color={amberCellar.colors.tertiary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            ) : (
              <Upload
                size={22}
                color={amberCellar.colors.secondary}
                {...decorativeIconAccessibility(Platform.OS)}
              />
            )}
            <Text style={accountStyles.uploadTitle}>
              {document?.name ?? "사업자등록증 이미지 또는 PDF 업로드"}
            </Text>
            <Text style={accountUI.caption}>
              {document
                ? "파일이 선택되었습니다. 변경하려면 다시 눌러주세요."
                : "JPG, PNG, PDF · 최대 10MB"}
            </Text>
          </Pressable>
        </View>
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

  const allItems = query.feed.items;
  const filterSeg = useSlidingSegments(filter);
  const countFor = (key: (typeof INQUIRY_FILTERS)[number]["key"]) => {
    if (key === "ALL") return allItems.length;
    if (key === "WAITING") {
      return allItems.filter(
        (item) => item.status === "WAITING" || String(item.status) === "OPEN",
      ).length;
    }
    return allItems.filter((item) => item.status === key).length;
  };

  const filteredItems =
    filter === "ALL"
      ? allItems
      : allItems.filter((item) => {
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
          <View style={{ gap: 12 }}>
            <View style={accountStyles.inquiryToolbarRow}>
              <EditorialEyebrow>1:1 CONCIERGE</EditorialEyebrow>
              <SurfaceLink
                href="/my-page/inquiries/new"
                accessibilityLabel="문의 작성"
                style={accountStyles.inquiryCreateCompact}
              >
                <Pencil
                  {...decorativeIconAccessibility(Platform.OS)}
                  size={14}
                  color={amberCellar.colors.onPrimaryContainer}
                />
                <Text style={accountStyles.inquiryCreateCompactLabel}>
                  문의 작성
                </Text>
              </SurfaceLink>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 2 }}
            >
              <SlidingPillContainer
                activeRect={filterSeg.activeRect}
                testID="inquiry-filter-sliding-thumb"
                style={{ gap: 8 }}
              >
                {INQUIRY_FILTERS.map((item) => {
                  const count = countFor(item.key);
                  return (
                    <FilterChip
                      key={item.key}
                      compact
                      label={
                        allItems.length > 0
                          ? `${item.label} (${count})`
                          : item.label
                      }
                      selected={filter === item.key}
                      hasSlidingThumb={filterSeg.hasThumb}
                      onLayout={filterSeg.onSegmentLayout(item.key)}
                      onPress={() => setFilter(item.key)}
                    />
                  );
                })}
              </SlidingPillContainer>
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
            <SurfaceLink
              href={`/my-page/inquiries/${item.id}`}
              style={accountStyles.inquiryThreadCard}
            >
              <View style={accountStyles.cardTopRow}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <View style={accountStyles.inquiryIdChip}>
                    <Text style={accountStyles.inquiryIdChipText}>
                      #{item.id}
                    </Text>
                  </View>
                  <StatusPill label={badgeMeta.label} tone={badgeMeta.tone} />
                </View>
                <Text style={accountUI.monoMeta}>{date(item.createdAt)}</Text>
              </View>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <Text
                  numberOfLines={2}
                  style={[accountStyles.inquiryThreadTitle, { flex: 1 }]}
                >
                  {item.title ?? "문의 내역"}
                </Text>
                <ChevronRight
                  size={17}
                  color={amberCellar.colors.outline}
                  {...decorativeIconAccessibility(Platform.OS)}
                />
              </View>
              <Text style={accountUI.caption}>
                {item.answeredAt
                  ? `답변 완료 · ${date(item.answeredAt)}`
                  : "대화 및 답변 확인"}
              </Text>
            </SurfaceLink>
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
  const { fontScale } = useWindowDimensions();
  const stackFooter = isLargeFontScale(fontScale);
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
          <View style={accountStyles.cardTopRow}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <View style={accountStyles.inquiryIdChip}>
                <Text style={accountStyles.inquiryIdChipText}>
                  문의 #{inquiry.id}
                </Text>
              </View>
              <StatusPill label={badgeMeta.label} tone={badgeMeta.tone} dot />
            </View>
            <Text style={accountUI.monoMeta}>{date(inquiry.createdAt)}</Text>
          </View>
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
            <View style={accountStyles.cardTopRow}>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 8,
                  rowGap: 4,
                  flexShrink: 1,
                  minWidth: 0,
                }}
              >
                {isAdmin ? (
                  <>
                    <View
                      style={accountStyles.adminAvatarRing}
                      aria-hidden
                      accessibilityElementsHidden
                    >
                      <ShieldCheck
                        size={14}
                        color={amberCellar.colors.tertiary}
                      />
                    </View>
                    <Text style={accountStyles.authorLabel}>
                      {message.authorNickname || "위스키내비 고객센터"}
                    </Text>
                    <Badge label="공식 답변" tone="tertiary" />
                  </>
                ) : (
                  <Text style={accountStyles.authorLabel}>
                    {message.authorNickname}
                  </Text>
                )}
              </View>
              <Text style={accountUI.monoMeta}>{date(message.createdAt)}</Text>
            </View>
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

      <View
        style={[
          accountStyles.detailFooterRow,
          stackFooter ? { flexDirection: "column" } : null,
        ]}
      >
        <SurfaceLink
          href="/my-page/inquiries"
          accessibilityLabel="문의 목록"
          style={[
            accountStyles.detailFooterSecondaryBtn,
            stackFooter ? null : { flex: 1 },
          ]}
        >
          <Text style={accountStyles.detailFooterSecondaryText}>문의 목록</Text>
        </SurfaceLink>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="문의 삭제"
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
          style={({ pressed }) => [
            accountStyles.detailFooterDangerBtn,
            stackFooter ? null : { flex: 1 },
            {
              opacity: task.pending || !query.data ? 0.42 : pressed ? 0.78 : 1,
            },
          ]}
        >
          <Text style={accountStyles.detailFooterDangerText}>문의 삭제</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const accountStyles = StyleSheet.create({
  authGateCard: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
    gap: 10,
    alignItems: "center",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#e0c29133",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  authGateIconRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29133",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  authGateTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 20,
    lineHeight: 28,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  authGateDescription: {
    fontFamily: "NaviSans",
    fontSize: 13.5,
    lineHeight: 21,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
    marginBottom: 8,
  },
  authGateActions: {
    width: "100%",
    gap: 10,
  },
  authGateSecondaryBtn: {
    width: "100%",
    minHeight: 48,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29159",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  authGateSecondaryBtnText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
  },
  sectionLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    paddingHorizontal: 4,
  },
  signOutButton: {
    width: "100%",
    minHeight: 48,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443855",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
  },
  signOutLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexWrap: "wrap",
  },
  identity: {
    padding: 20,
    borderWidth: 1,
    borderColor: "#53443848",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    overflow: "hidden",
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  emailMeta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  goldPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: "#e0c29124",
    borderWidth: 1,
    borderColor: "#e0c29148",
  },
  goldPillText: {
    fontFamily: "NaviSansBold",
    fontSize: 11,
    lineHeight: 15,
    color: amberCellar.colors.secondary,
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
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  shortcutLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  shortcut: {
    minHeight: 92,
    paddingVertical: 14,
    paddingHorizontal: 6,
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
  },
  group: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443844",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 58,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#53443838",
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  membershipCard: {
    padding: 20,
    gap: 14,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443855",
    overflow: "hidden",
  },
  membershipCardJoined: {
    borderColor: "#e0c29166",
  },
  membershipIconRing: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
  },
  membershipIconRingJoined: {
    backgroundColor: "#e0c2911a",
    borderColor: "#e0c29148",
  },
  membershipTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 17,
    lineHeight: 24,
    color: amberCellar.colors.onSurface,
  },
  membershipSubtitle: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 1,
    color: amberCellar.colors.outline,
  },
  membershipStatusInset: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443840",
  },
  membershipMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  membershipJoinLead: {
    fontFamily: "NaviSans",
    fontSize: 13.5,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  benefitBullet: {
    fontFamily: "NaviSansBold",
    fontSize: 16,
    lineHeight: 20,
  },
  membershipInquiryBtn: {
    width: "100%",
    minHeight: 44,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29159",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 2,
  },
  membershipInquiryBtnText: {
    fontFamily: "NaviSansBold",
    fontSize: 13.5,
    lineHeight: 18,
    color: amberCellar.colors.secondary,
    textAlign: "center",
    flexShrink: 1,
  },
  membershipNoticeCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
  },
  noticeHeading: {
    fontFamily: "NaviSansBold",
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onSurface,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443855",
  },
  searchInput: {
    flex: 1,
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    paddingVertical: 10,
  },
  faqCard: {
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443840",
    borderRadius: 14,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  faqCardOpen: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderColor: "#d98a3c4d",
  },
  faqQPrefix: {
    fontFamily: amberCellar.fonts.display,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
    color: amberCellar.colors.primaryContainer,
  },
  faqAnswerBox: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  faqAnswerInner: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.surfaceHigh,
  },
  faqAnswerText: {
    fontFamily: "NaviSans",
    fontSize: 14,
    lineHeight: 23,
    color: amberCellar.colors.onSurface,
  },
  faqSupportCard: {
    marginTop: 4,
    padding: 20,
    gap: 16,
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443848",
  },
  faqSupportTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  faqSupportDesc: {
    fontFamily: "NaviSans",
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
  },
  faqSupportCta: {
    width: "100%",
    minHeight: 48,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  faqSupportCtaText: {
    fontFamily: "NaviSansBold",
    fontSize: 15,
    lineHeight: 20,
    color: amberCellar.colors.onPrimaryContainer,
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
  inlineVerifyRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  inlineVerifyBtn: {
    minWidth: 104,
  },
  toggleGroup: {
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: "#53443844",
    overflow: "hidden",
  },
  toggleRow: {
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#53443838",
  },
  switchTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    backgroundColor: amberCellar.colors.surfaceHigh,
    borderWidth: 1,
    borderColor: "#53443866",
    justifyContent: "center",
  },
  switchTrackOn: {
    backgroundColor: amberCellar.colors.primaryContainer,
    borderColor: amberCellar.colors.primaryContainer,
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: amberCellar.colors.onSurfaceVariant,
  },
  switchThumbOn: {
    alignSelf: "flex-end",
    backgroundColor: amberCellar.colors.onPrimaryContainer,
  },
  summaryStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: amberCellar.radii.md,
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
    color: amberCellar.colors.onSurfaceVariant,
  },
  summaryValue: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  reservationCard: {
    padding: 16,
    gap: 14,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443844",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    marginBottom: 12,
  },
  reservationBodyRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  bottleThumb: {
    width: 64,
    height: 84,
    borderRadius: 12,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surface,
    borderWidth: 1,
    borderColor: "#53443840",
    padding: 6,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  reservationTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 15,
    lineHeight: 21,
    color: amberCellar.colors.onSurface,
  },
  reservationPrice: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 14.5,
    fontWeight: "700",
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    marginTop: 2,
    ...tabularNums,
  },
  reservationFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#53443838",
    alignItems: "flex-end",
  },
  reservationActionText: {
    fontFamily: "NaviSansBold",
    fontSize: 12.5,
    lineHeight: 18,
  },
  businessStatusCard: {
    padding: 18,
    gap: 10,
  },
  businessStatusMeta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 12.5,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  dangerCompactBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: amberCellar.radii.sm,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#ffb4ab4d",
    alignItems: "center",
    justifyContent: "center",
  },
  dangerCompactBtnText: {
    fontFamily: "NaviSansMedium",
    fontSize: 12.5,
    lineHeight: 18,
    color: amberCellar.colors.error,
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
  fieldSubLabel: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.outline,
  },
  uploadBox: {
    minHeight: 96,
    padding: 16,
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#e0c29159",
    backgroundColor: amberCellar.colors.surface,
  },
  uploadBoxSelected: {
    borderColor: "#62d5f066",
    backgroundColor: "#62d5f00d",
  },
  uploadTitle: {
    fontFamily: "NaviSansMedium",
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  inquiryToolbarRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    rowGap: 8,
  },
  inquiryCreateCompact: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.primaryContainer,
    borderWidth: 1,
    borderColor: "#ffb87740",
  },
  inquiryCreateCompactLabel: {
    fontFamily: "NaviSansBold",
    fontSize: 13,
    lineHeight: 18,
    color: amberCellar.colors.onPrimaryContainer,
  },
  inquiryThreadCard: {
    padding: 16,
    gap: 10,
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#53443844",
    borderRadius: amberCellar.radii.lg,
    borderCurve: "continuous",
    marginBottom: 12,
  },
  inquiryIdChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: amberCellar.radii.pill,
    backgroundColor: amberCellar.colors.surfaceHigh,
  },
  inquiryIdChipText: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 11,
    lineHeight: 15,
    color: amberCellar.colors.secondary,
    ...tabularNums,
  },
  inquiryThreadTitle: {
    fontFamily: "NaviSansBold",
    fontSize: 15.5,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  inquiryMetaCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  messageCard: {
    padding: 18,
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
  adminAvatarRing: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: amberCellar.colors.surface,
    borderWidth: 1,
    borderColor: "#53443866",
    alignItems: "center",
    justifyContent: "center",
  },
  authorLabel: {
    fontFamily: "NaviSansBold",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    flexShrink: 1,
  },
  detailFooterRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
    paddingTop: 4,
  },
  detailFooterSecondaryBtn: {
    minHeight: 48,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#53443855",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  detailFooterSecondaryText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  detailFooterDangerBtn: {
    minHeight: 48,
    borderRadius: amberCellar.radii.pill,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceLow,
    borderWidth: 1,
    borderColor: "#ffb4ab4d",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  detailFooterDangerText: {
    fontFamily: "NaviSansMedium",
    fontSize: 14,
    lineHeight: 20,
    color: amberCellar.colors.error,
    textAlign: "center",
  },
});
