import { useRef, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import {
  postApiV2TicketProductOrdersTossConfirm,
  type UserGeneralItemDeliveryOrderResponse,
} from "@/apis/generated/api";
import { matchesCallback, validatePaymentReturn } from "@/lib/callback-policy";
import { Action, Label, NavLink, Screen } from "@/components/native/ui";
import { foreignPayment, paypalHtml } from "./payment";
import { ticketMessages, ticketHref, usd } from "./i18n";
export default function ForeignProvider() {
  const [flow] = useState(foreignPayment.get),
    [result, setResult] = useState<UserGeneralItemDeliveryOrderResponse>(),
    [error, setError] = useState(false),
    [failed, setFailed] = useState(false),
    [pending, setPending] = useState(false);
  const [hasConfirmation, setHasConfirmation] = useState(false);
  const confirmation = useRef<ReturnType<typeof validatePaymentReturn> | null>(
      null,
    ),
    busy = useRef(false);
  const t = ticketMessages[flow?.locale ?? "en"];
  async function confirm() {
    if (!confirmation.current || busy.current) return;
    busy.current = true;
    setPending(true);
    setError(false);
    try {
      const { data } = await postApiV2TicketProductOrdersTossConfirm(
        confirmation.current,
        {
          headers: {
            "Idempotency-Key": `confirm-${confirmation.current.pgOrderId}`,
          },
        },
      );
      setResult(data);
      foreignPayment.set(null);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  if (!flow)
    return (
      <Screen title={t.failed}>
        <NavLink href={ticketHref("en")}>{t.back}</NavLink>
      </Screen>
    );
  if (result)
    return (
      <Screen title={t.success}>
        <Label>
          {t.orderNumber}: {result.order?.orderNumber}
        </Label>
        <Label>
          {t.total}: {usd(result.paidAmount, flow.locale)}
        </Label>
        {result.guestOrderToken ? (
          <>
            <Label>
              {t.lookupCode}: {result.guestOrderToken}
            </Label>
            <Label>{t.keepCode}</Label>
            <NavLink href="/orders/guest">{t.lookup}</NavLink>
          </>
        ) : (
          <NavLink href="/my-page/ticket-orders">{t.lookup}</NavLink>
        )}
        <NavLink href={ticketHref(flow.locale)}>{t.back}</NavLink>
      </Screen>
    );
  if (failed || hasConfirmation)
    return (
      <Screen title={pending ? t.confirming : t.failed}>
        {error || failed ? <Label>{t.cancelled}</Label> : null}
        {hasConfirmation ? (
          <Action
            title={t.retry}
            disabled={pending}
            onPress={() => void confirm()}
          />
        ) : null}
        <NavLink href={ticketHref(flow.locale)}>{t.back}</NavLink>
      </Screen>
    );
  let html: string;
  try {
    html = paypalHtml(flow);
  } catch {
    return (
      <Screen title={t.failed}>
        <Label>{t.error}</Label>
        <NavLink href={ticketHref(flow.locale)}>{t.back}</NavLink>
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <WebView
        source={{
          html,
          baseUrl: new URL(flow.ticket.successUrl!).origin,
        }}
        originWhitelist={[
          "https://*.paypal.com",
          "https://*.tosspayments.com",
          new URL(flow.ticket.successUrl!).origin,
          new URL(flow.ticket.failUrl!).origin,
          "about:blank",
        ]}
        setSupportMultipleWindows={false}
        onError={() => setFailed(true)}
        onShouldStartLoadWithRequest={({ url }) => {
          if (
            url === "about:blank" ||
            url === `${new URL(flow.ticket.successUrl!).origin}/`
          )
            return true;
          if (matchesCallback(url, flow.ticket.successUrl!)) {
            try {
              confirmation.current = validatePaymentReturn(url, {
                successUrl: flow.ticket.successUrl!,
                pgOrderId: flow.ticket.pgOrderId!,
                amount: flow.ticket.amount!,
              });
              setHasConfirmation(true);
              void confirm();
            } catch {
              setFailed(true);
            }
            return false;
          }
          if (matchesCallback(url, flow.ticket.failUrl!)) {
            setFailed(true);
            return false;
          }
          try {
            const target = new URL(url);
            return (
              target.protocol === "https:" &&
              (target.hostname === "paypal.com" ||
                target.hostname.endsWith(".paypal.com") ||
                target.hostname === "tosspayments.com" ||
                target.hostname.endsWith(".tosspayments.com"))
            );
          } catch {
            return false;
          }
        }}
      />
    </View>
  );
}
