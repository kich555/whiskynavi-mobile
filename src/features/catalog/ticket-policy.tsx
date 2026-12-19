import { useSyncExternalStore } from "react";
import { router } from "expo-router";
import { randomUUID } from "expo-crypto";
import { Platform, StyleSheet, Text, View } from "react-native";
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
  Screen,
  SurfaceCard,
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
}: {
  member: boolean;
  saleId: number;
}) {
  const task = useTask();
  return (
    <Screen title="성인 전용 이용권">
      <SurfaceCard style={policyStyles.gateCard}>
        <View style={policyStyles.gateHeader}>
          <View
            style={policyStyles.shieldRing}
            {...decorativeIconAccessibility(Platform.OS)}
          >
            <ShieldCheck
              size={28}
              strokeWidth={1.7}
              color={amberCellar.colors.secondary}
            />
          </View>
          <View style={policyStyles.gateTitleBlock}>
            <EditorialEyebrow>ADULT VERIFICATION</EditorialEyebrow>
            <Badge label="만 19세 이상 전용" tone="secondary" />
          </View>
        </View>

        <View style={policyStyles.gateCopy}>
          <Heading>성인인증이 필요한 이용권입니다</Heading>
          <Label muted>성인 여부를 확인한 후 상세 내용을 볼 수 있습니다.</Label>
        </View>

        {member ? (
          <View style={policyStyles.memberNotice}>
            <View {...decorativeIconAccessibility(Platform.OS)}>
              <ShieldAlert size={18} color={amberCellar.colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Label>
                회원의 생년월일로 성인 여부를 확인하지 못했습니다. 회원 정보를
                확인해 주세요.
              </Label>
            </View>
          </View>
        ) : (
          <>
            <View style={policyStyles.niceNotice}>
              <View {...decorativeIconAccessibility(Platform.OS)}>
                <Info size={16} color={amberCellar.colors.secondary} />
              </View>
              <Text style={policyStyles.niceNoticeText}>
                NICE 휴대폰 본인인증을 통해 성인 여부를 확인합니다. 인증 완료 후
                이용권 상세 확인 및 구매가 가능합니다.
              </Text>
            </View>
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
          </>
        )}
        <Message error={task.error} />
      </SurfaceCard>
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
          <View {...decorativeIconAccessibility(Platform.OS)}>
            <FileText size={18} color={amberCellar.colors.secondary} />
          </View>
          <Heading>취소 및 환불 규정</Heading>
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
    </SurfaceCard>
  );
}

const policyStyles = StyleSheet.create({
  gateCard: {
    padding: 24,
    gap: 20,
    borderRadius: amberCellar.radii.xl,
  },
  gateHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  shieldRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: amberCellar.colors.surfaceContainer,
    borderWidth: 1,
    borderColor: "#e0c29144",
    alignItems: "center",
    justifyContent: "center",
  },
  gateTitleBlock: {
    flex: 1,
    gap: 8,
  },
  gateCopy: {
    gap: 6,
  },
  memberNotice: {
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
  niceNotice: {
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
  niceNoticeText: {
    flex: 1,
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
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
    fontFamily: amberCellar.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: amberCellar.colors.onSurfaceVariant,
  },
  contactEmail: {
    fontFamily: amberCellar.fonts.mono,
    color: amberCellar.colors.secondary,
  },
});
