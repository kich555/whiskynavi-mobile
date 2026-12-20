import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const PROD_HOSTS = {
  "whiskynavi.com": true,
  "www.whiskynavi.com": true,
  "api.whiskynavi.com": true,
};

export function parseDotEnv(text) {
  const result = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

export function assertNonProdApiOrigin(apiUrl) {
  if (!apiUrl || typeof apiUrl !== "string")
    throw new Error("QA_TARGET_API_URL_REQUIRED");
  let parsed;
  try {
    parsed = new URL(apiUrl);
  } catch {
    throw new Error("QA_TARGET_API_URL_INVALID");
  }
  if (!["http:", "https:"].includes(parsed.protocol))
    throw new Error("QA_TARGET_API_URL_INVALID");
  if (PROD_HOSTS[parsed.hostname.toLowerCase()])
    throw new Error("QA_TARGET_PROD_REJECTED");
  return parsed.origin;
}

export function loadQaTargetConfig({
  cwd = process.cwd(),
  env = process.env,
} = {}) {
  const candidates = [];
  if (env.QA_E2E_ENV_ROOT) {
    candidates.push(resolve(env.QA_E2E_ENV_ROOT, ".env"));
  }
  candidates.push(resolve(cwd, ".env"));
  candidates.push(resolve(cwd, "../whiskynavi/.env"));

  const merged = {};
  for (const file of candidates.reverse()) {
    if (existsSync(file)) {
      Object.assign(merged, parseDotEnv(readFileSync(file, "utf8")));
    }
  }
  const apiUrl =
    env.QA_E2E_API_URL ||
    env.EXPO_PUBLIC_API_BASE_URL ||
    merged.EXPO_PUBLIC_API_BASE_URL ||
    merged.PAGE_DOCS_QA_API_URL ||
    merged.NEXT_PUBLIC_API_BASE_URL;
  const apiOrigin = assertNonProdApiOrigin(apiUrl);

  const userEmail =
    env.E2E_USER_EMAIL ||
    env.TEST_NON_ADMIN_ID ||
    merged.TEST_NON_ADMIN_ID ||
    env.TEST_ID ||
    merged.TEST_ID;
  const userPassword =
    env.E2E_USER_PASSWORD ||
    env.TEST_NON_ADMIN_PW ||
    merged.TEST_NON_ADMIN_PW ||
    env.TEST_PW ||
    merged.TEST_PW;

  if (!userEmail || !userPassword)
    throw new Error("QA_TARGET_CREDENTIALS_REQUIRED");

  return {
    apiOrigin,
    userEmail,
    userPassword,
  };
}
