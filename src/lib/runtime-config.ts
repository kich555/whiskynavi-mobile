const PROD_API_HOSTS: Record<string, true> = {
  "whiskynavi.com": true,
  "www.whiskynavi.com": true,
  "api.whiskynavi.com": true,
};
export const API_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://api.whiskynavi.com";
export const E2E_MODE = process.env.EXPO_PUBLIC_E2E_MODE === "1";
export const E2E_TARGET = process.env.EXPO_PUBLIC_E2E_TARGET ?? "fixture";
if (E2E_MODE) {
  const parsed = new URL(API_URL);
  if (E2E_TARGET === "qa") {
    if (PROD_API_HOSTS[parsed.hostname.toLowerCase()])
      throw new Error("QA E2E mode must never target production API hosts.");
  } else if (
    parsed.hostname !== "127.0.0.1" ||
    parsed.protocol !== "http:" ||
    parsed.port !== "8787"
  ) {
    throw new Error(
      "E2E API origin must be the isolated loopback fixture server.",
    );
  }
}
