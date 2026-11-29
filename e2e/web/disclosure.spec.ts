import type { Locator } from "@playwright/test";
import { test, expect, login } from "./fixtures";
import library from "../../src/data/editorial/library.json";

async function sampleToggle(button: Locator) {
  return button.evaluate((element) => {
    const panel = element.parentElement!;
    const samples: number[] = [];
    (element as HTMLElement).click();
    return new Promise<number[]>((resolve) => {
      const start = performance.now();
      const sample = () => {
        samples.push(
          panel
            .querySelector('[data-testid="disclosure-body"]')
            ?.getBoundingClientRect().height ?? 0,
        );
        if (performance.now() - start >= 350) resolve(samples);
        else requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
  });
}

test("FAQ animates layout in both directions and survives interrupted toggles", async ({
  page,
}) => {
  await login(page, "/my-page/faq");
  const button = page.getByRole("button", {
    name: "주문은 어떻게 하나요?",
    exact: true,
  });
  const opened = await sampleToggle(button);
  const full = opened.at(-1)!;
  expect(full).toBeGreaterThan(20);
  expect(opened.some((height) => height > 1 && height < full - 1)).toBe(true);
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const closed = await sampleToggle(button);
  expect(closed.some((height) => height > 1 && height < full - 1)).toBe(true);
  expect(closed.at(-1)).toBe(0);
  await expect(button.locator("..").getByTestId("disclosure-body")).toHaveCount(
    0,
  );
  await button.evaluate(async (element) => {
    (element as HTMLElement).click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    (element as HTMLElement).click();
    await new Promise((resolve) => setTimeout(resolve, 30));
    (element as HTMLElement).click();
  });
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(
    button.locator("..").getByTestId("disclosure-body"),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  const body = button.locator("..").getByTestId("disclosure-body");
  await expect
    .poll(async () => {
      const heights = await body.evaluate((element) => [
        element.getBoundingClientRect().height,
        element.firstElementChild!.getBoundingClientRect().height,
      ]);
      return Math.abs(heights[0] - heights[1]);
    })
    .toBeLessThan(1);
  await page.screenshot({
    path: ".impeccable/review/disclosure/faq-open-web.png",
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("FAQ reaches both states without intermediate layout motion", async ({
    page,
  }) => {
    await login(page, "/my-page/faq");
    const button = page.getByRole("button", {
      name: "주문은 어떻게 하나요?",
      exact: true,
    });
    const opened = await sampleToggle(button);
    const full = opened.at(-1)!;
    expect(full).toBeGreaterThan(20);
    expect(
      opened.every((height) => height <= 1 || Math.abs(height - full) < 1),
    ).toBe(true);
    const closed = await sampleToggle(button);
    expect(
      closed.every((height) => height <= 1 || Math.abs(height - full) < 1),
    ).toBe(true);
    await expect(
      button.locator("..").getByTestId("disclosure-body"),
    ).toHaveCount(0);
  });
});

test("archive accordion retains search and selection after collapsing", async ({
  page,
}) => {
  await page.goto("/archive");
  await page.getByRole("button", { name: "필터", exact: true }).click();
  const brand = page.getByRole("button", { name: "브랜드", exact: true });
  const input = page.getByRole("textbox", { name: "브랜드 검색", exact: true });
  await expect(input).toBeVisible();
  await input.fill("Whisky");
  await brand.click();
  await expect(input).toHaveCount(0);
  await brand.click();
  await expect(input).toHaveValue("Whisky");
  await page
    .getByRole("button", { name: "필터 뒤로가기", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("story table of contents opens and closes with accessible state", async ({
  page,
}) => {
  const story = library.find(
    (item) => item.status === "ready" && item.toc.length > 0,
  )!;
  await page.goto(`/stories/${story.slug}`);
  const toggle = page.getByRole("button", { name: /^이 글의 순서/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.getByRole("button", { name: story.toc[0].title, exact: true }),
  ).toBeVisible();
  await toggle.click();
  await expect(
    page.getByRole("button", { name: story.toc[0].title, exact: true }),
  ).toHaveCount(0);
});
