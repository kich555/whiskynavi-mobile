import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import {
  findCachedBottle,
  findCachedPost,
  findCachedProduct,
  findCachedReservationNotice,
} from "@/lib/detail-cache";

describe("detail cache seeding helpers", () => {
  it("finds bottles from infinite archive pages, home bottles, and brand products", () => {
    const client = new QueryClient();
    client.setQueryData(["bottles", { sort: "BOTTLED_DATE" }], {
      pages: [
        { content: [{ id: 1, name: "Archive Bottle 1" }] },
        { content: [{ id: 2, name: "Archive Bottle 2" }] },
      ],
      pageParams: [0, 1],
    });
    client.setQueryData(["home", "bottles"], {
      data: { content: [{ id: 3, name: "Home Bottle 3" }] },
    });
    client.setQueryData(["brand-products", "WhiskyNavi", "Single Cask"], {
      data: { content: [{ id: 4, name: "Brand Bottle 4" }] },
    });

    expect(findCachedBottle(client, 2)?.name).toBe("Archive Bottle 2");
    expect(findCachedBottle(client, 3)?.name).toBe("Home Bottle 3");
    expect(findCachedBottle(client, 4)?.name).toBe("Brand Bottle 4");
    expect(findCachedBottle(client, 999)).toBeUndefined();
    expect(findCachedBottle(client, 0)).toBeUndefined();
  });

  it("finds posts and announcements separately without cross-contaminating resources", () => {
    const client = new QueryClient();
    client.setQueryData(["board-list", "community", "", undefined, "posts"], {
      pages: [{ content: [{ id: 10, title: "Community Post 10" }] }],
      pageParams: [0],
    });
    client.setQueryData(
      ["board-list", "community", "", undefined, "announcements"],
      {
        pages: [{ content: [{ id: 10, title: "Board Notice 10" }] }],
        pageParams: [0],
      },
    );
    client.setQueryData(["pinned", "news"], {
      data: { content: [{ id: 20, title: "Pinned News Notice" }] },
    });
    client.setQueryData(["global-notices"], {
      pages: [{ content: [{ id: 30, title: "Global Notice 30" }] }],
      pageParams: [0],
    });

    expect(findCachedPost(client, "community", 10, false)?.title).toBe(
      "Community Post 10",
    );
    expect(findCachedPost(client, "community", 10, true)?.title).toBe(
      "Board Notice 10",
    );
    expect(findCachedPost(client, "news", 20, true)?.title).toBe(
      "Pinned News Notice",
    );
    expect(findCachedPost(client, "global", 30, true)?.title).toBe(
      "Global Notice 30",
    );
    expect(findCachedPost(client, "news", 999, false)).toBeUndefined();
  });

  it("finds products per channel and reservation notices from active or ended caches", () => {
    const client = new QueryClient();
    client.setQueryData(["catalog", "general"], {
      pages: [{ content: [{ id: 5, name: "Tasting Glass" }] }],
      pageParams: [0],
    });
    client.setQueryData(["reservation-notices"], {
      pages: [{ content: [{ id: 7, noticeName: "Active Notice" }] }],
      pageParams: [0],
    });
    client.setQueryData(["reservation-ended"], {
      data: [{ id: 8, noticeName: "Ended Notice" }],
    });

    expect(findCachedProduct(client, "general", 5)?.name).toBe("Tasting Glass");
    expect(findCachedProduct(client, "smart", 5)).toBeUndefined();
    expect(findCachedReservationNotice(client, 7)?.noticeName).toBe(
      "Active Notice",
    );
    expect(findCachedReservationNotice(client, 8)?.noticeName).toBe(
      "Ended Notice",
    );
  });

  it("safely ignores malformed or partial cache payloads", () => {
    const client = new QueryClient();
    client.setQueryData(["bottles", {}], { pages: [null, { content: "bad" }] });
    client.setQueryData(["home", "bottles"], { data: null });
    client.setQueryData(["reservation-ended"], "unexpected");

    expect(findCachedBottle(client, 1)).toBeUndefined();
    expect(findCachedReservationNotice(client, 1)).toBeUndefined();
  });
});
