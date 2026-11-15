import { textHtml } from "@/lib/content";
import type {
  BtMemberNotice,
  BtMyAllocation,
  BtMyApplication,
  BtMyJsonReview,
  BtMyRestriction,
} from "@/apis/generated/api";
import {
  FLAVORS,
  NOTE_LABELS,
  emptyDraft,
  validScore,
  type Draft,
} from "./model";
export const noteKeys = Object.keys(NOTE_LABELS) as (keyof Draft)[];
// A native text field cannot losslessly edit arbitrary web HTML.
export function canEditNoteText(note: Draft[keyof Draft]) {
  return !note.html || note.html === textHtml(note.text);
}
export function recruiting(n: BtMemberNotice, now = Date.now()) {
  return (
    n.status === "PUBLISHED" &&
    !!n.applyOpenAt &&
    !!n.applyCloseAt &&
    Date.parse(n.applyOpenAt) <= now &&
    now < Date.parse(n.applyCloseAt)
  );
}
export function restricted(r: BtMyRestriction, now = Date.now()) {
  return r.status === "ACTIVE" && !!r.endsAt && Date.parse(r.endsAt) > now;
}
export function noticeStatus(n: BtMemberNotice, now = Date.now()) {
  if (n.status === "CANCELLED") return "취소";
  if (n.resultsPublic) return "종료";
  if (recruiting(n, now)) return "모집 중";
  if (n.status === "PUBLISHED" && Date.parse(n.applyOpenAt ?? "") > now)
    return "모집 예정";
  if (
    n.status === "FULFILLMENT" ||
    (n.status === "PUBLISHED" && Date.parse(n.applyCloseAt ?? "") <= now)
  )
    return "진행 중";
  return "상태 확인 중";
}
export function validateDraft(d: Draft, submit = false): string | null {
  for (const key of noteKeys) {
    const n = d[key];
    if (
      !n ||
      typeof n.score !== "string" ||
      typeof n.html !== "string" ||
      typeof n.text !== "string" ||
      !Array.isArray(n.flavors)
    )
      return "리뷰 형식을 확인해 주세요.";
    if (n.score !== "" && !validScore(n.score))
      return "점수는 0–100점, 소수점 첫째 자리까지 입력해 주세요.";
    if (
      n.html.length > 200000 ||
      n.text.length > 200000 ||
      n.flavors.length > FLAVORS.length ||
      n.flavors.some((id) => !FLAVORS.some((f) => f.id === id))
    )
      return "리뷰 내용 또는 플레이버를 확인해 주세요.";
  }
  if (
    submit &&
    (!validScore(d.overall.score) ||
      !d.overall.text.replace(/\u00a0/g, " ").trim())
  )
    return "종합 점수와 총평을 입력해 주세요.";
  if (encodeAnswers(d).length > 1000000) return "리뷰 내용이 너무 깁니다.";
  return null;
}
export function encodeAnswers(d: Draft) {
  return JSON.stringify({ schema: "whiskynavi-review-v1", notes: d });
}
export function decodeAnswers(
  value?: string,
  formVersion?: string,
): Draft | null {
  if (formVersion !== "json-v0" || !value || value.length > 1000000)
    return null;
  try {
    const parsed = JSON.parse(value);
    if (
      parsed.schema !== "whiskynavi-review-v1" ||
      !parsed.notes ||
      validateDraft(parsed.notes)
    )
      return null;
    // Drop unknown keys, preserve existing HTML until the member explicitly edits that note.
    const draft = emptyDraft();
    for (const key of noteKeys) {
      const n = parsed.notes[key];
      draft[key] = {
        score: n.score,
        html: n.html,
        text: n.text,
        flavors: [...new Set<string>(n.flavors)],
      };
    }
    return draft;
  } catch {
    return null;
  }
}
export function canWrite(
  app: BtMyApplication,
  allocation: BtMyAllocation,
  notice: BtMemberNotice,
  review: BtMyJsonReview | null,
) {
  return (
    ["APPLIED", "PARTICIPATING"].includes(app.status ?? "") &&
    ["PUBLISHED", "FULFILLMENT"].includes(notice.status ?? "") &&
    allocation.writingGate === "OPEN" &&
    (!review ||
      (review.status === "DRAFT" &&
        Number.isSafeInteger(review.version) &&
        review.version! >= 0 &&
        !!decodeAnswers(review.answersJson, review.formVersion)))
  );
}
export const gateLabels: Record<string, string> = {
  OPEN: "리뷰 작성 가능",
  WAIT_DELIVERY: "배송 완료 후 작성 가능",
  WAIT_REDELIVERY: "재배송 대기",
  INCIDENT_BLOCKED: "배송 사고 처리 중",
};
export const statusLabels: Record<string, string> = {
  APPLIED: "신청 완료",
  PARTICIPATING: "참여 중",
  CANCELLED: "취소됨",
  PREPARED: "배송 준비",
  DISPATCHED: "배송 중",
  DELIVERED: "배송 완료",
  DRAFT: "작성 중",
  SUBMITTED: "제출 완료",
};
export function validateAddress(input: Record<string, string>) {
  const limits: Record<string, number> = {
    receiverName: 100,
    receiverPhone: 20,
    postalCode: 20,
    address: 500,
    addressDetail: 500,
  };
  for (const [key, max] of Object.entries(limits))
    if (
      (key !== "addressDetail" && !input[key]?.trim()) ||
      (input[key]?.trim().length ?? 0) > max
    )
      return "배송지의 필수 항목과 입력 길이를 확인해 주세요.";
  return null;
}
