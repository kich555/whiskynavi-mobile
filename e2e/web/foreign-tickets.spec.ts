import { test, expect } from "./fixtures";
for (const lang of ["en", "ja"] as const) {
  test(`foreign ${lang} adult entry and PayPal preparation`, async ({
    page,
  }) => {
    const sale = {
      id: 1,
      name: lang === "en" ? "Whisky experience" : "ウイスキー体験",
      description: "Experience",
      salePrice: 10.25,
      saleStatus: "OPEN",
      availableQuantity: 5,
      maxOrderQuantity: 2,
      adultVerificationRequired: true,
    };
    await page.route("**/api/2.0/foreign/ticket-products/**", (route) =>
      route.fulfill({ json: sale }),
    );
    let body: Record<string, unknown> | undefined;
    await page.route(
      "**/api/2.0/ticket-product-orders/toss/tickets",
      async (route) => {
        body = route.request().postDataJSON();
        await route.fulfill({
          json: {
            ticket: {
              currency: "USD",
              paymentMethod: "PAYPAL",
              clientKey: "test_key",
              pgOrderId: "order",
              paypalVariantKey: "PAYPAL",
              amount: 10.25,
              paymentItems: [
                { name: "Ticket", quantity: 1, unitAmount: 10.25 },
              ],
              successUrl: "https://whiskynavi.com/success",
              failUrl: "https://whiskynavi.com/fail",
            },
          },
        });
      },
    );
    await page.goto(`/foreign/ticket-product/1?lang=${lang}`);
    const fields = page.getByRole("textbox");
    await fields.nth(0).fill("Visitor");
    await fields.nth(1).fill("2020-01-01");
    const verify = page.getByRole("button", {
      name: lang === "en" ? "Verify and view ticket" : "確認して詳細を見る",
    });
    await expect(verify).toBeDisabled();
    await fields.nth(1).fill("1990-01-01");
    await verify.click();
    await page.getByRole("textbox", { name: /Quantity|数量/ }).fill("1");
    await page
      .getByRole("textbox", {
        name: lang === "en" ? "Email" : "メールアドレス",
        exact: true,
      })
      .fill("visitor@example.test");
    await page
      .getByRole("textbox", { name: /Phone number|電話番号/ })
      .fill("+819012345678");
    await page
      .getByRole("textbox", { name: /Country code|国コード/ })
      .fill("JP");
    await page.getByRole("checkbox").click();
    await page
      .getByRole("button", {
        name: lang === "en" ? "Pay with PayPal" : "PayPalで支払う",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(/foreign\/ticket-product\/payment/);
    expect(body).toMatchObject({
      locale: lang,
      birthDate: "1990-01-01",
      customerName: "Visitor",
      items: [{ quantity: 1 }],
    });
  });
}
