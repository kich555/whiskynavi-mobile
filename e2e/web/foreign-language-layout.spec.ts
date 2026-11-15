import { test, expect } from "./fixtures";
for (const width of [390, 1440]) {
  test(`first language switch keeps pagination stable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    let release!: () => void;
    const hold = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/2.0/foreign/ticket-products?**", async (route) => {
      if (new URL(route.request().url()).searchParams.get("locale") === "ja")
        await hold;
      await route.fulfill({
        json: { content: [], page: { totalPages: 0, totalElements: 0 } },
      });
    });
    await page.goto(
      `${process.env.LAYOUT_BASE_URL ?? ""}/foreign/ticket-product?lang=en`,
    );
    await expect(
      page.getByText("No tickets are currently available.", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "日本語", exact: true }).click();
    const previous = page.getByRole("button", { name: "前へ", exact: true });
    await expect(previous).toBeVisible();
    const loadingY = (await previous.boundingBox())!.y;
    release();
    await expect(
      page.getByText("現在販売中のチケットはありません。", { exact: true }),
    ).toBeVisible();
    const settledY = (await previous.boundingBox())!.y;
    console.log(
      JSON.stringify({
        width,
        loadingY,
        settledY,
        shift: Math.abs(loadingY - settledY),
      }),
    );
    expect(Math.abs(loadingY - settledY)).toBeLessThanOrEqual(1);
  });
}
