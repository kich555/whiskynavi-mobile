import type { UserOrderTicketResponse } from "@/apis/generated/api";
import { ticketMessages, type TicketLocale } from "./i18n";
export type ForeignPayment = {
  ticket: UserOrderTicketResponse;
  locale: TicketLocale;
  name: string;
  email: string;
  country: string;
};
let current: ForeignPayment | null = null;
export const foreignPayment = {
  get: () => current,
  set: (value: ForeignPayment | null) => {
    current = value;
  },
};
export function validatePaypalTicket(t: UserOrderTicketResponse) {
  if (
    t.currency !== "USD" ||
    t.paymentMethod !== "PAYPAL" ||
    !t.clientKey ||
    !t.pgOrderId ||
    !t.paypalVariantKey ||
    !Number.isFinite(t.amount) ||
    (t.amount ?? 0) <= 0 ||
    !t.paymentItems?.length ||
    t.paymentItems.some(
      (i) =>
        !i.name ||
        !Number.isSafeInteger(i.quantity) ||
        (i.quantity ?? 0) <= 0 ||
        !Number.isFinite(i.unitAmount) ||
        (i.unitAmount ?? 0) <= 0,
    ) ||
    t.paymentItems.reduce(
      (sum, i) => sum + Math.round(i.unitAmount! * 100) * i.quantity!,
      0,
    ) !== Math.round(t.amount! * 100)
  )
    throw new Error("INVALID_PAYPAL_TICKET");
  for (const url of [t.successUrl, t.failUrl])
    if (!url || new URL(url).protocol !== "https:")
      throw new Error("INVALID_PAYPAL_CALLBACK");
  if (t.expiresAt && Date.parse(t.expiresAt) <= Date.now())
    throw new Error("EXPIRED_PAYPAL_TICKET");
  return t;
}
export function paypalHtml(flow: ForeignPayment) {
  const t = validatePaypalTicket(flow.ticket),
    messages = ticketMessages[flow.locale];
  const data = JSON.stringify({
    ticket: t,
    name: flow.name,
    email: flow.email,
    country: flow.country,
    pay: messages.payment,
    error: messages.error,
  }).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="${flow.locale}"><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="methods"></div><div id="agreement"></div><button id="pay" disabled style="width:100%;min-height:48px"></button><p id="status" role="alert"></p><script src="https://js.tosspayments.com/v2/standard"></script><script>
const data=${data}; const t=data.ticket; const button=document.getElementById('pay'); button.textContent=data.pay;
(async()=>{ const widgets=TossPayments(t.clientKey).widgets({customerKey:TossPayments.ANONYMOUS}); await widgets.setAmount({currency:'USD',value:t.amount}); await widgets.renderPaymentMethods({selector:'#methods',variantKey:t.paypalVariantKey}); await widgets.renderAgreement({selector:'#agreement',variantKey:'AGREEMENT'}); button.disabled=false; button.onclick=async()=>{button.disabled=true;try{await widgets.requestPayment({orderId:t.pgOrderId,orderName:t.orderName,successUrl:t.successUrl,failUrl:t.failUrl,customerName:data.name,customerEmail:data.email,foreignEasyPay:{country:data.country,products:t.paymentItems.map(i=>({name:i.name,quantity:i.quantity,unitAmount:i.unitAmount,currency:'USD'}))}});}catch{document.getElementById('status').textContent=data.error;button.disabled=false;}};})().catch(()=>{document.getElementById('status').textContent=data.error;});
</script></body></html>`;
}
