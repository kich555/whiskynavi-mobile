// 언어 추가 시 사전과 이 레지스트리에 등록합니다. 상품 번역은 관리자 API에서 관리합니다.
const en = {
  title: "Tickets",
  intro: "Discover whisky experiences. Pay securely with PayPal in USD.",
  language: "Language",
  empty: "No tickets are currently available.",
  back: "Back to tickets",
  details: "View ticket",
  soldOut: "Sold out",
  quantity: "Quantity",
  remaining: "Available",
  limit:
    "Purchase limit per person (all options and previous purchases combined)",
  buy: "Continue to checkout",
  checkout: "Checkout",
  name: "Full name",
  idName: "Name exactly as shown on your ID (any language)",
  birthDate: "Date of birth as shown on your ID",
  adultTitle: "Adult verification",
  adultContinue: "Verify and view ticket",
  adultNotice:
    "This event is for adults only. Enter your name and date of birth exactly as shown on your ID. Names in any language are accepted. This declaration is saved with your order; bring your original ID for verification at the venue.",
  adultError:
    "Please enter an adult purchaser’s name and valid date of birth as shown on their ID.",
  phone: "Phone number (with country code)",
  email: "Email",
  country: "Country code (2 letters, e.g. US or JP)",
  note: "Order note (optional)",
  total: "Total",
  payment: "Pay with PayPal",
  preparing: "Preparing payment…",
  confirming: "Confirming payment…",
  paid: "Paid",
  partiallyRefunded: "Partially refunded",
  retry: "Try again",
  failed: "Payment could not be completed",
  cancelled: "Payment was cancelled or authentication failed.",
  invalid: "Please check your ticket selection and contact details.",
  unavailable:
    "This ticket or quantity is no longer available. Please select again.",
  error: "We could not complete this request. Please try again.",
  auth: "Your sign-in session has expired. Please sign in again and retry.",
  success: "Payment complete",
  orderNumber: "Order number",
  lookupCode: "Guest lookup code",
  keepCode:
    "Save your order number and lookup code. Keep the code private; it is needed to view your tickets again.",
  copy: "Copy lookup code",
  copied: "Copied",
  lookup: "View my tickets",
  ticketNumber: "Ticket ID",
  validity: "Validity (Korea Standard Time, UTC+9)",
  immediate: "From issue date",
  policy: "Ticket information",
  delivery:
    "Tickets are issued online after payment. No physical delivery or shipping charge.",
  personal:
    "For the purchaser only. Tickets cannot be transferred or used by another person.",
  idPolicy:
    "Bring an original passport or other valid government-issued photo ID. Official mobile IDs must be verified live; photos, copies and screenshots are not accepted. Entry may be refused if identity or age cannot be verified. Missing ID alone does not mark a ticket as used or extend its validity; contact us about rescheduling or cancellation.",
  usePolicy:
    "One ticket is issued per purchased unit. Only mark it as used at the venue when receiving the service. Used tickets cannot be reused. Tickets expire at the end of their validity without an automatic refund. The service must end within three months of the product registration date, regardless of the purchase date or service start date.",
  refundPolicy:
    "Check the product description for service details, how to use it and cancellation conditions. Tickets cannot be used while cancellation is pending. Statutory cancellation and refund rights apply. Contact us with your order number for assistance.",
  consent: "I have read the ticket information and cancellation conditions.",
  contact: "Contact",
  terms: "Full terms and sales policy (Korean)",
  loading: "Loading…",
  available: "Available",
  used: "Used",
  expired: "Expired",
  canceled: "Canceled",
  suspended: "Unavailable while payment or cancellation is reviewed",
  notYetValid: "Not yet valid",
  use: "Mark as used",
  confirmUse:
    "Use this ticket now? This cannot be undone. Orders containing used tickets cannot be fully canceled. Confirm only when receiving the service.",
  cancel: "Go back",
  refresh: "Refresh tickets",
  noTickets:
    "No tickets have been issued yet. Please refresh or contact support.",
  next: "Next",
  previous: "Previous",
  lookupIntro:
    "Enter the order number and lookup code from your confirmation email.",
  cancelOrder: "Request cancellation",
  reason: "Cancellation reason",
  cancelSent: "Your cancellation request has been submitted.",
} as const;

type Messages = { [K in keyof typeof en]: string };
const ja: Messages = {
  title: "チケット",
  intro:
    "ウイスキー体験を見つけましょう。PayPalで米ドル（USD）決済をご利用いただけます。",
  language: "言語",
  empty: "現在販売中のチケットはありません。",
  back: "チケット一覧へ",
  details: "詳細を見る",
  soldOut: "売り切れ",
  quantity: "数量",
  remaining: "残数",
  limit: "お一人様の購入上限（全オプション・過去の購入を合算）",
  buy: "購入手続きへ",
  checkout: "ご注文",
  name: "氏名",
  idName: "身分証に記載された氏名（どの言語でも入力可）",
  birthDate: "身分証に記載された生年月日",
  adultTitle: "成人確認",
  adultContinue: "確認して詳細を見る",
  adultNotice:
    "成人限定のイベントです。身分証に記載された氏名・生年月日を正確に入力してください。氏名はどの言語でも入力できます。入力内容は注文とともに保存されます。当日は確認のため身分証の原本をご持参ください。",
  adultError:
    "成人の購入者の氏名と有効な生年月日を、身分証の記載どおりに入力してください。",
  phone: "電話番号（国番号を含む）",
  email: "メールアドレス",
  country: "国コード（半角英字2文字、例：JP、US）",
  note: "備考（任意）",
  total: "合計",
  payment: "PayPalで支払う",
  preparing: "お支払いを準備しています…",
  confirming: "お支払いを確認しています…",
  paid: "支払い済み",
  partiallyRefunded: "一部返金済み",
  retry: "再試行",
  failed: "お支払いを完了できませんでした",
  cancelled: "お支払いがキャンセルされたか、認証に失敗しました。",
  invalid: "チケット・数量・連絡先をご確認ください。",
  unavailable:
    "このチケットまたは数量は購入できなくなりました。選び直してください。",
  error: "処理を完了できませんでした。もう一度お試しください。",
  auth: "ログインの有効期限が切れました。再度ログインしてお試しください。",
  success: "お支払いが完了しました",
  orderNumber: "注文番号",
  lookupCode: "ゲスト照会コード",
  keepCode:
    "注文番号と照会コードを保存してください。チケットの再確認に必要です。コードを他人に共有しないでください。",
  copy: "照会コードをコピー",
  copied: "コピーしました",
  lookup: "チケットを確認",
  ticketNumber: "チケット番号",
  validity: "利用期間（韓国標準時、UTC+9）",
  immediate: "発行日から",
  policy: "チケットのご案内",
  delivery:
    "決済完了後にオンラインで発行されます。配送はなく、送料もかかりません。",
  personal: "購入者本人のみ利用可能です。他人への譲渡・代理利用はできません。",
  idPolicy:
    "パスポートなど有効な公的身分証明書の原本をご持参ください。公式モバイル身分証はリアルタイムの画面で確認し、写真・コピー・スクリーンショットは認められません。本人確認・年齢確認ができない場合、利用が制限されることがあります。身分証の未持参のみで使用済みとなったり、有効期限が延長されたりすることはありません。日程変更・キャンセルについてお問い合わせください。",
  usePolicy:
    "購入数ごとにチケットが発行されます。会場で実際にサービスを受ける際にのみ使用処理をしてください。使用済みチケットの再利用はできません。期間終了後は失効し、自動返金はありません。購入日・利用開始日にかかわらず、商品登録日から3か月以内にサービスの提供を終了します。",
  refundPolicy:
    "サービス内容・利用方法・キャンセル条件は商品説明をご確認ください。キャンセル申請中は利用できません。法令に基づく撤回・返金の権利は保証されます。お問い合わせの際は注文番号をお知らせください。",
  consent: "チケットの案内とキャンセル条件を確認しました。",
  contact: "お問い合わせ",
  terms: "利用規約・販売方針の全文（韓国語）",
  loading: "読み込み中…",
  available: "利用可能",
  used: "使用済み",
  expired: "期限切れ",
  canceled: "キャンセル済み",
  suspended: "決済・キャンセル状況の確認中",
  notYetValid: "利用開始前",
  use: "使用済みにする",
  confirmUse:
    "このチケットを使用済みにしますか？取り消すことはできません。使用済みチケットを含む注文は全額キャンセルできません。実際に利用する際にのみ確定してください。",
  cancel: "戻る",
  refresh: "チケットを再読み込み",
  noTickets:
    "まだチケットが発行されていません。再読み込みするかお問い合わせください。",
  next: "次へ",
  previous: "前へ",
  lookupIntro: "確認メールに記載された注文番号と照会コードを入力してください。",
  cancelOrder: "キャンセルを申請",
  reason: "キャンセル理由",
  cancelSent: "キャンセル申請を受け付けました。",
};

export const ticketLanguages = { en: "English", ja: "日本語" } as const;
export type TicketLocale = keyof typeof ticketLanguages;
export const ticketMessages: Record<TicketLocale, Messages> = { en, ja };
export const FOREIGN_TICKET_PATH = "/foreign/ticket-product";
export function ticketLocale(value?: string): TicketLocale {
  return value && Object.hasOwn(ticketLanguages, value)
    ? (value as TicketLocale)
    : "en";
}
export function ticketHref(
  locale: TicketLocale,
  suffix = "",
  query: Record<string, string> = {},
) {
  return `${FOREIGN_TICKET_PATH}${suffix}?${new URLSearchParams({ ...query, lang: locale })}`;
}
export function usd(value: number | undefined, locale: TicketLocale) {
  return value == null
    ? "—"
    : new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "USD",
        currencyDisplay: "code",
      }).format(value);
}
