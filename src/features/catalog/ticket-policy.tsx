import { useSyncExternalStore } from "react";
import { router } from "expo-router";
import { randomUUID } from "expo-crypto";
import { postApiUserNiceidSession } from "@/apis/generated/api";
import { providerFlow } from "@/lib/provider-flow";
import { isAdultTicketBirthDate } from "@/lib/ticket-adult-verification";
import {
  Action,
  Label,
  Message,
  Screen,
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
      <Label>성인 여부를 확인한 후 상세 내용을 볼 수 있습니다.</Label>
      {member ? (
        <Label>
          회원의 생년월일로 성인 여부를 확인하지 못했습니다. 회원 정보를 확인해
          주세요.
        </Label>
      ) : (
        <Action
          title="휴대폰 본인인증"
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
              const { data } = await postApiUserNiceidSession({ returnUrl });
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
      )}
      <Message error={task.error} />
    </Screen>
  );
}
export function TicketPolicy() {
  const cancellation = TERMS_SECTIONS.find((s) =>
    s.title.startsWith("제10조 "),
  )!;
  const refund = TERMS_SECTIONS.find((s) => s.title.startsWith("제11조 "))!;
  return (
    <>
      <Label>최대 서비스 제공기간: 상품 등록일로부터 3개월 이내</Label>
      <Label>취소 및 환불 규정</Label>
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
        <Label key={i}>{text}</Label>
      ))}
      <Label>
        취소·환불은 주문번호, 구매자명과 신청 사유를 {TERMS_CONTACT_EMAIL}로
        전달해 주세요.
      </Label>
    </>
  );
}
