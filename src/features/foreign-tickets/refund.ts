import { TERMS_CONTACT_EMAIL, TERMS_CONTACT_PHONE } from "@/lib/terms";
export const refundPolicies = {
  en: {
    title: "Cancellation and refund policy",
    paragraphs: [
      "You may request cancellation within 7 days of receiving the written contract information. If the service is supplied later, the 7-day period starts when the service is supplied or begins.",
      "Cancellation may be restricted if use or partial consumption has substantially reduced the value, or if the passage of time has substantially reduced the value so that resale is difficult.",
      "If the service differs from the advertisement or contract, you may request cancellation within 3 months of supply and within 30 days of discovering, or being able to discover, the discrepancy.",
      "When no goods need to be returned, we initiate the refund within 3 business days of receiving your cancellation request. If goods must be returned, the refund is made within 3 business days of receiving them.",
      "Refunds use the original payment method. The time until the funds appear depends on the payment provider. If we cannot supply the service for reasons attributable to us, we notify you and refund the payment.",
      `To request cancellation or a refund, send your order number, purchaser name and reason to ${TERMS_CONTACT_EMAIL} or ${TERMS_CONTACT_PHONE}.`,
    ],
  },
  ja: {
    title: "キャンセル・返金規定",
    paragraphs: [
      "契約内容を確認できる書面を受け取った日から7日以内にキャンセルを申請できます。サービスの提供がそれより遅い場合は、提供を受けた日または提供開始日から7日以内に申請できます。",
      "利用・一部消費によって価値が著しく減少した場合、または時間の経過により再販売が困難なほど価値が著しく減少した場合は、キャンセルが制限されることがあります。",
      "広告・契約内容と異なる場合は、提供日から3か月以内、かつその事実を知った日または知り得た日から30日以内にキャンセルを申請できます。",
      "商品の返送が不要な場合は、キャンセルの意思表示を受けた日から3営業日以内に返金手続きを進めます。返送が必要な場合は、返品を受領した日から3営業日以内に返金します。",
      "返金は元のお支払い方法で処理します。実際の入金時期は決済事業者により異なります。当社の責任でサービスを提供できない場合は、お知らせのうえ代金を返金します。",
      `キャンセル・返金は、注文番号・購入者名・申請理由を ${TERMS_CONTACT_EMAIL} または ${TERMS_CONTACT_PHONE} までお知らせください。`,
    ],
  },
};
