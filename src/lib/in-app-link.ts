const IN_APP_WEB_ORIGINS = new Set([
  "https://whiskynavi.com",
  "https://www.whiskynavi.com",
]);

const RELATIVE_ORIGIN = "https://whiskynavi.com";

const SUPPORTED_IN_APP_PATTERNS: readonly RegExp[] = [
  /^\/$/,
  /^\/archive(?:\/\d+)?$/,
  /^\/brand$/,
  /^\/about$/,
  /^\/terms$/,
  /^\/shop$/,
  /^\/general-items(?:\/(?:cart(?:\/order)?|delivery-order|\d+))?$/,
  /^\/ticket-products(?:\/(?:order|\d+))?$/,
  /^\/smart-order(?:\/\d+(?:\/order)?)?$/,
  /^\/smart-orders\/\d+$/,
  /^\/reservation(?:\/\d+)?$/,
  /^\/board\/(?:community|news)(?:\/(?:posts\/(?:new|\d+(?:\/edit)?)|announcements\/\d+))?$/,
  /^\/notices(?:\/\d+)?$/,
  /^\/stories(?:\/[^/]+)?$/,
  /^\/my-page(?:\/(?:profile|membership|business|faq|inquiries(?:\/(?:new|\d+))?|orders|order\/\d+|reservations(?:\/\d+)?|ticket-orders(?:\/\d+)?))?$/,
  /^\/orders\/guest$/,
  /^\/foreign\/ticket-product(?:\/\d+)?$/,
  /^\/(?:sign-in|sign-up|find-password)$/,
];

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

function isSupportedInAppPath(pathname: string): boolean {
  return SUPPORTED_IN_APP_PATTERNS.some((pattern) => pattern.test(pathname));
}

function configuredWebOrigin(webBaseUrl?: string): string | null {
  const candidate = webBaseUrl ?? process.env.EXPO_PUBLIC_WEB_BASE_URL;
  if (!candidate) return null;
  try {
    return new URL(candidate).origin.toLowerCase();
  } catch {
    return null;
  }
}

export function resolveInAppPath(
  raw?: string | null,
  webBaseUrl?: string,
): string | null {
  const value = raw?.trim();
  if (!value) return null;

  if (value.startsWith("/")) {
    if (value.startsWith("//") || value.startsWith("/\\")) return null;
    try {
      const parsed = new URL(value, RELATIVE_ORIGIN);
      if (parsed.origin !== RELATIVE_ORIGIN) return null;
      const pathname = normalizePathname(parsed.pathname);
      if (!isSupportedInAppPath(pathname)) return null;
      return `${pathname}${parsed.search}`;
    } catch {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }

  const origin = parsed.origin.toLowerCase();
  const configured = configuredWebOrigin(webBaseUrl);

  const isAllowedOrigin =
    IN_APP_WEB_ORIGINS.has(origin) ||
    (configured != null && origin === configured);

  if (!isAllowedOrigin) return null;

  const pathname = normalizePathname(parsed.pathname);
  if (!isSupportedInAppPath(pathname)) return null;

  return `${pathname}${parsed.search}`;
}
