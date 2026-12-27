import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type {
  BottleResponse,
  PostResponse,
  SmartOrderProductResponse,
  UserAnnouncementResponse,
  UserBottleReservationNoticePublicResponse,
  UserGeneralProductResponse,
} from "@/apis/generated/api";
import type { FeedPage } from "@/lib/infinite-feed";

type Identifiable = { id?: number };

function findInInfinitePages<T extends Identifiable>(
  data: unknown,
  id: number,
): T | undefined {
  if (!data || typeof data !== "object" || !("pages" in data)) return undefined;
  const pages = (data as InfiniteData<FeedPage<T>>).pages;
  if (!Array.isArray(pages)) return undefined;
  for (const page of pages) {
    if (!page || typeof page !== "object" || !Array.isArray(page.content)) {
      continue;
    }
    const found = page.content.find((item) => item && item.id === id);
    if (found) return found;
  }
  return undefined;
}

function findInEnvelopeContent<T extends Identifiable>(
  data: unknown,
  id: number,
): T | undefined {
  if (!data || typeof data !== "object" || !("data" in data)) return undefined;
  const inner = (data as { data?: unknown }).data;
  if (!inner || typeof inner !== "object") return undefined;
  if (Array.isArray(inner)) {
    return (inner as T[]).find((item) => item && item.id === id);
  }
  const content = (inner as { content?: unknown }).content;
  if (!Array.isArray(content)) return undefined;
  return (content as T[]).find((item) => item && item.id === id);
}

export function findCachedBottle(
  client: QueryClient,
  id: number,
): BottleResponse | undefined {
  if (!Number.isSafeInteger(id) || id <= 0) return undefined;

  for (const [, data] of client.getQueriesData({ queryKey: ["bottles"] })) {
    const found = findInInfinitePages<BottleResponse>(data, id);
    if (found) return found;
  }

  const fromHome = findInEnvelopeContent<BottleResponse>(
    client.getQueryData(["home", "bottles"]),
    id,
  );
  if (fromHome) return fromHome;

  for (const [, data] of client.getQueriesData({
    queryKey: ["brand-products"],
  })) {
    const found = findInEnvelopeContent<BottleResponse>(data, id);
    if (found) return found;
  }

  return undefined;
}

export function findCachedPost(
  client: QueryClient,
  board: string,
  id: number,
  announcement: boolean,
): PostResponse | UserAnnouncementResponse | undefined {
  if (!Number.isSafeInteger(id) || id <= 0) return undefined;

  if (announcement) {
    if (board === "global") {
      for (const [, data] of client.getQueriesData({
        queryKey: ["global-notices"],
      })) {
        const found = findInInfinitePages<UserAnnouncementResponse>(data, id);
        if (found) return found;
      }
      return undefined;
    }

    const fromPinned = findInEnvelopeContent<UserAnnouncementResponse>(
      client.getQueryData(["pinned", board]),
      id,
    );
    if (fromPinned) return fromPinned;

    for (const [key, data] of client.getQueriesData({
      queryKey: ["board-list", board],
    })) {
      if (Array.isArray(key) && key[4] !== "announcements") continue;
      const found = findInInfinitePages<UserAnnouncementResponse>(data, id);
      if (found) return found;
    }
    return undefined;
  }

  for (const [key, data] of client.getQueriesData({
    queryKey: ["board-list", board],
  })) {
    if (Array.isArray(key) && key[4] === "announcements") continue;
    const found = findInInfinitePages<PostResponse>(data, id);
    if (found) return found;
  }
  return undefined;
}

export function findCachedProduct(
  client: QueryClient,
  channel: "general" | "ticket" | "smart",
  id: number,
): UserGeneralProductResponse | SmartOrderProductResponse | undefined {
  if (!Number.isSafeInteger(id) || id <= 0) return undefined;

  for (const [, data] of client.getQueriesData({
    queryKey: ["catalog", channel],
  })) {
    const found = findInInfinitePages<
      UserGeneralProductResponse | SmartOrderProductResponse
    >(data, id);
    if (found) return found;
  }
  return undefined;
}

export function findCachedReservationNotice(
  client: QueryClient,
  id: number,
): UserBottleReservationNoticePublicResponse | undefined {
  if (!Number.isSafeInteger(id) || id <= 0) return undefined;

  for (const [, data] of client.getQueriesData({
    queryKey: ["reservation-notices"],
  })) {
    const found =
      findInInfinitePages<UserBottleReservationNoticePublicResponse>(data, id);
    if (found) return found;
  }

  return findInEnvelopeContent<UserBottleReservationNoticePublicResponse>(
    client.getQueryData(["reservation-ended"]),
    id,
  );
}
