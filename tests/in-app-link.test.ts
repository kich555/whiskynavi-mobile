import { describe, expect, it } from "vitest";
import { resolveInAppPath } from "../src/lib/in-app-link";

describe("resolveInAppPath", () => {
  it("resolves supported relative paths and normalizes trailing slashes", () => {
    expect(resolveInAppPath("/archive/236")).toBe("/archive/236");
    expect(resolveInAppPath("/archive/236/")).toBe("/archive/236");
    expect(resolveInAppPath("/shop?channel=general")).toBe(
      "/shop?channel=general",
    );
    expect(resolveInAppPath("/")).toBe("/");
  });

  it("converts whiskynavi.com and www.whiskynavi.com URLs to in-app paths", () => {
    expect(resolveInAppPath("https://www.whiskynavi.com/archive/202")).toBe(
      "/archive/202",
    );
    expect(resolveInAppPath("https://www.whiskynavi.com/archive/236/")).toBe(
      "/archive/236",
    );
    expect(resolveInAppPath("https://whiskynavi.com/reservation/12")).toBe(
      "/reservation/12",
    );
    expect(
      resolveInAppPath("https://www.whiskynavi.com/board/news/posts/42"),
    ).toBe("/board/news/posts/42");
    expect(
      resolveInAppPath("https://www.whiskynavi.com/shop?channel=ticket"),
    ).toBe("/shop?channel=ticket");
  });

  it("supports a configured web base URL origin (e.g. QA) and rejects mismatched ports", () => {
    expect(
      resolveInAppPath(
        "https://qa.whiskynavi.com/archive/99",
        "https://qa.whiskynavi.com",
      ),
    ).toBe("/archive/99");
    expect(
      resolveInAppPath(
        "http://qa.whiskynavi.com:3000/archive/99",
        "http://qa.whiskynavi.com:3000",
      ),
    ).toBe("/archive/99");
    expect(
      resolveInAppPath(
        "http://qa.whiskynavi.com:9999/archive/99",
        "http://qa.whiskynavi.com:3000",
      ),
    ).toBeNull();
    expect(
      resolveInAppPath("https://www.whiskynavi.com:8443/archive/236"),
    ).toBeNull();
  });

  it("rejects external URLs, backslash/protocol-relative URLs, unsupported paths, and callbacks", () => {
    expect(resolveInAppPath("https://instagram.com/whiskynavi")).toBeNull();
    expect(resolveInAppPath("//www.whiskynavi.com/archive/236")).toBeNull();
    expect(resolveInAppPath("/\\evil.com/archive/236")).toBeNull();
    expect(resolveInAppPath("/\\evil.com")).toBeNull();
    expect(
      resolveInAppPath("http://www.whiskynavi.com/archive/236"),
    ).toBeNull();
    expect(resolveInAppPath("/unknown-campaign")).toBeNull();
    expect(resolveInAppPath("/nice/callback")).toBeNull();
    expect(resolveInAppPath("/orders/payment/success")).toBeNull();
    expect(
      resolveInAppPath("https://www.whiskynavi.com/unknown-campaign"),
    ).toBeNull();
    expect(
      resolveInAppPath("https://www.whiskynavi.com/nice/callback"),
    ).toBeNull();
    expect(
      resolveInAppPath("https://www.whiskynavi.com/orders/payment/success"),
    ).toBeNull();
    expect(resolveInAppPath("")).toBeNull();
    expect(resolveInAppPath(undefined)).toBeNull();
  });
});
