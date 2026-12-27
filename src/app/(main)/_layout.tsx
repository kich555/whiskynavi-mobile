import { memo } from "react";
import { Platform, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Stack, type Href } from "expo-router";
import { StackBackButton } from "@/components/native/detail-header";
import { colors } from "@/components/native/ui";
import { amberCellar } from "@/constants/amber-cellar";

const BRAND_LOGO = require("../../../assets/brand/logo.png");

const BrandHeaderLogo = memo(function BrandHeaderLogo() {
  return <Image source={BRAND_LOGO} contentFit="contain" style={styles.logo} />;
});

function renderBrandHeaderLogo() {
  return <BrandHeaderLogo />;
}

function makeStackOptions(
  title: string,
  fallbackHref?: Href,
  backLabel?: string,
) {
  return {
    title,
    headerTitle: title,
    ...(fallbackHref
      ? {
          headerLeft: () => (
            <StackBackButton fallbackHref={fallbackHref} label={backLabel} />
          ),
        }
      : {}),
  };
}

const MAIN_STACK_OPTIONS = {
  headerTintColor: colors.text,
  headerStyle: { backgroundColor: colors.background },
  headerTitleStyle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    color: amberCellar.colors.onSurface,
  },
  headerShadowVisible: false,
  headerBackTitle: "뒤로",
  headerBackButtonMenuEnabled: false,
  gestureEnabled: true,
  fullScreenGestureEnabled: true,
  animation:
    Platform.OS === "android"
      ? ("ios_from_right" as const)
      : ("default" as const),
  title: "WhiskyNavi",
  headerTitle: renderBrandHeaderLogo,
  contentStyle: { backgroundColor: colors.background },
};

const HIDDEN_HEADER_OPTIONS = { headerShown: false };

const SCREEN_OPTIONS = {
  // Board & Community
  communityPost: makeStackOptions(
    "커뮤니티",
    "/board/community",
    "목록으로 돌아가기",
  ),
  communityAnnouncement: makeStackOptions(
    "공지사항",
    "/board/community",
    "목록으로 돌아가기",
  ),
  communityNew: makeStackOptions("글쓰기", "/board/community"),
  communityEdit: makeStackOptions("글 수정", "/board/community"),
  newsPost: makeStackOptions("위스키 소식", "/board/news", "목록으로 돌아가기"),
  newsAnnouncement: makeStackOptions(
    "공지사항",
    "/board/news",
    "목록으로 돌아가기",
  ),
  newsNew: makeStackOptions("소식 작성", "/board/news"),
  newsEdit: makeStackOptions("소식 수정", "/board/news"),
  noticesList: makeStackOptions("공지사항"),
  noticeDetail: makeStackOptions("공지사항", "/notices", "목록으로 돌아가기"),

  // Stories
  storyDetail: makeStackOptions("이야기", "/stories", "목록으로 돌아가기"),

  // My Page children
  myOrders: makeStackOptions("주문 내역", "/my-page", "마이페이지로 돌아가기"),
  myOrderDetail: makeStackOptions(
    "주문 상세",
    "/my-page/orders",
    "주문 내역으로 돌아가기",
  ),
  myReservations: makeStackOptions(
    "예약 내역",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myProfile: makeStackOptions(
    "내 정보 수정",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myMembership: makeStackOptions(
    "나의 멤버십",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myBusiness: makeStackOptions(
    "사업자 등록",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myFaq: makeStackOptions(
    "자주 묻는 질문",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myInquiries: makeStackOptions(
    "1:1 문의",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myInquiryNew: makeStackOptions("문의 작성", "/my-page/inquiries"),
  myInquiryDetail: makeStackOptions("문의 상세", "/my-page/inquiries"),
  myTicketOrders: makeStackOptions(
    "이용권 주문 내역",
    "/my-page",
    "마이페이지로 돌아가기",
  ),
  myTicketOrderDetail: makeStackOptions(
    "이용권 주문 상세",
    "/my-page/ticket-orders",
  ),

  // Store & Checkout & Utility
  generalItems: makeStackOptions("일반상품"),
  cart: makeStackOptions("장바구니"),
  checkout: makeStackOptions("주문·결제"),
  smartOrder: makeStackOptions("스마트오더"),
  smartOrderCheckout: makeStackOptions("스마트오더 결제"),
  smartOrderDetail: makeStackOptions("스마트오더 상세"),
  ticketProducts: makeStackOptions("이용권"),
  ticketOrder: makeStackOptions("이용권 결제"),
  foreignTickets: makeStackOptions("Tickets"),
  foreignTicketDetail: makeStackOptions(
    "Ticket Details",
    "/foreign/ticket-product",
    "Back to Tickets",
  ),
  foreignTicketPayment: makeStackOptions("Checkout"),
  signIn: makeStackOptions("로그인"),
  signUp: makeStackOptions("회원가입"),
  findPassword: makeStackOptions("비밀번호 찾기"),
  about: makeStackOptions("회사 소개"),
  terms: makeStackOptions("이용약관"),
  guestOrders: makeStackOptions("비회원 주문 조회"),
};

export default function Layout() {
  return (
    <Stack screenOptions={MAIN_STACK_OPTIONS}>
      <Stack.Screen name="(tabs)" options={HIDDEN_HEADER_OPTIONS} />

      {/* Option C: Photo-led detail screens with transparent floating glass header */}
      <Stack.Screen name="archive/[bottleId]" options={HIDDEN_HEADER_OPTIONS} />
      <Stack.Screen
        name="general-items/[saleId]"
        options={HIDDEN_HEADER_OPTIONS}
      />
      <Stack.Screen
        name="smart-order/[productId]"
        options={HIDDEN_HEADER_OPTIONS}
      />
      <Stack.Screen
        name="ticket-products/[saleId]"
        options={HIDDEN_HEADER_OPTIONS}
      />
      <Stack.Screen
        name="reservation/[noticeId]"
        options={HIDDEN_HEADER_OPTIONS}
      />
      <Stack.Screen
        name="my-page/reservations/[applicationId]"
        options={HIDDEN_HEADER_OPTIONS}
      />

      {/* Option A: Unified solid native headers for community, editorial, account, and utility */}
      <Stack.Screen
        name="board/community/posts/[postId]"
        options={SCREEN_OPTIONS.communityPost}
      />
      <Stack.Screen
        name="board/community/announcements/[announcementId]"
        options={SCREEN_OPTIONS.communityAnnouncement}
      />
      <Stack.Screen
        name="board/community/posts/new"
        options={SCREEN_OPTIONS.communityNew}
      />
      <Stack.Screen
        name="board/community/posts/[postId]/edit"
        options={SCREEN_OPTIONS.communityEdit}
      />
      <Stack.Screen
        name="board/news/posts/[postId]"
        options={SCREEN_OPTIONS.newsPost}
      />
      <Stack.Screen
        name="board/news/announcements/[announcementId]"
        options={SCREEN_OPTIONS.newsAnnouncement}
      />
      <Stack.Screen
        name="board/news/posts/new"
        options={SCREEN_OPTIONS.newsNew}
      />
      <Stack.Screen
        name="board/news/posts/[postId]/edit"
        options={SCREEN_OPTIONS.newsEdit}
      />
      <Stack.Screen name="notices/index" options={SCREEN_OPTIONS.noticesList} />
      <Stack.Screen
        name="notices/[announcementId]"
        options={SCREEN_OPTIONS.noticeDetail}
      />
      <Stack.Screen
        name="stories/[slug]"
        options={SCREEN_OPTIONS.storyDetail}
      />

      <Stack.Screen name="my-page/orders" options={SCREEN_OPTIONS.myOrders} />
      <Stack.Screen
        name="my-page/order/[id]"
        options={SCREEN_OPTIONS.myOrderDetail}
      />
      <Stack.Screen
        name="my-page/reservations"
        options={SCREEN_OPTIONS.myReservations}
      />
      <Stack.Screen name="my-page/profile" options={SCREEN_OPTIONS.myProfile} />
      <Stack.Screen
        name="my-page/membership"
        options={SCREEN_OPTIONS.myMembership}
      />
      <Stack.Screen
        name="my-page/business"
        options={SCREEN_OPTIONS.myBusiness}
      />
      <Stack.Screen name="my-page/faq" options={SCREEN_OPTIONS.myFaq} />
      <Stack.Screen
        name="my-page/inquiries"
        options={SCREEN_OPTIONS.myInquiries}
      />
      <Stack.Screen
        name="my-page/inquiries/new"
        options={SCREEN_OPTIONS.myInquiryNew}
      />
      <Stack.Screen
        name="my-page/inquiries/[inquiryId]"
        options={SCREEN_OPTIONS.myInquiryDetail}
      />
      <Stack.Screen
        name="my-page/ticket-orders"
        options={SCREEN_OPTIONS.myTicketOrders}
      />
      <Stack.Screen
        name="my-page/ticket-orders/[id]"
        options={SCREEN_OPTIONS.myTicketOrderDetail}
      />

      <Stack.Screen
        name="general-items"
        options={SCREEN_OPTIONS.generalItems}
      />
      <Stack.Screen name="general-items/cart" options={SCREEN_OPTIONS.cart} />
      <Stack.Screen
        name="general-items/cart/order"
        options={SCREEN_OPTIONS.checkout}
      />
      <Stack.Screen
        name="general-items/delivery-order"
        options={SCREEN_OPTIONS.checkout}
      />
      <Stack.Screen name="smart-order" options={SCREEN_OPTIONS.smartOrder} />
      <Stack.Screen
        name="smart-order/[productId]/order"
        options={SCREEN_OPTIONS.smartOrderCheckout}
      />
      <Stack.Screen
        name="smart-orders/[orderId]"
        options={SCREEN_OPTIONS.smartOrderDetail}
      />
      <Stack.Screen
        name="ticket-products"
        options={SCREEN_OPTIONS.ticketProducts}
      />
      <Stack.Screen
        name="ticket-products/order"
        options={SCREEN_OPTIONS.ticketOrder}
      />
      <Stack.Screen
        name="foreign/ticket-product/index"
        options={SCREEN_OPTIONS.foreignTickets}
      />
      <Stack.Screen
        name="foreign/ticket-product/[saleId]"
        options={SCREEN_OPTIONS.foreignTicketDetail}
      />
      <Stack.Screen
        name="foreign/ticket-product/payment"
        options={SCREEN_OPTIONS.foreignTicketPayment}
      />
      <Stack.Screen name="sign-in" options={SCREEN_OPTIONS.signIn} />
      <Stack.Screen name="sign-up" options={SCREEN_OPTIONS.signUp} />
      <Stack.Screen
        name="find-password"
        options={SCREEN_OPTIONS.findPassword}
      />
      <Stack.Screen name="about" options={SCREEN_OPTIONS.about} />
      <Stack.Screen name="terms" options={SCREEN_OPTIONS.terms} />
      <Stack.Screen name="orders/guest" options={SCREEN_OPTIONS.guestOrders} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 132,
    height: 32,
  },
});
