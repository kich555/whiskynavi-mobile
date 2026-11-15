import { test, expect } from "./fixtures";
for (const width of [390, 1440])
  test(`menu fills viewport and uses logo back header at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/archive");
    const opener = page.getByRole("button", { name: "메뉴 열기", exact: true });
    await opener.click();
    const panel = page.getByTestId("dropdown-sheet");
    await expect
      .poll(async () => {
        const b = await panel.boundingBox();
        return b ? Math.round(b.y) : -1;
      })
      .toBe(0);
    const box = (await panel.boundingBox())!;
    expect(box.x).toBe(0);
    expect(box.width).toBe(width);
    expect(box.height).toBe(850);
    await expect(
      page.getByRole("button", { name: "완료", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("dialog").getByRole("img", { name: "WHISKYNAVI" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "메뉴 닫기", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
