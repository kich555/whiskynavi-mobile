import { useSyncExternalStore } from "react";
import { router } from "expo-router";
import { randomUUID } from "expo-crypto";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FLOATING_HEADER_BAR_HEIGHT,
  FloatingGlassHeader,
} from "@/components/native/detail-header";
import {
  FileText,
  Info,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react-native";
import { postApiUserNiceidSession } from "@/apis/generated/api";
import { amberCellar, tabularNums } from "@/constants/amber-cellar";
import { decorativeIconAccessibility } from "@/lib/icon-accessibility";
import { providerFlow } from "@/lib/provider-flow";
import { isAdultTicketBirthDate } from "@/lib/ticket-adult-verification";
import {
  Action,
  Badge,
  EditorialEyebrow,
  Heading,
  Label,
  Message,
  NavLink,
  Screen,
  SurfaceCard,
  money,
  useTask,
} from "@/components/native/ui";
import { TERMS_SECTIONS, TERMS_CONTACT_EMAIL } from "@/lib/terms";

export function useAdultProfile(saleId: number) {
  return useSyncExternalStore(
    providerFlow.subscribe,
    () => providerFlow.ticketProfile(saleId),
    () => null,
  );
}
export function adultAllowed(birthDate?: string) {
  return isAdultTicketBirthDate(birthDate ?? "");
}
export function TicketAdultGate({
  member,
  saleId,
  preview,
}: {
  member: boolean;
  saleId: number;
  preview?: {
    name?: string;
    salePrice?: number;
    availableQuantity?: number;
  };
}) {
  const task = useTask();
  const insets = useSafeAreaInsets();
  return (
    <Screen
      title="성인 전용 이용권"
      contentStyle={{
        paddingTop: insets.top + FLOATING_HEADER_BAR_HEIGHT + 12,
      }}
      overlay={
        <FloatingGlassHeader
          solid
          title="성인 전용 이용권"
          fallbackHref="/ticket-products"
          backLabel="목록으로 돌아가기"
        />
      }
    >
      {preview?.name ? (
        <SurfaceCard style={policyStyles.previewCard}>
          <View style={policyStyles.badgeRow}>
            <Badge label="성인 전용 이용권" tone="secondary" />
            <Badge label="만 19세 이상" tone="neutral" />
          </View>
          <Text style={policyStyles.previewTitle} numberOfLines={2}>
            {preview.name}
          </Text>
          <Text style={policyStyles.previewMeta}>
            {money(preview.salePrice)}
            {preview.availableQuantity != null
              ? ` · ${preview.availableQuantity}매 남음`
              : ""}
          </Text>
        </SurfaceCard>
      ) : null}

      <SurfaceCard style={policyStyles.gateCard}>
        <View
          style={policyStyles.shieldRing}
          {...decorativeIconAccessibility(Platform.OS)}
        >
          <ShieldCheck
            size={30}
            strokeWidth={1.8}
            color={amberCellar.colors.primaryContainer}
          />
        </View>

        <View style={policyStyles.gateCopy}>
          <EditorialEyebrow>ADULT VERIFICATION</EditorialEyebrow>
          <Text accessibilityRole="header" style={policyStyles.gateTitle}>
            성인인증이 필요한 이용권입니다
          </Text>
          <Text style={policyStyles.gateDescription}>
            만 19세 이상 성인 여부를 확인한 후 상세 내용을 볼 수 있습니다.
          </Text>
        </View>

        {member ? (
          <View style={policyStyles.memberNotice}>
            <View {...decorativeIconAccessibility(Platform.OS)}>
              <ShieldAlert size={18} color={amberCellar.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Label>
                회원의 생년월일로 성인 여부를 확인하지 못했습니다. 회원 정보를
                확인해 주세요.
              </Label>
            </View>
          </View>
        ) : (
          <View style={policyStyles.gateActionGroup}>
            <Action
              title="휴대폰 본인인증"
              leading={
                <Smartphone
                  size={18}
                  color={amberCellar.colors.onPrimaryContainer}
                />
              }
              disabled={task.pending}
              onPress={() =>
                void task.run(async () => {
                  providerFlow.completeNice(null);
                  const sessionId = randomUUID();
                  const returnUrl = new URL(
                    `/nice/callback?niceSessionId=${sessionId}`,
                    process.env.EXPO_PUBLIC_WEB_BASE_URL ??
                      "https://whiskynavi.com",
                  ).href;
                  const { data } = await postApiUserNiceidSession({
                    returnUrl,
                  });
                  if (
                    !data.authUrl ||
                    !data.requestNo ||
                    new URL(data.authUrl).protocol !== "https:"
                  )
                    throw new Error("본인인증을 시작하지 못했습니다.");
                  providerFlow.set({
                    kind: "nice",
                    ticketSaleId: saleId,
                    url: data.authUrl,
                    requestNo: data.requestNo,
                    sessionId,
                    returnUrl,
                  });
                  router.push("/provider");
                })
              }
            />
            <View style={policyStyles.niceCaptionRow}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <Info size={14} color={amberCellar.colors.outline} />
              </View>
              <Text style={policyStyles.niceCaptionText}>
                NICE 휴대폰 본인인증으로 이동하며, 인증 완료 후 이용권 상세 확인
                및 구매가 가능합니다.
              </Text>
            </View>
          </View>
        )}
        <Message error={task.error} />
      </SurfaceCard>

      <TicketPolicy />
    </Screen>
  );
}
export function TicketPolicy() {
  const cancellation = TERMS_SECTIONS.find((s) =>
    s.title.startsWith("제10조 "),
  )!;
  const refund = TERMS_SECTIONS.find((s) => s.title.startsWith("제11조 "))!;
  return (
    <SurfaceCard style={policyStyles.policyCard}>
      <View style={policyStyles.policyHeader}>
        <EditorialEyebrow>TICKET POLICY</EditorialEyebrow>
        <View style={policyStyles.policyTitleRow}>
          <View
            style={{ flexShrink: 0 }}
            {...decorativeIconAccessibility(Platform.OS)}
          >
            <FileText size={18} color={amberCellar.colors.secondary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Heading>취소 및 환불 규정</Heading>
          </View>
        </View>
      </View>

      <View style={policyStyles.periodBox}>
        <Text style={policyStyles.periodLabel}>서비스 제공기간</Text>
        <Text style={policyStyles.periodValue}>
          최대 서비스 제공기간: 상품 등록일로부터 3개월 이내
        </Text>
      </View>

      <View style={policyStyles.rulesList}>
        {[
          cancellation.paragraphs[0],
          cancellation.paragraphs[1],
          cancellation.paragraphs[3],
          cancellation.paragraphs[4],
          cancellation.paragraphs[7],
          refund.paragraphs[0],
          refund.paragraphs[1],
          refund.paragraphs[3],
        ].map((text, i) => (
          <View key={i} style={policyStyles.ruleRow}>
            <View style={policyStyles.bullet} />
            <Text selectable style={policyStyles.ruleText}>
              {text}
            </Text>
          </View>
        ))}
      </View>

      <View style={policyStyles.contactBox}>
        <View {...decorativeIconAccessibility(Platform.OS)}>
          <Mail size={16} color={amberCellar.colors.secondary} />
        </View>
        <Text selectable style={policyStyles.contactText}>
          취소·환불은 주문번호, 구매자명과 신청 사유를{" "}
          <Text style={policyStyles.contactEmail}>{TERMS_CONTACT_EMAIL}</Text>로
          전달해 주세요.
        </Text>
      </View>

      <View style={policyStyles.policyFooter}>
        <NavLink href="/terms">이용약관 전문 보기 →</NavLink>
      </View>
    </SurfaceCard>
  );
}

const policyStyles = StyleSheet.create({
  previewCard: {
    padding: 16,
    gap: 8,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  previewTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: amberCellar.colors.onSurface,
  },
  previewMeta: {
    fontFamily: amberCellar.fonts.mono,
    fontSize: 13,
    lineHeight: 19,
    color: amberCellar.colors.onSurfaceVariant,
    ...tabularNums,
  },
  gateCard: {
    padding: 24,
    gap: 18,
    borderRadius: amberCellar.radii.xl,
    borderColor: "#d98a3c66",
    alignItems: "center",
  },
  shieldRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#d98a3c55",
    alignItems: "center",
    justifyContent: "center",
  },
  gateCopy: {
    alignItems: "center",
    gap: 8,
  },
  gateTitle: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 18,
    lineHeight: 26,
    color: amberCellar.colors.onSurface,
    textAlign: "center",
  },
  gateDescription: {
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
    textAlign: "center",
  },
  gateActionGroup: {
    width: "100%",
    gap: 10,
  },
  niceCaptionRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  niceCaptionText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: amberCellar.colors.outline,
    textAlign: "center",
  },
  memberNotice: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#d98a3c44",
  },
  policyCard: {
    padding: 20,
    gap: 16,
  },
  policyHeader: {
    gap: 6,
  },
  policyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  periodBox: {
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29133",
    gap: 4,
  },
  periodLabel: {
    fontFamily: amberCellar.fonts.bold,
    fontSize: 11,
    lineHeight: 16,
    color: amberCellar.colors.secondary,
  },
  periodValue: {
    fontFamily: amberCellar.fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurface,
    ...tabularNums,
  },
  rulesList: {
    gap: 10,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: amberCellar.colors.secondary,
    marginTop: 9,
  },
  ruleText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 21,
    color: amberCellar.colors.onSurfaceVariant,
  },
  contactBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: amberCellar.radii.md,
    borderCurve: "continuous",
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: amberCellar.colors.hairline,
  },
  contactText: {
    flex: 1,
    minWidth: 0,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  contactEmail: {
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.secondary,
  },
  policyFooter: {
    borderTopWidth: 1,
    borderTopColor: amberCellar.colors.hairline,
    paddingTop: 4,
  },
});
