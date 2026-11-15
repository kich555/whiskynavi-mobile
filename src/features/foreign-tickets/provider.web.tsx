import { Label, NavLink, Screen } from "@/components/native/ui";
import { foreignPayment } from "./payment";
import { ticketHref } from "./i18n";
export default function ForeignProvider() {
  const locale = foreignPayment.get()?.locale ?? "en";
  return (
    <Screen title="PayPal">
      <Label>
        {locale === "ja"
          ? "PayPal決済はiOS・Androidアプリで続けてください。"
          : "Continue PayPal checkout in the iOS or Android app."}
      </Label>
      <NavLink href={ticketHref(locale)}>
        {locale === "ja" ? "チケット一覧へ" : "Back to tickets"}
      </NavLink>
    </Screen>
  );
}
