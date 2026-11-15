import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";
import {
  paypalHtml,
  validatePaypalTicket,
  type ForeignPayment,
} from "../src/features/foreign-tickets/payment";
const flow: ForeignPayment = {
  locale: "ja",
  name: "Buyer",
  email: "buyer@example.test",
  country: "JP",
  ticket: {
    currency: "USD",
    paymentMethod: "PAYPAL",
    clientKey: "test_key",
    pgOrderId: "order",
    paypalVariantKey: "PAYPAL",
    amount: 20.5,
    paymentItems: [{ name: "Ticket", quantity: 2, unitAmount: 10.25 }],
    successUrl: "https://whiskynavi.com/success",
    failUrl: "https://whiskynavi.com/fail",
  },
};
describe("foreign checkout payment contract", () => {
  it.each([
    { currency: "KRW" },
    { paymentMethod: "CARD" },
    { amount: 21 },
    { amount: NaN },
    { paymentItems: [{ name: "Ticket", quantity: 1.5, unitAmount: 10 }] },
    { successUrl: "javascript:alert(1)" },
    { expiresAt: "2000-01-01" },
  ])("rejects invalid ticket %j", (patch) =>
    expect(() => validatePaypalTicket({ ...flow.ticket, ...patch })).toThrow(),
  );
  it("renders USD PayPal widgets and submits an itemized foreign payment", async () => {
    let request: unknown;
    const calls: unknown[] = [];
    const widgets = {
      setAmount: async (x: unknown) => {
        calls.push(x);
      },
      renderPaymentMethods: async (x: unknown) => {
        calls.push(x);
      },
      renderAgreement: async () => {},
      requestPayment: async (x: unknown) => {
        request = x;
      },
    };
    const factory = Object.assign(() => ({ widgets: () => widgets }), {
      ANONYMOUS: "anon",
    });
    const button: { onclick?: () => Promise<void>; textContent?: string } = {};
    const html = paypalHtml(flow);
    const script = html.match(/<script>([\s\S]*)<\/script>/)![1];
    runInNewContext(script, {
      TossPayments: factory,
      document: {
        getElementById: (id: string) => (id === "pay" ? button : {}),
      },
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    await button.onclick!();
    expect(calls[0]).toEqual({ currency: "USD", value: 20.5 });
    expect(request).toMatchObject({
      orderId: "order",
      foreignEasyPay: {
        country: "JP",
        products: [{ currency: "USD", quantity: 2, unitAmount: 10.25 }],
      },
    });
    expect(button.textContent).toBe("PayPalで支払う");
  });
  it("escapes buyer text in inline JavaScript", () => {
    expect(
      paypalHtml({ ...flow, name: "</script><script>alert(1)</script>" }).match(
        /<script>/g,
      ),
    ).toHaveLength(1);
  });
});
